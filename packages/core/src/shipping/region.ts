/**
 * 배송 지역 판별 — `docs/planning/policies/shipping.md` 배송 제3조 2항.
 * 제주·도서산간은 우편번호 기준으로 판별한다.
 */

export type ShippingRegion = "STANDARD" | "JEJU" | "ISLAND";

/**
 * 우편번호 → 배송 지역 판별 포트.
 * 기타 도서산간 우편번호 목록은 택배사 위탁 계약(백로그 E9-3) 확정 후
 * 실제 계약 기준 데이터로 주입한다 — 코드 하드코딩 금지.
 */
export interface RegionClassifier {
  classify(postalCode: string): ShippingRegion;
}

/** 제주 우편번호 범위 (5자리 신우편번호 기준). */
const JEJU_POSTAL_RANGE = { from: 63000, to: 63644 } as const;

/**
 * 기본 구현.
 * - 제주: 우편번호 범위(63000~63644)로 판별.
 * - 기타 도서산간: 주입된 우편번호 집합으로 판별(택배사 계약 전까지 빈 집합).
 * - 판별 불가(형식 오류 포함)는 STANDARD로 처리한다.
 */
export function createRegionClassifier(
  islandPostalCodes: ReadonlySet<string> = new Set(),
): RegionClassifier {
  return {
    classify(postalCode: string): ShippingRegion {
      const code = postalCode.trim();
      if (islandPostalCodes.has(code)) return "ISLAND";
      if (/^\d{5}$/.test(code)) {
        const n = Number(code);
        if (n >= JEJU_POSTAL_RANGE.from && n <= JEJU_POSTAL_RANGE.to) {
          return "JEJU";
        }
      }
      return "STANDARD";
    },
  };
}
