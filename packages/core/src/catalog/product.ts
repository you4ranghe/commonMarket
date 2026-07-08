/**
 * 상품 — `docs/planning/specs/product-attributes.md` 3.1(공통 정형)·3.3(variant)·4장(도메인 규칙).
 *
 * 3층 속성 구조:
 *  1층 공통 속성  = 정형 컬럼 (상품명, 가격, 카테고리, 판매 상태, 반품 제한 플래그 …)
 *  2층 카테고리별 속성 = 유연 키-값 JSON (attribute.ts — 정의는 데이터로 관리)
 *  3층 옵션 축(variant) = 재고·가격이 분리되는 조합 (사이즈 × 색상 등, 최대 2축)
 */

import type { ProductAttributeValues } from "./attribute";

export type SaleStatus = "ON_SALE" | "SOLD_OUT" | "SUSPENDED";

/** variant = 옵션 값 조합 1개. 재고·판매가는 variant 단위로 관리한다 (3.3장). */
export interface ProductVariant {
  id: string;
  productId: string;
  /** 옵션 축 코드 → 값 (예: { size: "M", color: "그레이" }). 단일 상품은 빈 객체. */
  options: Record<string, string>;
  /** variant 판매가 (원) */
  price: number;
  /**
   * variant 정가 (원) — 할인 표기용. 생략(또는 price 이하)이면 할인 없음.
   * variant별로 할인율이 다를 수 있어 상품 정가(Product.listPrice)와 별개로 둔다
   * (specs/product-detail.md 6장 variants[].정가).
   */
  listPrice?: number;
  stock: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  /** 정가 (원) — 할인 표시는 정가 대비 (3.1장) */
  listPrice: number;
  /** 대표 판매가 (원) — variant별 가격은 ProductVariant.price */
  salePrice: number;
  /** 소분류 카테고리 */
  categoryId: string;
  status: SaleStatus;
  description: string;
  /** 대표 이미지 + 추가 이미지 (최소 1장) */
  images: string[];
  /** 반품 제한 품목 여부 — true면 상세·주문서에 고지 노출 (반품 제2조 5항) */
  isReturnRestricted: boolean;
  /** 카테고리별 유연 속성 값 (코드 → 값) */
  attributes: ProductAttributeValues;
  /** 옵션 축 코드 목록 (예: ["size", "color"]). 최대 2축 (3.3장). */
  optionAxes: string[];
}

/** 옵션 축은 상품별 최대 2개로 시작한다 (3.3장). */
export const MAX_OPTION_AXES = 2;

export function validateOptionAxes(axes: readonly string[]): void {
  if (axes.length > MAX_OPTION_AXES) {
    throw new RangeError(`옵션 축은 최대 ${MAX_OPTION_AXES}개까지 허용됩니다`);
  }
  if (new Set(axes).size !== axes.length) {
    throw new RangeError("옵션 축이 중복되었습니다");
  }
}

/** 옵션 축 추가/삭제는 판매중 상품에서 제한 — 판매중지 후 편집 (5장 예외 케이스). */
export function canEditOptionAxes(status: SaleStatus): boolean {
  return status === "SUSPENDED";
}

/**
 * 판매 상태 도출 (4장 규칙 1): 모든 활성 variant의 재고가 0이면 "품절"로 자동 전환.
 * 재입고 시 판매중으로 복귀한다. 판매중지(SUSPENDED)는 관리자 수동 상태로, 재고와 무관하게 유지.
 */
export function deriveSaleStatus(
  current: SaleStatus,
  variants: readonly Pick<ProductVariant, "stock" | "isActive">[],
): SaleStatus {
  if (current === "SUSPENDED") return "SUSPENDED";
  const active = variants.filter((v) => v.isActive);
  if (active.length === 0 || active.every((v) => v.stock <= 0)) {
    return "SOLD_OUT";
  }
  return "ON_SALE";
}

/**
 * 주문 가능 여부 — 재고 0 또는 판매중 아님이면 불가
 * (specs/cart.md 5장, specs/order-payment.md 5.1항).
 */
export function isOrderable(
  productStatus: SaleStatus,
  variant: Pick<ProductVariant, "stock" | "isActive">,
): boolean {
  return productStatus === "ON_SALE" && variant.isActive && variant.stock > 0;
}
