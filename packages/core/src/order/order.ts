/**
 * 주문 도메인 타입 — `docs/planning/specs/order-payment.md` 6장 데이터 항목.
 * 상품명·옵션·단가·배송비는 주문 생성 시점 스냅샷으로 고정된다(5.2항).
 */

import type { PaymentMethod } from "../payment/gateway";
import type { ShippingRegion } from "../shipping/region";
import type { OrderStatus } from "./state-machine";

/** 주문 항목 스냅샷 — 이후 상품 가격·이름이 변해도 주문에는 영향 없음. */
export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  /** 스냅샷: 주문 시점 상품명 */
  productName: string;
  /** 스냅샷: 옵션 표기 (예: "사이즈 M / 그레이") */
  optionLabel: string;
  /** 스냅샷: 주문 시점 단가 (원) */
  unitPrice: number;
  quantity: number;
  /** 스냅샷: 반품 제한 품목 여부 — 주문서 고지 의무 (return-exchange.md 반품 제2조 5항) */
  isReturnRestricted: boolean;
}

/** 배송지 스냅샷. */
export interface ShippingAddressSnapshot {
  recipient: string;
  phone: string;
  postalCode: string;
  address1: string;
  address2: string;
  requestNote?: string;
}

/** 결제 스냅샷 — 수단, PG 거래 키, 승인 일시 (6장 payment). 승인 확정 후 기록된다. */
export interface OrderPaymentSnapshot {
  method: PaymentMethod;
  pgPaymentKey: string;
  approvedAt?: Date;
}

export interface OrderAmounts {
  /** 상품 합계 (원) */
  itemsSubtotal: number;
  /** 배송비 — 지역 추가비 포함 (원) */
  shippingFee: number;
  /** 총 결제 금액 (원) */
  total: number;
}

export interface Order {
  id: string;
  /** 노출용 주문번호 — 내부 id와 분리 (5.5항) */
  orderNo: string;
  userId: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  shippingAddress: ShippingAddressSnapshot;
  /** 배송비 산정에 사용된 지역 (스냅샷) */
  shippingRegion: ShippingRegion;
  amounts: OrderAmounts;
  /** 주문 생성 시점 무료배송 적용 여부 — 환불 소급 정산(refund.md 환불 제4조 3항) 판단용 */
  isFreeShippingApplied: boolean;
  /** 결제 승인 확정 후 기록 — 결제대기 상태에서는 없음 */
  payment?: OrderPaymentSnapshot;
  createdAt: Date;
  paidAt?: Date;
  deliveredAt?: Date;
  confirmedAt?: Date;
  cancelledAt?: Date;
}

/**
 * 서버 측 금액 재계산 검증 — 클라이언트 금액 신뢰 금지(5.3항).
 * 결제 요청 금액과 서버 계산 금액이 다르면 결제를 거절해야 한다.
 */
export function verifyOrderAmounts(
  items: readonly Pick<OrderItemSnapshot, "unitPrice" | "quantity">[],
  shippingFee: number,
  claimedTotal: number,
): { ok: boolean; serverTotal: number } {
  const itemsSubtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const serverTotal = itemsSubtotal + shippingFee;
  return { ok: serverTotal === claimedTotal, serverTotal };
}

/** 주문서에 반품 제한 고지 문구를 표시해야 하는지 (5.9항 법정 고지). */
export function requiresReturnRestrictionNotice(
  items: readonly Pick<OrderItemSnapshot, "isReturnRestricted">[],
): boolean {
  return items.some((it) => it.isReturnRestricted);
}
