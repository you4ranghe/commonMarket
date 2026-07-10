/**
 * 관리자 화면 표기 헬퍼 — enum 한국어 라벨·날짜 표기 (프레젠테이션 전용).
 * 도메인 규칙 없음. 금액은 @common-market/ui의 formatPrice를 사용한다.
 */

import type { OrderStatus, SaleStatus, ShippingRegion } from "@common-market/core";

export const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  ON_SALE: "판매중",
  SOLD_OUT: "품절",
  SUSPENDED: "판매중지",
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "결제대기",
  PAID: "결제완료",
  PREPARING: "배송준비",
  SHIPPING: "배송중",
  DELIVERED: "배송완료",
  CONFIRMED: "구매확정",
  CANCELLED: "취소",
  EXPIRED: "기한만료",
};

export const SHIPPING_REGION_LABEL: Record<ShippingRegion, string> = {
  STANDARD: "일반",
  JEJU: "제주",
  ISLAND: "도서산간",
};

const DATE_TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDateTime(date: Date | undefined): string {
  return date ? DATE_TIME.format(date) : "-";
}

/** ISO 문자열(createdAt) → 날짜만 표기. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** 주문 상품 요약 — "첫 상품명 외 N건". */
export function summarizeItems(items: readonly { productName: string }[]): string {
  const first = items[0]?.productName ?? "";
  return items.length > 1 ? `${first} 외 ${items.length - 1}건` : first;
}
