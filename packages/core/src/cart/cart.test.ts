import { describe, expect, it } from "vitest";

import { clampQuantity, isCartExpired, mergeCarts, type CartLine } from "./cart";

function line(variantId: string, quantity: number): CartLine {
  return {
    productId: `p-${variantId}`,
    variantId,
    quantity,
    addedAt: new Date("2026-07-01T00:00:00+09:00"),
    selected: true,
  };
}

describe("수량 보정 (cart.md 5장 — 1~99, 재고 이내)", () => {
  it("정상 범위는 그대로", () => {
    expect(clampQuantity(5, 50)).toEqual({ quantity: 5, adjusted: false });
  });

  it("재고 초과 요청은 재고 수량으로 보정", () => {
    expect(clampQuantity(10, 3)).toEqual({ quantity: 3, adjusted: true, reason: "STOCK_LIMIT" });
  });

  it("상한 99 초과는 99로 보정", () => {
    expect(clampQuantity(150, 500)).toEqual({ quantity: 99, adjusted: true, reason: "MAX_LIMIT" });
  });

  it("재고 0이면 수량 0 (품절 — 주문 불가)", () => {
    expect(clampQuantity(1, 0)).toEqual({ quantity: 0, adjusted: true, reason: "OUT_OF_STOCK" });
  });

  it("1 미만 요청은 1로 보정", () => {
    expect(clampQuantity(0, 10)).toEqual({ quantity: 1, adjusted: true, reason: "MIN_LIMIT" });
  });
});

describe("비회원 장바구니 병합 (cart.md 2장 — 동일 옵션 수량 합산, 초과분 절사)", () => {
  it("동일 variant는 수량 합산", () => {
    const result = mergeCarts([line("v1", 2)], [line("v1", 3), line("v2", 1)]);
    const v1 = result.items.find((i) => i.variantId === "v1");
    expect(v1?.quantity).toBe(5);
    expect(result.items).toHaveLength(2);
    expect(result.truncatedVariantIds).toHaveLength(0);
  });

  it("합산이 상한(99)을 초과하면 절사 후 안내 목록에 포함", () => {
    const result = mergeCarts([line("v1", 60)], [line("v1", 60)]);
    expect(result.items[0]?.quantity).toBe(99);
    expect(result.truncatedVariantIds).toEqual(["v1"]);
  });

  it("최대 항목 수(100) 초과 시 회원 항목 우선 보존, 초과 비회원 항목은 버림", () => {
    const memberItems = Array.from({ length: 99 }, (_, i) => line(`m${i}`, 1));
    const guestItems = [line("g1", 1), line("g2", 1)];
    const result = mergeCarts(memberItems, guestItems);
    expect(result.items).toHaveLength(100);
    expect(result.droppedVariantIds).toEqual(["g2"]);
  });
});

describe("장바구니 보존 기간 (cart.md 5장 — 회원 90일 / 비회원 30일)", () => {
  const modified = new Date("2026-01-01T00:00:00+09:00");

  it("회원 90일", () => {
    expect(isCartExpired(modified, new Date("2026-03-31T23:00:00+09:00"), true)).toBe(false);
    expect(isCartExpired(modified, new Date("2026-04-01T00:00:00+09:00"), true)).toBe(true);
  });

  it("비회원 30일", () => {
    expect(isCartExpired(modified, new Date("2026-01-30T00:00:00+09:00"), false)).toBe(false);
    expect(isCartExpired(modified, new Date("2026-01-31T00:00:00+09:00"), false)).toBe(true);
  });
});
