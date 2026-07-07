import { describe, expect, it } from "vitest";

import {
  InvalidOrderTransitionError,
  ORDER_STATUSES,
  canTransition,
  isCancellable,
  isTerminal,
  shouldAutoConfirm,
  shouldExpire,
  transition,
} from "./state-machine";

describe("주문 상태 머신 (order-payment.md 5.4)", () => {
  it("정상 흐름 전체를 순서대로 허용한다", () => {
    let status = transition("PENDING_PAYMENT", "PAID");
    status = transition(status, "PREPARING");
    status = transition(status, "SHIPPING");
    status = transition(status, "DELIVERED");
    status = transition(status, "CONFIRMED");
    expect(status).toBe("CONFIRMED");
  });

  it("단계 건너뛰기를 금지한다", () => {
    expect(canTransition("PENDING_PAYMENT", "PREPARING")).toBe(false);
    expect(canTransition("PAID", "SHIPPING")).toBe(false);
    expect(canTransition("PAID", "DELIVERED")).toBe(false);
    expect(canTransition("PREPARING", "DELIVERED")).toBe(false);
    expect(canTransition("SHIPPING", "CONFIRMED")).toBe(false);
  });

  it("역방향 전이를 금지한다", () => {
    expect(canTransition("PAID", "PENDING_PAYMENT")).toBe(false);
    expect(canTransition("SHIPPING", "PREPARING")).toBe(false);
    expect(canTransition("DELIVERED", "SHIPPING")).toBe(false);
  });

  it("취소는 결제대기·결제완료에서만 가능하다", () => {
    expect(canTransition("PENDING_PAYMENT", "CANCELLED")).toBe(true);
    expect(canTransition("PAID", "CANCELLED")).toBe(true);
    // 배송준비 이후는 반품 절차로 처리 — 상태 머신에서 취소 금지
    expect(canTransition("PREPARING", "CANCELLED")).toBe(false);
    expect(canTransition("SHIPPING", "CANCELLED")).toBe(false);
    expect(canTransition("DELIVERED", "CANCELLED")).toBe(false);

    expect(isCancellable("PENDING_PAYMENT")).toBe(true);
    expect(isCancellable("PAID")).toBe(true);
    expect(isCancellable("PREPARING")).toBe(false);
  });

  it("만료는 결제대기에서만 가능하다", () => {
    expect(canTransition("PENDING_PAYMENT", "EXPIRED")).toBe(true);
    expect(canTransition("PAID", "EXPIRED")).toBe(false);
  });

  it("종결 상태에서는 어떤 전이도 불가하다", () => {
    for (const terminal of ["CONFIRMED", "CANCELLED", "EXPIRED"] as const) {
      expect(isTerminal(terminal)).toBe(true);
      for (const to of ORDER_STATUSES) {
        expect(canTransition(terminal, to)).toBe(false);
      }
    }
  });

  it("허용되지 않은 전이는 예외를 던진다", () => {
    expect(() => transition("PAID", "DELIVERED")).toThrow(InvalidOrderTransitionError);
    try {
      transition("SHIPPING", "PAID");
      expect.fail("예외가 발생해야 한다");
    } catch (e) {
      const err = e as InvalidOrderTransitionError;
      expect(err.from).toBe("SHIPPING");
      expect(err.to).toBe("PAID");
    }
  });
});

describe("결제대기 자동 만료 (order-payment.md 5.7 — 30분)", () => {
  const createdAt = new Date("2026-07-07T10:00:00+09:00");

  it("30분 미만이면 만료하지 않는다", () => {
    expect(shouldExpire(createdAt, new Date("2026-07-07T10:29:59+09:00"))).toBe(false);
  });

  it("30분 경과 시 만료한다", () => {
    expect(shouldExpire(createdAt, new Date("2026-07-07T10:30:00+09:00"))).toBe(true);
  });
});

describe("자동 구매확정 (order-payment.md 5.8 — 배송완료 후 7일)", () => {
  const deliveredAt = new Date("2026-07-01T12:00:00+09:00");

  it("7일 미만이면 확정하지 않는다", () => {
    expect(shouldAutoConfirm(deliveredAt, new Date("2026-07-08T11:59:59+09:00"), false)).toBe(false);
  });

  it("7일 경과 시 확정한다", () => {
    expect(shouldAutoConfirm(deliveredAt, new Date("2026-07-08T12:00:00+09:00"), false)).toBe(true);
  });

  it("반품 접수 진행 중이면 보류한다", () => {
    expect(shouldAutoConfirm(deliveredAt, new Date("2026-07-20T12:00:00+09:00"), true)).toBe(false);
  });
});
