/**
 * PG(결제 게이트웨이) 추상화 포트 — `docs/planning/specs/order-payment.md` 5.6·5.7항,
 * `docs/planning/policies/refund.md` 환불 제3조·요청사항(부분 취소 포함).
 *
 * 토스페이먼츠/포트원 어댑터가 이 인터페이스를 구현한다(백로그 E4-2, Phase 3).
 * Phase 1에서는 포트만 정의하고 구현체는 뒤로 미룬다.
 *
 * 전제 플로우 (결제창 위젯 방식 — 토스페이먼츠/포트원 공통):
 *  1. 서버가 주문 생성(PENDING_PAYMENT) + 결제 시도 키 발급
 *  2. 클라이언트가 PG 결제창 호출 → PG가 paymentKey 반환
 *  3. 서버가 confirm()으로 최종 승인 — 이때 서버 계산 금액으로 검증
 *  4. 웹훅/lookup()으로 결과 유실 복구 (5.7항)
 */

/** MOCK은 실제 PG 연동 전 시뮬레이션 구현(`mock-gateway.ts`, Phase 3 C-7). */
export type PaymentProvider = "TOSS_PAYMENTS" | "PORTONE" | "MOCK";

/** 가상계좌는 Phase 3 (order-payment.md 2장 4항). */
export type PaymentMethod = "CARD" | "EASY_PAY" | "VIRTUAL_ACCOUNT";

/** PG 측 결제 상태 (조회 결과). */
export type PgPaymentStatus =
  | "READY"
  | "APPROVED"
  | "PARTIAL_CANCELLED"
  | "CANCELLED"
  | "FAILED"
  | "EXPIRED";

export interface PaymentConfirmRequest {
  /**
   * 결제 시도 키 — 주문당 시도별로 발급하는 멱등키 (5.6항).
   * 동일 키 재요청은 PG/서버 양쪽에서 중복 승인 없이 기존 결과를 반환해야 한다.
   */
  attemptKey: string;
  orderNo: string;
  /** PG가 결제창에서 발급한 거래 키 */
  pgPaymentKey: string;
  /** 서버가 계산한 결제 금액 — PG 승인 금액과 불일치 시 승인 거절 (5.3항) */
  amount: number;
}

export interface PaymentConfirmResult {
  status: "APPROVED" | "FAILED";
  pgPaymentKey: string;
  method?: PaymentMethod;
  approvedAt?: Date;
  /** 실패 시 PG 사유 코드/메시지 (주문서 배너 표시용 — 한도 초과, 사용자 취소 등) */
  failCode?: string;
  failMessage?: string;
}

export interface PaymentCancelRequest {
  pgPaymentKey: string;
  reason: string;
  /**
   * 취소 금액 (원). 생략 시 전액 취소.
   * 부분 반품 환불(refund.md 환불 제4조 3항)을 위해 부분 취소를 지원해야 한다.
   */
  amount?: number;
  /** 취소 멱등키 — 환불 요청 단위로 발급 */
  idempotencyKey: string;
}

export interface PaymentCancelResult {
  status: "CANCELLED" | "FAILED";
  /** 이번 요청으로 취소된 금액 */
  cancelledAmount: number;
  /** 누적 취소 금액 */
  totalCancelledAmount: number;
  cancelledAt?: Date;
  failCode?: string;
  failMessage?: string;
}

export interface PaymentLookupResult {
  status: PgPaymentStatus;
  orderNo: string;
  amount: number;
  totalCancelledAmount: number;
  method?: PaymentMethod;
  approvedAt?: Date;
}

/** 웹훅 이벤트 — 어댑터가 PG별 페이로드를 공통 형식으로 변환한다. */
export interface PgWebhookEvent {
  type:
    | "PAYMENT_APPROVED"
    | "PAYMENT_CANCELLED"
    | "PAYMENT_FAILED"
    | "VIRTUAL_ACCOUNT_DEPOSIT";
  pgPaymentKey: string;
  orderNo?: string;
  amount?: number;
  occurredAt: Date;
  /** 원본 페이로드 (감사·디버깅용) */
  raw: unknown;
}

export interface PaymentGateway {
  readonly provider: PaymentProvider;

  /** 결제 승인 확정. 금액 불일치·재고 부족 시 호출자는 즉시 cancel()로 전액 취소한다(5.1항). */
  confirm(req: PaymentConfirmRequest): Promise<PaymentConfirmResult>;

  /** 전액/부분 취소 (환불 제3조 원 결제수단 취소 원칙). */
  cancel(req: PaymentCancelRequest): Promise<PaymentCancelResult>;

  /** PG 측 결제 상태 조회 — 결제 결과 유실 복구(5.7항)에 사용. */
  lookup(pgPaymentKey: string): Promise<PaymentLookupResult>;

  /**
   * 웹훅 페이로드 검증·파싱. 서명 검증 실패 시 null.
   * 중복 수신 무시(5.6항)는 호출자가 pgPaymentKey+type 기준으로 처리한다.
   */
  verifyWebhook(rawBody: string, headers: Record<string, string>): PgWebhookEvent | null;
}

/** 주문당 결제 시도 키 생성 — 시도 순번을 붙여 재시도마다 새 키를 쓴다. */
export function createPaymentAttemptKey(orderNo: string, attemptSeq: number): string {
  if (!Number.isInteger(attemptSeq) || attemptSeq < 1) {
    throw new RangeError(`결제 시도 순번이 올바르지 않습니다: ${attemptSeq}`);
  }
  return `${orderNo}:${attemptSeq}`;
}
