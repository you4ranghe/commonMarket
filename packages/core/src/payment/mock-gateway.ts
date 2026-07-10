/**
 * 목 PG 게이트웨이 — `PaymentGateway` 포트의 in-memory 시뮬레이션 구현 (Phase 3 C-7).
 *
 * 실제 PG(토스페이먼츠/포트원) 어댑터 전까지 주문·결제 흐름을 끝까지 굴리기 위한 목이다.
 * 승인/실패/사용자 취소는 **pgPaymentKey에 인코딩된 outcome**으로 결정론적으로 시뮬레이션한다
 * (샌드박스 카드번호로 실패를 유도하는 실제 PG 테스트 관행의 목 버전).
 *
 * 규칙 반영:
 * - 멱등성(order-payment.md 5.6항): 동일 attemptKey 재승인 요청은 기존 결과 반환,
 *   동일 idempotencyKey 재취소 요청은 기존 결과 반환(누적 취소액 불변).
 * - 사용자 취소 구분(4장 결제 실패 상태): failCode `PAY_PROCESS_CANCELED`로 구분 —
 *   주문서는 이 코드일 때 에러 배너를 생략한다(2026-07-07 디자이너 질의 확정).
 * - 부분 취소(refund.md 환불 제4조 3항): 잔액 한도 내 누적 취소, 초과 시 실패.
 *
 * 프로세스 메모리 저장이므로 서버 재시작 시 초기화된다(목 전제).
 */

import type {
  PaymentCancelRequest,
  PaymentCancelResult,
  PaymentConfirmRequest,
  PaymentConfirmResult,
  PaymentGateway,
  PaymentLookupResult,
  PaymentMethod,
  PgPaymentStatus,
  PgWebhookEvent,
} from "./gateway";

/** 목 결제창 결과 시뮬레이션 — pgPaymentKey에 인코딩한다. */
export type MockPaymentOutcome = "APPROVE" | "FAIL" | "USER_CANCEL";

/** 사용자 취소 fail 코드 — 주문서 배너 생략 판단 기준(토스 `PAY_PROCESS_CANCELED` 관례). */
export const MOCK_USER_CANCEL_CODE = "PAY_PROCESS_CANCELED";

/** 승인 거절(한도 초과) fail 코드 — 실패 배너 시나리오용. */
export const MOCK_REJECT_CODE = "REJECT_CARD_LIMIT";

/** 목 웹훅 서명 헤더/값 — verifyWebhook 검증용. */
export const MOCK_WEBHOOK_SIGNATURE_HEADER = "x-mock-signature";
export const MOCK_WEBHOOK_SIGNATURE = "mock-signature";

const KEY_PREFIX = "mockpg";

/**
 * 목 pgPaymentKey 생성 — 실제 플로우에서 PG 결제창이 발급하는 키를 대신한다.
 * 형식: `mockpg.<METHOD>.<OUTCOME>.<orderNo>.<attemptSeq>`
 */
export function createMockPgPaymentKey(
  orderNo: string,
  method: PaymentMethod,
  outcome: MockPaymentOutcome = "APPROVE",
  attemptSeq = 1,
): string {
  return [KEY_PREFIX, method, outcome, orderNo, attemptSeq].join(".");
}

interface ParsedMockKey {
  method: PaymentMethod;
  outcome: MockPaymentOutcome;
  orderNo: string;
}

function parseMockKey(pgPaymentKey: string): ParsedMockKey | null {
  const parts = pgPaymentKey.split(".");
  if (parts.length !== 5 || parts[0] !== KEY_PREFIX) return null;
  const [, method, outcome, orderNo] = parts;
  if (method !== "CARD" && method !== "EASY_PAY" && method !== "VIRTUAL_ACCOUNT") return null;
  if (outcome !== "APPROVE" && outcome !== "FAIL" && outcome !== "USER_CANCEL") return null;
  if (!orderNo) return null;
  return { method, outcome, orderNo };
}

/** 결과가 사용자 스스로의 결제창 취소인지 — 배너 생략 분기(order-payment.md 4장). */
export function isUserCancelledPayment(result: Pick<PaymentConfirmResult, "failCode">): boolean {
  return result.failCode === MOCK_USER_CANCEL_CODE;
}

interface MockPaymentRecord {
  orderNo: string;
  amount: number;
  method: PaymentMethod;
  status: PgPaymentStatus;
  totalCancelledAmount: number;
  approvedAt?: Date;
}

export class MockPaymentGateway implements PaymentGateway {
  readonly provider = "MOCK" as const;

  /** attemptKey → 승인 결과 (멱등 재응답) */
  private readonly attempts = new Map<string, PaymentConfirmResult>();
  /** pgPaymentKey → 결제 레코드 */
  private readonly payments = new Map<string, MockPaymentRecord>();
  /** 취소 idempotencyKey → 취소 결과 (멱등 재응답) */
  private readonly cancels = new Map<string, PaymentCancelResult>();

  constructor(private readonly clock: () => Date = () => new Date()) {}

  async confirm(req: PaymentConfirmRequest): Promise<PaymentConfirmResult> {
    const existing = this.attempts.get(req.attemptKey);
    if (existing) return existing; // 중복 승인 방지 (5.6항)

    const result = this.decide(req);
    this.attempts.set(req.attemptKey, result);
    return result;
  }

