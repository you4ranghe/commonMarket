/**
 * 환불 도메인 타입 — `docs/planning/policies/refund.md` 환불 제5조.
 * 절차: 환불 사유 발생 → 요청 생성(REQUESTED) → 승인(APPROVED) → PG 취소/이체 실행 → 완료(COMPLETED).
 */

import type { RefundCalculation, RefundReason } from "./calculate";

export type RefundStatus = "REQUESTED" | "APPROVED" | "COMPLETED" | "FAILED";

/** 환불 상태 전이 (환불 제5조 1항). */
const REFUND_TRANSITIONS: Record<RefundStatus, readonly RefundStatus[]> = {
  REQUESTED: ["APPROVED", "FAILED"],
  APPROVED: ["COMPLETED", "FAILED"],
  COMPLETED: [],
  FAILED: [],
};

export function canTransitionRefund(from: RefundStatus, to: RefundStatus): boolean {
  return REFUND_TRANSITIONS[from].includes(to);
}

/** 환불 수단 (환불 제3조) — 원 결제수단 취소 원칙, 불가 시에만 계좌 이체 대체. */
export type RefundMethod = "PG_CANCEL" | "BANK_TRANSFER";

export interface Refund {
  id: string;
  orderId: string;
  /** 부분 취소 대상 결제 */
  paymentId?: string;
  /** 반품 승인에서 비롯된 환불이면 해당 반품 요청 */
  returnRequestId?: string;
  reason: RefundReason;
  status: RefundStatus;
  method: RefundMethod;
  /** 금액 내역 — 상품/배송비/공제 (환불 제5조 2항: 주문 데이터에 기록) */
  calculation: RefundCalculation;
  requestedAt: Date;
  completedAt?: Date;
  failReason?: string;
}
