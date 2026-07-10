"use server";

/**
 * 장바구니 재검증·표시 데이터 조립 서버 액션.
 *
 * localStorage에는 식별자·수량만 있으므로(cart.md 6장), 화면 표시에 필요한
 * 단가·상품명·재고·상태를 조회 시점에 리포지토리로 채운다(cart.md 5장: 현재가 표시,
 * 재고 재검증). 수량은 core clampQuantity로 재고 이내 보정한다 — 도메인 규칙은 core 소유.
 */

import {
  clampQuantity,
  DEFAULT_CART_CONFIG,
  type ProductDetailVariant,
  type ProductDetailView,
} from "@common-market/core";

import { getProductRepository } from "@/lib/catalog";

/** 클라이언트가 넘기는 최소 라인(저장 형태). */
export interface CartLineInput {
  productId: string;
  variantId: string;
  quantity: number;
  selected: boolean;
}

export type CartRowStatus = "normal" | "soldout" | "stopped";

/** CartItemRow + 합계 계산에 필요한 완성 뷰모델. */
export interface CartRowView {
  productId: string;
  variantId: string;
  name: string;
  thumbnailUrl?: string;
  animal?: "dog" | "cat" | "all";
  optionText?: string;
  unitPrice: number;
  quantity: number;
  /** 재고 상한(스테퍼 max). */
  maxQuantity: number;
  lineTotal: number;
  status: CartRowStatus;
  /** 주문 가능(선택·결제 대상) 여부. */
  available: boolean;
  selected: boolean;
  /** 재고에 맞춰 수량이 보정됐는지(안내용). */
  adjusted: boolean;
  /** 반품 제한 품목 여부 — 주문서 고지(order-payment.md 5.9) 판단용. */
  returnRestricted: boolean;
}

function animalOf(detail: ProductDetailView): "dog" | "cat" | "all" {
  switch (detail.targetAnimal) {
    case "DOG":
      return "dog";
    case "CAT":
      return "cat";
    default:
      return "all";
  }
}

function optionTextOf(detail: ProductDetailView, variant: ProductDetailVariant): string | undefined {
  if (detail.optionAxes.length === 0) return undefined;
  return detail.optionAxes
    .map((axis) => {
      const value = variant.options[axis.code];
      return value ? `${axis.name} ${value}` : null;
    })
    .filter((s): s is string => s !== null)
    .join(" / ");
}

export async function resolveCartLines(lines: CartLineInput[]): Promise<CartRowView[]> {
  const repo = getProductRepository();
  const rows: CartRowView[] = [];

  for (const line of lines) {
    const detail = await repo.getDetail(line.productId);
    // 상품 없음/판매중지 → getDetail이 null. 판매 중지로 표기(삭제만 가능).
    if (!detail) {
      rows.push({
        productId: line.productId,
        variantId: line.variantId,
        name: "판매 중지된 상품",
        unitPrice: 0,
        quantity: line.quantity,
        maxQuantity: line.quantity,
        lineTotal: 0,
        status: "stopped",
        available: false,
        selected: false,
        adjusted: false,
        returnRestricted: false,
      });
      continue;
    }

    const variant = detail.variants.find((v) => v.id === line.variantId);
    if (!variant || !variant.isActive) {
      rows.push({
        productId: line.productId,
        variantId: line.variantId,
        name: detail.name,
        thumbnailUrl: detail.images[0],
        animal: animalOf(detail),
        unitPrice: 0,
        quantity: line.quantity,
        maxQuantity: line.quantity,
        lineTotal: 0,
        status: "stopped",
        available: false,
        selected: false,
        adjusted: false,
        returnRestricted: detail.returnRestricted,
      });
      continue;
    }

    const optionText = optionTextOf(detail, variant);

    if (variant.soldOut || variant.stock <= 0) {
      rows.push({
        productId: line.productId,
        variantId: line.variantId,
        name: detail.name,
        thumbnailUrl: detail.images[0],
        animal: animalOf(detail),
        optionText,
        unitPrice: variant.price,
        quantity: line.quantity,
        maxQuantity: line.quantity,
        lineTotal: variant.price * line.quantity,
        status: "soldout",
        available: false,
        selected: false,
        adjusted: false,
        returnRestricted: detail.returnRestricted,
      });
      continue;
    }

    const clamp = clampQuantity(line.quantity, variant.stock, DEFAULT_CART_CONFIG);
    const quantity = clamp.quantity;
    rows.push({
      productId: line.productId,
      variantId: line.variantId,
      name: detail.name,
      thumbnailUrl: detail.images[0],
      animal: animalOf(detail),
      optionText,
      unitPrice: variant.price,
      quantity,
      maxQuantity: Math.min(DEFAULT_CART_CONFIG.maxQuantity, variant.stock),
      lineTotal: variant.price * quantity,
      status: "normal",
      available: true,
      selected: line.selected,
      adjusted: clamp.adjusted,
      returnRestricted: detail.returnRestricted,
    });
  }

  return rows;
}
