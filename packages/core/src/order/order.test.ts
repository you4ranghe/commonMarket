import { describe, expect, it } from "vitest";

import { ORDER_NO_PATTERN, generateOrderNo } from "./order-number";
import { requiresReturnRestrictionNotice, verifyOrderAmounts } from "./order";

describe("주문번호 (order-payment.md 5.5 — 노출용, 추측 불가)", () => {
  it("YYMMDD-XXXXXXXX 형식 (혼동 문자 제외)", () => {
    const no = generateOrderNo(new Date("2026-07-07T10:00:00+09:00"));
    expect(no).toMatch(ORDER_NO_PATTERN);
    expect(no.startsWith("260707-")).toBe(true);
  });

  it("호출마다 다른 번호를 생성한다", () => {
    const set = new Set(Array.from({ length: 100 }, () => generateOrderNo()));
    expect(set.size).toBe(100);
  });
});

describe("서버 금액 검증 (order-payment.md 5.3 — 클라이언트 금액 신뢰 금지)", () => {
  const items = [
    { unitPrice: 12_000, quantity: 2 },
    { unitPrice: 5_000, quantity: 1 },
  ];

  it("서버 계산 금액과 일치하면 통과", () => {
    expect(verifyOrderAmounts(items, 3_000, 32_000)).toEqual({ ok: true, serverTotal: 32_000 });
  });

  it("불일치하면 거절 (서버 계산값 제공)", () => {
    expect(verifyOrderAmounts(items, 3_000, 30_000)).toEqual({ ok: false, serverTotal: 32_000 });
  });
});

describe("반품 제한 고지 (order-payment.md 5.9 / return-exchange.md 반품 제2조 5항)", () => {
  it("반품 제한 품목이 하나라도 있으면 고지 필요", () => {
    expect(
      requiresReturnRestrictionNotice([
        { isReturnRestricted: false },
        { isReturnRestricted: true },
      ]),
    ).toBe(true);
    expect(requiresReturnRestrictionNotice([{ isReturnRestricted: false }])).toBe(false);
  });
});
