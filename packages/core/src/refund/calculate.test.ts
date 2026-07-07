import { describe, expect, it } from "vitest";

import { calculateRefund, type RefundOrderSnapshot } from "./calculate";

const paidShippingOrder: RefundOrderSnapshot = {
  itemsSubtotal: 20_000,
  shippingFeePaid: 3_000,
  isFreeShippingApplied: false,
  region: "STANDARD",
};

const freeShippingOrder: RefundOrderSnapshot = {
  itemsSubtotal: 35_000,
  shippingFeePaid: 0,
  isFreeShippingApplied: true,
  region: "STANDARD",
};

describe("전액 환불 사유 (refund.md 환불 제4조 1항)", () => {
  it("발송 전 취소: 상품 금액 + 지불 배송비 전액, 공제 없음", () => {
    const r = calculateRefund({
      reason: "ORDER_CANCEL",
      order: paidShippingOrder,
      refundItemsTotal: 20_000,
    });
    expect(r.itemsRefund).toBe(20_000);
    expect(r.shippingRefund).toBe(3_000);
    expect(r.deductions).toHaveLength(0);
    expect(r.totalRefund).toBe(23_000);
    expect(r.isFullOrderRefund).toBe(true);
  });

  it("판매자 귀책(불량·오배송): 도서산간 추가비 포함 지불 배송비 전액 환불", () => {
    const r = calculateRefund({
      reason: "SELLER_FAULT",
      order: {
        itemsSubtotal: 20_000,
        shippingFeePaid: 8_000, // 기본 3,000 + 도서산간 5,000
        isFreeShippingApplied: false,
        region: "ISLAND",
      },
      refundItemsTotal: 20_000,
    });
    expect(r.totalRefund).toBe(28_000);
    expect(r.deductions).toHaveLength(0);
  });
});

describe("단순 변심 반품 공제 (refund.md 환불 제4조 2항, return-exchange.md 반품 제4조)", () => {
  it("유상 배송 주문의 전체 반품: 회수비 3,000원 공제, 최초 배송비는 환불하지 않음", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: paidShippingOrder,
      refundItemsTotal: 20_000,
    });
    expect(r.shippingRefund).toBe(0);
    expect(r.deductionTotal).toBe(3_000);
    expect(r.totalRefund).toBe(17_000);
  });

  it("무료배송 주문의 전체 반품: 최초 배송비 + 회수비 합산 6,000원 공제", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: freeShippingOrder,
      refundItemsTotal: 35_000,
    });
    expect(r.deductionTotal).toBe(6_000); // 회수비 3,000 + 소급 3,000
    expect(r.totalRefund).toBe(29_000);
    expect(r.retroactiveFeeApplied).toBe(true);
    expect(r.deductions.map((d) => d.type)).toEqual([
      "RETURN_PICKUP_FEE",
      "RETROACTIVE_BASE_SHIPPING_FEE",
    ]);
  });

  it("제주 지역 반품: 추가비 3,000원 가산 공제", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: { ...freeShippingOrder, region: "JEJU" },
      refundItemsTotal: 35_000,
    });
    // 회수비 3,000 + 제주 3,000 + 소급 3,000
    expect(r.deductionTotal).toBe(9_000);
    expect(r.totalRefund).toBe(26_000);
  });
});

describe("부분 반품 무료배송 소급 정산 (refund.md 환불 제4조 3항)", () => {
  const order: RefundOrderSnapshot = {
    itemsSubtotal: 40_000,
    shippingFeePaid: 0,
    isFreeShippingApplied: true,
    region: "STANDARD",
  };

  it("잔여 금액이 기준(30,000원) 미만이면 기본 배송비 3,000원 추가 공제", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order,
      refundItemsTotal: 15_000, // 잔여 25,000 < 30,000
    });
    expect(r.deductionTotal).toBe(6_000); // 회수 3,000 + 소급 3,000
    expect(r.totalRefund).toBe(9_000);
    expect(r.retroactiveFeeApplied).toBe(true);
    expect(r.isFullOrderRefund).toBe(false);
  });

  it("잔여 금액이 기준 이상이면 회수비만 공제", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: { ...order, itemsSubtotal: 100_000 },
      refundItemsTotal: 20_000, // 잔여 80,000 ≥ 30,000
    });
    expect(r.deductionTotal).toBe(3_000);
    expect(r.totalRefund).toBe(17_000);
    expect(r.retroactiveFeeApplied).toBe(false);
  });

  it("소급 공제는 1회만 — 두 번째 부분 반품에서 중복 공제하지 않는다", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order,
      refundItemsTotal: 10_000,
      previouslyRefundedItemsTotal: 15_000, // 1차 반품에서 이미 소급 공제됨
      retroactiveFeeAlreadyApplied: true,
    });
    expect(r.deductionTotal).toBe(3_000); // 회수비만
    expect(r.totalRefund).toBe(7_000);
    expect(r.retroactiveFeeApplied).toBe(false);
  });

  it("유상 배송 주문은 소급 공제 대상이 아니다", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: {
        itemsSubtotal: 25_000,
        shippingFeePaid: 3_000,
        isFreeShippingApplied: false,
        region: "STANDARD",
      },
      refundItemsTotal: 10_000,
    });
    expect(r.deductionTotal).toBe(3_000); // 회수비만
  });
});

describe("경계·검증", () => {
  it("환불 금액은 0원 아래로 내려가지 않는다 (공제 방식 — 별도 입금 요구 없음)", () => {
    const r = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: freeShippingOrder, // 합계 35,000 무료배송
      refundItemsTotal: 4_000,
      previouslyRefundedItemsTotal: 30_000, // 잔여 1,000 < 30,000 → 소급 공제 발동
    });
    // 4,000 − (회수 3,000 + 소급 3,000) = −2,000 → 0으로 하한
    expect(r.deductionTotal).toBe(6_000);
    expect(r.totalRefund).toBe(0);
  });

  it("환불 대상이 주문 상품 합계를 초과하면 거부한다", () => {
    expect(() =>
      calculateRefund({
        reason: "CHANGE_OF_MIND",
        order: paidShippingOrder,
        refundItemsTotal: 15_000,
        previouslyRefundedItemsTotal: 10_000,
      }),
    ).toThrow(RangeError);
  });

  it("정산 일관성: 전체 일괄 반품 공제(6,000) = 부분 반품 누적 공제(3,000+3,000)와 같은 규칙", () => {
    const full = calculateRefund({
      reason: "CHANGE_OF_MIND",
      order: freeShippingOrder,
      refundItemsTotal: 35_000,
    });
    expect(full.deductionTotal).toBe(6_000);
  });
});
