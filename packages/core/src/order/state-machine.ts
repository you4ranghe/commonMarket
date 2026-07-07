/**
 * 주문 상태 머신 — `docs/planning/specs/order-payment.md` 5장 4·7·8항 (백로그 E4-4).
 *
 * 정상 흐름: 결제대기 → 결제완료 → 배송준비 → 배송중 → 배송완료 → 구매확정
 * - 취소(CANCELLED)는 결제대기/결제완료에서만 즉시 가능. 배송준비 이후는
 *   반품 절차(`policies/return-exchange.md`)로 처리하며 주문 상태를 되돌리지 않는다.
 * - 결제대기 30분 미확정 시 자동 만료(EXPIRED) — 5.7항.
 * - 배송완료 후 7일 경과 시 자동 구매확정, 반품 접수 중이면 보류 — 5.8항.
 */

export const ORDER_STATUSES = [
  "PENDING_PAYMENT", // 결제대기
  "PAID", // 결제완료
  "PREPARING", // 배송준비
  "SHIPPING", // 배송중
  "DELIVERED", // 배송완료
  "CONFIRMED", // 구매확정
  "CANCELLED", // 취소
  "EXPIRED", // 결제 미확정 만료
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** 상태별 허용 전이 — 여기 없는 전이는 모두 금지된다. */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: ["PAID", "CANCELLED", "EXPIRED"],
  PAID: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPING"],
  SHIPPING: ["DELIVERED"],
  DELIVERED: ["CONFIRMED"],
  CONFIRMED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export class InvalidOrderTransitionError extends Error {
  constructor(
    readonly from: OrderStatus,
    readonly to: OrderStatus,
  ) {
    super(`주문 상태 전이가 허용되지 않습니다: ${from} → ${to}`);
    this.name = "InvalidOrderTransitionError";
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** 전이 검증 후 다음 상태를 반환. 허용되지 않으면 예외. */
export function transition(from: OrderStatus, to: OrderStatus): OrderStatus {
  if (!canTransition(from, to)) {
    throw new InvalidOrderTransitionError(from, to);
  }
  return to;
}

/** 고객 즉시 취소 가능 여부 — 배송준비 이후는 반품 절차로만 처리. */
export function isCancellable(status: OrderStatus): boolean {
  return status === "PENDING_PAYMENT" || status === "PAID";
}

/** 더 이상 전이가 없는 종결 상태 여부. */
export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

export interface OrderTimeConfig {
  /** 결제대기 자동 만료 시간 (분) — order-payment.md 5.7 */
  paymentExpiryMinutes: number;
  /** 배송완료 후 자동 구매확정까지의 기간 (일) — order-payment.md 5.8 */
  autoConfirmDays: number;
}

export const DEFAULT_ORDER_TIME_CONFIG: OrderTimeConfig = {
  paymentExpiryMinutes: 30,
  autoConfirmDays: 7,
};

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** 결제대기 주문의 자동 만료 대상 여부 (status === PENDING_PAYMENT 전제). */
export function shouldExpire(
  createdAt: Date,
  now: Date,
  config: OrderTimeConfig = DEFAULT_ORDER_TIME_CONFIG,
): boolean {
  return now.getTime() - createdAt.getTime() >= config.paymentExpiryMinutes * MINUTE_MS;
}

/**
 * 자동 구매확정 대상 여부 (status === DELIVERED 전제).
 * 반품/교환 접수가 진행 중이면 확정을 보류한다.
 */
export function shouldAutoConfirm(
  deliveredAt: Date,
  now: Date,
  hasActiveReturnRequest: boolean,
  config: OrderTimeConfig = DEFAULT_ORDER_TIME_CONFIG,
): boolean {
  if (hasActiveReturnRequest) return false;
  return now.getTime() - deliveredAt.getTime() >= config.autoConfirmDays * DAY_MS;
}
