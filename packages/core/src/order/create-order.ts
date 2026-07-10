/**
 * 주문 생성 유스케이스 — `docs/planning/specs/order-payment.md` 5장 (Phase 3 C-7).
 *
 * 장바구니 라인(식별자·수량) + 배송지 → 결제대기(PENDING_PAYMENT) 주문.
 * - 재검증(5.1항): 품절·판매중지·재고 부족 라인이 하나라도 있으면 주문 생성 불가.
 * - 가격 스냅샷(5.2항): 상품명·옵션 표기·단가·배송비를 생성 시점에 복사 저장.
 * - 금액 검증(5.3항): 클라이언트 표시 총액(claimedTotal)과 서버 재계산이 다르면 거절.
 * - 배송비: 우편번호 → 지역 판별(RegionClassifier) 후 `calculateShippingFee`(배송 제3조).
 * - 주문번호(5.5항): `generateOrderNo` — 내부 id와 분리된 추측 불가 형식.
 *
 * 저장(영속화)은 하지 않는다 — 호출자(앱/추후 OrderRepository 어댑터)가 담당한다.
 */

import { randomUUID } from "node:crypto";

import { DEFAULT_CART_CONFIG, type CartConfig } from "../cart/cart";
import type { ProductDetailView, ProductRepository } from "../catalog/repository";
import { DEFAULT_SHIPPING_CONFIG, calculateShippingFee, type ShippingConfig, type ShippingFeeResult } from "../shipping/fee";
import type { RegionClassifier } from "../shipping/region";
import { generateOrderNo } from "./order-number";
import { verifyOrderAmounts, type Order, type OrderItemSnapshot, type ShippingAddressSnapshot } from "./order";

export interface CreateOrderLineInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CreateOrderInput {
  userId: string;
  lines: readonly CreateOrderLineInput[];
  shippingAddress: ShippingAddressSnapshot;
  /** 클라이언트가 표시한 총 결제 금액 — 서버 재계산과 불일치 시 거절 (5.3항) */
  claimedTotal: number;
}

export interface CreateOrderDeps {
  repository: ProductRepository;
  regionClassifier: RegionClassifier;
  shippingConfig?: ShippingConfig;
  cartConfig?: CartConfig;
  now?: () => Date;
  /** 내부 주문 id 생성 — 기본 UUID */
  generateOrderId?: () => string;
}

export type OrderLineUnavailableReason =
  | "NOT_FOUND" // 상품 없음·판매중지(고객 조회 불가)
  | "VARIANT_UNAVAILABLE" // variant 없음·비활성
  | "SOLD_OUT"
  | "INSUFFICIENT_STOCK";

export interface UnavailableOrderLine {
  productId: string;
  variantId: string;
  /** 안내 모달 표기용 — 조회 가능했던 경우에만 */
  productName?: string;
  optionLabel?: string;
  reason: OrderLineUnavailableReason;
  /** INSUFFICIENT_STOCK일 때 현재 주문 가능 수량 */
  availableStock?: number;
}

export type CreateOrderFailure =
  | { code: "EMPTY_ORDER" }
  | { code: "INVALID_QUANTITY"; variantId: string }
  | { code: "UNAVAILABLE_ITEMS"; items: UnavailableOrderLine[] }
  | { code: "AMOUNT_MISMATCH"; serverTotal: number };

export type CreateOrderResult =
  | { ok: true; order: Order; shippingFee: ShippingFeeResult }
  | { ok: false; failure: CreateOrderFailure };

/** variant 옵션 조합 → 스냅샷 옵션 표기 (예: "사이즈 M / 컬러 그레이"). 옵션 없으면 빈 문자열. */
export function buildOptionLabel(
  detail: Pick<ProductDetailView, "optionAxes">,
  options: Record<string, string>,
): string {
  return detail.optionAxes
    .map((axis) => {
      const value = options[axis.code];
      return value ? `${axis.name} ${value}` : null;
    })
    .filter((s): s is string => s !== null)
    .join(" / ");
}

export async function createOrder(
  input: CreateOrderInput,
  deps: CreateOrderDeps,
): Promise<CreateOrderResult> {
  const {
    repository,
    regionClassifier,
    shippingConfig = DEFAULT_SHIPPING_CONFIG,
    cartConfig = DEFAULT_CART_CONFIG,
    now = () => new Date(),
    generateOrderId = randomUUID,
  } = deps;

  if (input.lines.length === 0) {
    return { ok: false, failure: { code: "EMPTY_ORDER" } }; // 빈 주문 진입 불가 (4장)
  }

  for (const line of input.lines) {
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < cartConfig.minQuantity ||
      line.quantity > cartConfig.maxQuantity
    ) {
      return { ok: false, failure: { code: "INVALID_QUANTITY", variantId: line.variantId } };
    }
  }

  const items: OrderItemSnapshot[] = [];
  const unavailable: UnavailableOrderLine[] = [];

  for (const line of input.lines) {
    const detail = await repository.getDetail(line.productId);
    if (!detail) {
      unavailable.push({ ...pick(line), reason: "NOT_FOUND" });
      continue;
    }
    const variant = detail.variants.find((v) => v.id === line.variantId);
    if (!variant || !variant.isActive) {
      unavailable.push({ ...pick(line), productName: detail.name, reason: "VARIANT_UNAVAILABLE" });
      continue;
    }
    const optionLabel = buildOptionLabel(detail, variant.options);
    if (variant.soldOut || variant.stock <= 0) {
      unavailable.push({
        ...pick(line),
        productName: detail.name,
        optionLabel,
        reason: "SOLD_OUT",
      });
      continue;
    }
    if (line.quantity > variant.stock) {
      unavailable.push({
        ...pick(line),
        productName: detail.name,
        optionLabel,
        reason: "INSUFFICIENT_STOCK",
        availableStock: Math.min(cartConfig.maxQuantity, variant.stock),
      });
      continue;
    }

    items.push({
      productId: line.productId,
      variantId: line.variantId,
      productName: detail.name,
      optionLabel,
      unitPrice: variant.price,
      quantity: line.quantity,
      isReturnRestricted: detail.returnRestricted,
    });
  }

  if (unavailable.length > 0) {
    return { ok: false, failure: { code: "UNAVAILABLE_ITEMS", items: unavailable } };
  }

  const itemsSubtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const region = regionClassifier.classify(input.shippingAddress.postalCode);
  const fee = calculateShippingFee(itemsSubtotal, region, shippingConfig);

  const verified = verifyOrderAmounts(items, fee.total, input.claimedTotal);
  if (!verified.ok) {
    return { ok: false, failure: { code: "AMOUNT_MISMATCH", serverTotal: verified.serverTotal } };
  }

  const createdAt = now();
  const order: Order = {
    id: generateOrderId(),
    orderNo: generateOrderNo(createdAt),
    userId: input.userId,
    status: "PENDING_PAYMENT",
    items,
    shippingAddress: { ...input.shippingAddress },
    shippingRegion: region,
    amounts: {
      itemsSubtotal,
      shippingFee: fee.total,
      total: verified.serverTotal,
    },
    isFreeShippingApplied: fee.isFreeShipping,
    createdAt,
  };

  return { ok: true, order, shippingFee: fee };
}

function pick(line: CreateOrderLineInput): { productId: string; variantId: string } {
  return { productId: line.productId, variantId: line.variantId };
}
