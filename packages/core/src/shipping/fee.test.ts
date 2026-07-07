import { describe, expect, it } from "vitest";

import { amountToFreeShipping, calculateShippingFee, type ShippingConfig } from "./fee";
import { createRegionClassifier } from "./region";

describe("배송비 계산 (shipping.md 배송 제3조)", () => {
  it("무료배송 기준 미만이면 기본 배송비 3,000원 부과", () => {
    const r = calculateShippingFee(29_999, "STANDARD");
    expect(r.total).toBe(3_000);
    expect(r.isFreeShipping).toBe(false);
  });

  it("무료배송 기준(30,000원) 이상이면 기본 배송비 면제", () => {
    const r = calculateShippingFee(30_000, "STANDARD");
    expect(r.total).toBe(0);
    expect(r.isFreeShipping).toBe(true);
  });

  it("제주는 무료배송이어도 추가비 3,000원 부과", () => {
    const r = calculateShippingFee(50_000, "JEJU");
    expect(r.baseFee).toBe(0);
    expect(r.surcharge).toBe(3_000);
    expect(r.total).toBe(3_000);
    expect(r.isFreeShipping).toBe(true);
  });

  it("도서산간 + 유상 배송 = 기본 3,000 + 추가 5,000 = 8,000원", () => {
    const r = calculateShippingFee(10_000, "ISLAND");
    expect(r.baseFee).toBe(3_000);
    expect(r.surcharge).toBe(5_000);
    expect(r.total).toBe(8_000);
  });

  it("정책 값은 설정 주입으로 교체 가능하다 (택배사 계약 시 조정 대비)", () => {
    const custom: ShippingConfig = {
      baseFee: 2_500,
      freeShippingThreshold: 50_000,
      regionSurcharge: { JEJU: 4_000, ISLAND: 6_000 },
    };
    expect(calculateShippingFee(30_000, "STANDARD", custom).total).toBe(2_500);
    expect(calculateShippingFee(50_000, "JEJU", custom).total).toBe(4_000);
  });

  it("음수·비정수 금액은 거부한다", () => {
    expect(() => calculateShippingFee(-1, "STANDARD")).toThrow(RangeError);
    expect(() => calculateShippingFee(100.5, "STANDARD")).toThrow(RangeError);
  });

  it("무료배송까지 남은 금액 안내 (cart.md 3장)", () => {
    expect(amountToFreeShipping(18_000)).toBe(12_000);
    expect(amountToFreeShipping(30_000)).toBe(0);
    expect(amountToFreeShipping(45_000)).toBe(0);
  });
});

describe("지역 판별 (우편번호 기준)", () => {
  const classifier = createRegionClassifier(new Set(["40200", "23004"]));

  it("제주 우편번호(63000~63644)는 JEJU", () => {
    expect(classifier.classify("63000")).toBe("JEJU");
    expect(classifier.classify("63644")).toBe("JEJU");
    expect(classifier.classify("62999")).toBe("STANDARD");
    expect(classifier.classify("63645")).toBe("STANDARD");
  });

  it("주입된 도서산간 우편번호는 ISLAND", () => {
    expect(classifier.classify("40200")).toBe("ISLAND");
    expect(classifier.classify("23004")).toBe("ISLAND");
  });

  it("그 외는 STANDARD", () => {
    expect(classifier.classify("06236")).toBe("STANDARD");
    expect(classifier.classify("invalid")).toBe("STANDARD");
  });
});