  private decide(req: PaymentConfirmRequest): PaymentConfirmResult {
    const parsed = parseMockKey(req.pgPaymentKey);
    if (!parsed) {
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        failCode: "INVALID_PAYMENT_KEY",
        failMessage: "유효하지 않은 결제 키입니다.",
      };
    }
    if (parsed.orderNo !== req.orderNo) {
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        failCode: "ORDER_MISMATCH",
        failMessage: "결제 키와 주문번호가 일치하지 않습니다.",
      };
    }
    if (this.payments.has(req.pgPaymentKey)) {
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        failCode: "ALREADY_PROCESSED",
        failMessage: "이미 처리된 결제 키입니다.",
      };
    }
    if (!Number.isInteger(req.amount) || req.amount <= 0) {
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        failCode: "INVALID_AMOUNT",
        failMessage: "결제 금액이 올바르지 않습니다.",
      };
    }

    if (parsed.outcome === "USER_CANCEL") {
      this.record(req, parsed, "CANCELLED");
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        method: parsed.method,
        failCode: MOCK_USER_CANCEL_CODE,
        failMessage: "사용자가 결제를 취소했습니다.",
      };
    }
    if (parsed.outcome === "FAIL") {
      this.record(req, parsed, "FAILED");
      return {
        status: "FAILED",
        pgPaymentKey: req.pgPaymentKey,
        method: parsed.method,
        failCode: MOCK_REJECT_CODE,
        failMessage: "카드 한도 초과로 결제에 실패했습니다.",
      };
    }

    const approvedAt = this.clock();
    this.record(req, parsed, "APPROVED", approvedAt);
    return {
      status: "APPROVED",
      pgPaymentKey: req.pgPaymentKey,
      method: parsed.method,
      approvedAt,
    };
  }

  private record(
    req: PaymentConfirmRequest,
    parsed: ParsedMockKey,
    status: PgPaymentStatus,
    approvedAt?: Date,
  ): void {
    this.payments.set(req.pgPaymentKey, {
      orderNo: req.orderNo,
      amount: req.amount,
      method: parsed.method,
      status,
      totalCancelledAmount: 0,
      approvedAt,
    });
  }

  async cancel(req: PaymentCancelRequest): Promise<PaymentCancelResult> {
    const existing = this.cancels.get(req.idempotencyKey);
    if (existing) return existing; // 취소 멱등 (환불 요청 단위 키)

    const result = this.doCancel(req);
    this.cancels.set(req.idempotencyKey, result);
    return result;
  }

  private doCancel(req: PaymentCancelRequest): PaymentCancelResult {
    const payment = this.payments.get(req.pgPaymentKey);
    if (!payment) {
      return {
        status: "FAILED",
        cancelledAmount: 0,
        totalCancelledAmount: 0,
        failCode: "PAYMENT_NOT_FOUND",
        failMessage: "결제 건을 찾을 수 없습니다.",
      };
    }
    if (payment.status !== "APPROVED" && payment.status !== "PARTIAL_CANCELLED") {
      return {
        status: "FAILED",
        cancelledAmount: 0,
        totalCancelledAmount: payment.totalCancelledAmount,
        failCode: "NOT_CANCELLABLE",
        failMessage: "취소 가능한 상태가 아닙니다.",
      };
    }

    const remaining = payment.amount - payment.totalCancelledAmount;
    const cancelAmount = req.amount ?? remaining; // 생략 시 전액(잔액) 취소
    if (!Number.isInteger(cancelAmount) || cancelAmount <= 0 || cancelAmount > remaining) {
      return {
        status: "FAILED",
        cancelledAmount: 0,
        totalCancelledAmount: payment.totalCancelledAmount,
        failCode: "EXCEEDS_CANCELLABLE_AMOUNT",
        failMessage: "취소 가능 금액을 초과했습니다.",
      };
    }

    payment.totalCancelledAmount += cancelAmount;
    payment.status =
      payment.totalCancelledAmount >= payment.amount ? "CANCELLED" : "PARTIAL_CANCELLED";
    return {
      status: "CANCELLED",
      cancelledAmount: cancelAmount,
      totalCancelledAmount: payment.totalCancelledAmount,
      cancelledAt: this.clock(),
    };
  }

  async lookup(pgPaymentKey: string): Promise<PaymentLookupResult> {
    const payment = this.payments.get(pgPaymentKey);
    if (!payment) {
      throw new Error(`결제 건을 찾을 수 없습니다: ${pgPaymentKey}`);
    }
    return {
      status: payment.status,
      orderNo: payment.orderNo,
      amount: payment.amount,
      totalCancelledAmount: payment.totalCancelledAmount,
      method: payment.method,
      approvedAt: payment.approvedAt,
    };
  }

  verifyWebhook(rawBody: string, headers: Record<string, string>): PgWebhookEvent | null {
    if (headers[MOCK_WEBHOOK_SIGNATURE_HEADER] !== MOCK_WEBHOOK_SIGNATURE) return null;
    try {
      const payload = JSON.parse(rawBody) as {
        type?: PgWebhookEvent["type"];
        pgPaymentKey?: string;
        orderNo?: string;
        amount?: number;
        occurredAt?: string;
      };
      if (!payload.type || !payload.pgPaymentKey) return null;
      return {
        type: payload.type,
        pgPaymentKey: payload.pgPaymentKey,
        orderNo: payload.orderNo,
        amount: payload.amount,
        occurredAt: payload.occurredAt ? new Date(payload.occurredAt) : this.clock(),
        raw: payload,
      };
    } catch {
      return null;
    }
  }
}

export function createMockPaymentGateway(clock?: () => Date): MockPaymentGateway {
  return new MockPaymentGateway(clock);
}
