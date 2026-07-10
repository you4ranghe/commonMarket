import { describe, expect, it } from "vitest";

import { createPaymentAttemptKey } from "./gateway";
import {
  MOCK_REJECT_CODE,
  MOCK_USER_CANCEL_CODE,
  MOCK_WEBHOOK_SIGNATURE,
  MOCK_WEBHOOK_SIGNATURE_HEADER,
  createMockPaymentGateway,
  createMockPgPaymentKey,
  isUserCancelledPayment,
} from "./mock-gateway";

const NOW = new Date("2026-07-10T10:00:00+09:00");
const clock = () => NOW;

const ORDER_NO = "260710-ABCD2345";

function approveKey(seq = 1) {
  return createMockPgPaymentKey(ORDER_NO, "CARD", "APPROVE", seq);
}

describe("목 PG 승인 (order-payment.md 5.3·5.6)", () => {
  it("APPROVE 키는 승인되고 lookup에 반영된다", async () => {
    const gw = createMockPaymentGateway(clock);
    const key = approveKey();
    const result = await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: key,
      amount: 33_800,
    });
    expect(result).toMatchObject({
      status: "APPROVED",
      pgPaymentKey: key,
      method: "CARD",
      approvedAt: NOW,
    });

    const looked = await gw.lookup(key);
    expect(looked).toMatchObject({
      status: "APPROVED",
      orderNo: ORDER_NO,
      amount: 33_800,
      totalCancelledAmount: 0,
    });
  });

  it("동일 attemptKey 재요청은 중복 승인 없이 기존 결과를 반환한다 (멱등)", async () => {
    const gw = createMockPaymentGateway(clock);
    const req = {
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: approveKey(),
      amount: 10_000,
    };
    const first = await gw.confirm(req);
    const second = await gw.confirm(req);
    expect(second).toBe(first);
  });

  it("FAIL 키는 한도 초과 사유로 거절된다 (주문서 배너 시나리오)", async () => {
    const gw = createMockPaymentGateway(clock);
    const result = await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: createMockPgPaymentKey(ORDER_NO, "CARD", "FAIL"),
      amount: 10_000,
    });
    expect(result.status).toBe("FAILED");
    expect(result.failCode).toBe(MOCK_REJECT_CODE);
    expect(result.failMessage).toContain("한도 초과");
    expect(isUserCancelledPayment(result)).toBe(false);
  });

  it("USER_CANCEL 키는 사용자 취소로 구분된다 (배너 생략 분기)", async () => {
    const gw = createMockPaymentGateway(clock);
    const result = await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: createMockPgPaymentKey(ORDER_NO, "EASY_PAY", "USER_CANCEL"),
      amount: 10_000,
    });
    expect(result.status).toBe("FAILED");
    expect(result.failCode).toBe(MOCK_USER_CANCEL_CODE);
    expect(isUserCancelledPayment(result)).toBe(true);
  });

  it("금액이 0 이하이거나 주문번호가 키와 다르면 거절된다", async () => {
    const gw = createMockPaymentGateway(clock);
    const bad = await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: approveKey(),
      amount: 0,
    });
    expect(bad).toMatchObject({ status: "FAILED", failCode: "INVALID_AMOUNT" });

    const mismatch = await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 2),
      orderNo: "260710-ZZZZ9999",
      pgPaymentKey: approveKey(),
      amount: 10_000,
    });
    expect(mismatch).toMatchObject({ status: "FAILED", failCode: "ORDER_MISMATCH" });
  });
});

describe("목 PG 취소 (refund.md 환불 제3조·제4조 3항 부분 취소)", () => {
  async function approvedGateway() {
    const gw = createMockPaymentGateway(clock);
    const key = approveKey();
    await gw.confirm({
      attemptKey: createPaymentAttemptKey(ORDER_NO, 1),
      orderNo: ORDER_NO,
      pgPaymentKey: key,
      amount: 30_000,
    });
    return { gw, key };
  }

  it("금액 생략 시 전액 취소된다", async () => {
    const { gw, key } = await approvedGateway();
    const result = await gw.cancel({ pgPaymentKey: key, reason: "고객 변심", idempotencyKey: "c1" });
    expect(result).toMatchObject({
      status: "CANCELLED",
      cancelledAmount: 30_000,
      totalCancelledAmount: 30_000,
    });
    expect((await gw.lookup(key)).status).toBe("CANCELLED");
  });

  it("부분 취소를 누적하고, 잔액 소진 시 CANCELLED가 된다", async () => {
    const { gw, key } = await approvedGateway();
    const p1 = await gw.cancel({ pgPaymentKey: key, reason: "부분 반품", amount: 10_000, idempotencyKey: "c1" });
    expect(p1).toMatchObject({ status: "CANCELLED", totalCancelledAmount: 10_000 });
    expect((await gw.lookup(key)).status).toBe("PARTIAL_CANCELLED");

    const p2 = await gw.cancel({ pgPaymentKey: key, reason: "잔여 반품", amount: 20_000, idempotencyKey: "c2" });
    expect(p2).toMatchObject({ status: "CANCELLED", totalCancelledAmount: 30_000 });
    expect((await gw.lookup(key)).status).toBe("CANCELLED");
  });

  it("동일 idempotencyKey 재요청은 누적 취소액을 늘리지 않는다 (멱등)", async () => {
    const { gw, key } = await approvedGateway();
    const first = await gw.cancel({ pgPaymentKey: key, reason: "r", amount: 10_000, idempotencyKey: "same" });
    const second = await gw.cancel({ pgPaymentKey: key, reason: "r", amount: 10_000, idempotencyKey: "same" });
    expect(second).toBe(first);
    expect((await gw.lookup(key)).totalCancelledAmount).toBe(10_000);
  });

  it("잔액 초과·미존재 결제 취소는 실패한다", async () => {
    const { gw, key } = await approvedGateway();
    const over = await gw.cancel({ pgPaymentKey: key, reason: "r", amount: 40_000, idempotencyKey: "c1" });
    expect(over).toMatchObject({ status: "FAILED", failCode: "EXCEEDS_CANCELLABLE_AMOUNT" });

    const missing = await gw.cancel({ pgPaymentKey: "mockpg.CARD.APPROVE.no.1", reason: "r", idempotencyKey: "c2" });
    expect(missing).toMatchObject({ status: "FAILED", failCode: "PAYMENT_NOT_FOUND" });
  });
});

describe("목 웹훅 검증 (order-payment.md 5.6·5.7)", () => {
  it("서명이 맞으면 공통 이벤트로 파싱한다", () => {
    const gw = createMockPaymentGateway(clock);
    const event = gw.verifyWebhook(
      JSON.stringify({ type: "PAYMENT_APPROVED", pgPaymentKey: approveKey(), orderNo: ORDER_NO }),
      { [MOCK_WEBHOOK_SIGNATURE_HEADER]: MOCK_WEBHOOK_SIGNATURE },
    );
    expect(event).toMatchObject({ type: "PAYMENT_APPROVED", orderNo: ORDER_NO });
  });

  it("서명 불일치·본문 파싱 실패는 null", () => {
    const gw = createMockPaymentGateway(clock);
    expect(
      gw.verifyWebhook(JSON.stringify({ type: "PAYMENT_APPROVED", pgPaymentKey: "k" }), {}),
    ).toBeNull();
    expect(
      gw.verifyWebhook("not-json", { [MOCK_WEBHOOK_SIGNATURE_HEADER]: MOCK_WEBHOOK_SIGNATURE }),
    ).toBeNull();
  });
});
