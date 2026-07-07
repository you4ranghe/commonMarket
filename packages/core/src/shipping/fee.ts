/**
 * 배송비 계산 — `docs/planning/policies/shipping.md` 배송 제3조 (백로그 E5-2).
 *
 * 구조(제3조 2항)는 코드로 고정하되, 액수(기본 3,000 / 무료 기준 30,000 /
 * 제주 +3,000 / 도서산간 +5,000)는 설정값으로 주입한다 — 택배사 계약·3PL 전환 시
 * 코드 수정 없이 교체 가능해야 한다(제3조 요청사항).
 */

import type { ShippingRegion } from "./region";

export interface ShippingConfig {
  /** 기본 배송비 (원) */
  baseFee: number;
  /** 무료배송 기준 — 상품 합계가 이 금액 이상이면 기본 배송비 면제 (원) */
  freeShippingThreshold: number;
  /** 지역별 추가 배송비 — 무료배송 여부와 무관하게 부과 (원) */
  regionSurcharge: Record<Exclude<ShippingRegion, "STANDARD">, number>;
}

/** 2026-07-07 확정값 (배송 제3조 1항). 운영에서는 DB PolicySetting에서 로드해 주입한다. */
export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  baseFee: 3_000,
  freeShippingThreshold: 30_000,
  regionSurcharge: {
    JEJU: 3_000,
    ISLAND: 5_000,
  },
};

export interface ShippingFeeResult {
  /** 부과된 기본 배송비 (무료배송이면 0) */
  baseFee: number;
  /** 지역 추가 배송비 */
  surcharge: number;
  /** 총 배송비 */
  total: number;
  /** 기본 배송비 면제 여부 */
  isFreeShipping: boolean;
}

/**
 * 배송비 계산.
 * - 상품 합계가 무료배송 기준 미만이면 기본 배송비 부과, 이상이면 무료.
 * - 제주·도서산간 추가비는 무료배송 여부와 무관하게 부과.
 */
export function calculateShippingFee(
  itemsSubtotal: number,
  region: ShippingRegion,
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG,
): ShippingFeeResult {
  if (!Number.isInteger(itemsSubtotal) || itemsSubtotal < 0) {
    throw new RangeError(`상품 합계가 올바르지 않습니다: ${itemsSubtotal}`);
  }
  const isFreeShipping = itemsSubtotal >= config.freeShippingThreshold;
  const baseFee = isFreeShipping ? 0 : config.baseFee;
  const surcharge = region === "STANDARD" ? 0 : config.regionSurcharge[region];
  return {
    baseFee,
    surcharge,
    total: baseFee + surcharge,
    isFreeShipping,
  };
}

/** 무료배송 기준까지 남은 금액 (장바구니 "n원 더 담으면 무료배송" 안내용 — specs/cart.md 3장). */
export function amountToFreeShipping(
  itemsSubtotal: number,
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG,
): number {
  return Math.max(0, config.freeShippingThreshold - itemsSubtotal);
}
