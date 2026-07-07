/**
 * 장바구니 도메인 규칙 — `docs/planning/specs/cart.md` 5·6장.
 *
 * - 단가·상품명은 저장하지 않는다: 조회 시점의 현재가 표시, 스냅샷은 주문 생성 시.
 * - 담기 시점에 재고를 점유하지 않는다: 재고 차감은 결제 승인 시점.
 * - 상한: 항목당 1~99개(실시간 재고 이내), 장바구니 최대 100개 항목.
 */

export interface CartConfig {
  minQuantity: number;
  maxQuantity: number;
  /** 장바구니 최대 항목 수 */
  maxItems: number;
  /** 회원 장바구니 보존 기간 (일) — 마지막 수정일 기준 */
  memberRetentionDays: number;
  /** 비회원 로컬 장바구니 보존 기간 (일) */
  guestRetentionDays: number;
}

export const DEFAULT_CART_CONFIG: CartConfig = {
  minQuantity: 1,
  maxQuantity: 99,
  maxItems: 100,
  memberRetentionDays: 90,
  guestRetentionDays: 30,
};

export interface CartLine {
  productId: string;
  variantId: string;
  quantity: number;
  addedAt: Date;
  /** 주문 대상 여부 (기본 true) */
  selected: boolean;
}

export type QuantityAdjustReason = "OUT_OF_STOCK" | "STOCK_LIMIT" | "MAX_LIMIT" | "MIN_LIMIT";

export interface QuantityResult {
  quantity: number;
  adjusted: boolean;
  reason?: QuantityAdjustReason;
}

/**
 * 수량 보정 — 재고 초과 요청 시 재고 수량으로 보정 후 안내 (5장).
 * 재고 0이면 수량 0(주문 불가, 행은 삭제만 가능).
 */
export function clampQuantity(
  requested: number,
  stock: number,
  config: CartConfig = DEFAULT_CART_CONFIG,
): QuantityResult {
  if (stock <= 0) {
    return { quantity: 0, adjusted: true, reason: "OUT_OF_STOCK" };
  }
  if (requested < config.minQuantity) {
    return { quantity: config.minQuantity, adjusted: true, reason: "MIN_LIMIT" };
  }
  const stockCap = Math.min(config.maxQuantity, stock);
  if (requested > stockCap) {
    return {
      quantity: stockCap,
      adjusted: true,
      reason: stock < config.maxQuantity ? "STOCK_LIMIT" : "MAX_LIMIT",
    };
  }
  return { quantity: requested, adjusted: false };
}

export interface MergeResult {
  items: CartLine[];
  /** 수량 합산이 상한을 초과해 절사된 variantId 목록 (안내용) */
  truncatedVariantIds: string[];
  /** 최대 항목 수 초과로 버려진 비회원 항목의 variantId 목록 */
  droppedVariantIds: string[];
}

/**
 * 비회원 → 회원 장바구니 병합 (2장 유저 플로우).
 * 동일 상품·옵션(variantId)은 수량 합산, 상한(99) 초과분 절사.
 * 재고 기준 절사는 병합 후 조회 시점 재검증에서 수행한다 (가격·재고는 저장하지 않으므로).
 * 최대 항목 수 초과 시 회원 장바구니 항목을 우선 보존한다.
 */
export function mergeCarts(
  memberItems: readonly CartLine[],
  guestItems: readonly CartLine[],
  config: CartConfig = DEFAULT_CART_CONFIG,
): MergeResult {
  const byVariant = new Map<string, CartLine>();
  for (const item of memberItems) {
    byVariant.set(item.variantId, { ...item });
  }

  const truncatedVariantIds: string[] = [];
  const droppedVariantIds: string[] = [];

  for (const guest of guestItems) {
    const existing = byVariant.get(guest.variantId);
    if (existing) {
      const sum = existing.quantity + guest.quantity;
      if (sum > config.maxQuantity) {
        existing.quantity = config.maxQuantity;
        truncatedVariantIds.push(guest.variantId);
      } else {
        existing.quantity = sum;
      }
    } else if (byVariant.size >= config.maxItems) {
      droppedVariantIds.push(guest.variantId);
    } else {
      byVariant.set(guest.variantId, { ...guest });
    }
  }

  return { items: [...byVariant.values()], truncatedVariantIds, droppedVariantIds };
}

/** 보존 기간 경과 여부 — 정리 배치에서 사용 (5장: 회원 90일 / 비회원 30일). */
export function isCartExpired(
  lastModifiedAt: Date,
  now: Date,
  isMember: boolean,
  config: CartConfig = DEFAULT_CART_CONFIG,
): boolean {
  const days = isMember ? config.memberRetentionDays : config.guestRetentionDays;
  return now.getTime() - lastModifiedAt.getTime() >= days * 24 * 60 * 60_000;
}
