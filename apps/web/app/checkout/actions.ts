"use server";

/**
 * 주문서·결제 서버 액션 (order-payment.md 5장) — C-7.
 *
 * placeOrder 흐름 (목 PG):
 *  1. core `createOrder`로 재검증(5.1)·스냅샷(5.2)·금액 검증(5.3)·주문번호(5.5) → PENDING_PAYMENT
 *  2. 주문 저장(in-memory, `lib/order-store`) + 결제 시도 키 발급(5.6 멱등)
 *  3. 목 PG 승인(confirm) — 실제 플로우의 "결제창 → confirm"을 서버에서 시뮬레이션
 *  4. 승인 성공 → PAID 전이(state-machine) + 재고 차감(5.1: 승인 시점 차감)
 *     실패 → 주문은 PENDING_PAYMENT로 남고(30분 자동 만료는 배치 TODO) 사유 반환
 *
 * 목 실패 시나리오: 클라이언트가 mockOutcome("FAIL"|"USER_CANCEL")을 넘기면 목 결제창
 * 결과를 시뮬레이션한다(`/checkout?mockPay=fail|cancel`). 실 PG 어댑터 교체 시 제거.
 *
 * TODO(Phase 3 후반): 결제 실패 재시도 시 동일 주문 재사용 + attemptSeq 증가(현재는 매번
 * 새 주문 생성), 웹훅 기반 결과 유실 복구(5.7), 재고 차감 유스케이스의 core 이동.
 */

import {
  createMockPgPaymentKey,
  createOrder,
  createPaymentAttemptKey,
  createRegionClassifier,
  isUserCancelledPayment,
  transition,
  type MockPaymentOutcome,
  type Order,
  type PaymentMethod,
  type ShippingAddressSnapshot,
  type UnavailableOrderLine,
} from "@common-market/core";

import { getMockCatalog, getProductRepository } from "@/lib/catalog";
import { getOrder, saveOrder } from "@/lib/order-store";
import { getPaymentGateway } from "@/lib/payment";

export interface PlaceOrderInput {
  lines: { productId: string; variantId: string; quantity: number }[];
  shippingAddress: ShippingAddressSnapshot;
  method: PaymentMethod;
  /** 클라이언트 표시 총액 — 서버 재계산과 불일치 시 거절(5.3) */
  claimedTotal: number;
  /** 목 결제창 결과 시뮬레이션 (데모용, 기본 승인) */
  mockOutcome?: MockPaymentOutcome;
}

export type PlaceOrderResult =
  | { ok: true; orderNo: string }
  | { ok: false; kind: "INVALID_INPUT"; message: string }
  | { ok: false; kind: "UNAVAILABLE_ITEMS"; items: UnavailableOrderLine[] }
  | { ok: false; kind: "AMOUNT_MISMATCH"; serverTotal: number }
  | {
      ok: false;
      kind: "PAYMENT_FAILED";
      message: string;
      /** 사용자 스스로 결제창을 취소 — 주문서는 배너를 생략한다(4장 확정) */
      userCancelled: boolean;
    };

// 도서산간 우편번호 집합은 택배사 계약 후 주입(region.ts) — 목 단계는 제주만 판별된다.
const regionClassifier = createRegionClassifier();

// TODO(회원 트랙): 로그인 필수(order-payment.md 2장 1항)이나 인증이 별도 트랙이라
// 목 게스트 세션으로 우회한다. 세션 도입 시 실제 userId로 교체.
const MOCK_USER_ID = "guest";

function validateAddress(addr: ShippingAddressSnapshot): string | null {
  if (!addr.recipient.trim()) return "받는 분을 입력해 주세요.";
  if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(addr.phone.trim())) return "연락처가 올바르지 않습니다.";
  if (!/^\d{5}$/.test(addr.postalCode.trim())) return "우편번호는 5자리 숫자입니다.";
  if (!addr.address1.trim()) return "주소를 입력해 주세요.";
  return null;
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const addressError = validateAddress(input.shippingAddress);
  if (addressError) {
    return { ok: false, kind: "INVALID_INPUT", message: addressError };
  }
  if (input.method !== "CARD" && input.method !== "EASY_PAY") {
    // 가상계좌는 입금 대기 플로우가 필요해 목 단계 미지원(2장 4항 Phase 3 후반).
    return { ok: false, kind: "INVALID_INPUT", message: "지원하지 않는 결제수단입니다." };
  }

  const created = await createOrder(
    {
      userId: MOCK_USER_ID,
      lines: input.lines,
      shippingAddress: input.shippingAddress,
      claimedTotal: input.claimedTotal,
    },
    { repository: getProductRepository(), regionClassifier },
  );

  if (!created.ok) {
    switch (created.failure.code) {
      case "UNAVAILABLE_ITEMS":
        return { ok: false, kind: "UNAVAILABLE_ITEMS", items: created.failure.items };
      case "AMOUNT_MISMATCH":
        return { ok: false, kind: "AMOUNT_MISMATCH", serverTotal: created.failure.serverTotal };
      default:
        return { ok: false, kind: "INVALID_INPUT", message: "주문 정보가 올바르지 않습니다." };
    }
  }

  let order = created.order;
  saveOrder(order); // PENDING_PAYMENT

  // 실제 플로우에서는 클라이언트가 PG 결제창에서 pgPaymentKey를 받아온다 — 목은 서버에서 생성.
  const attemptKey = createPaymentAttemptKey(order.orderNo, 1);
  const pgPaymentKey = createMockPgPaymentKey(
    order.orderNo,
    input.method,
    input.mockOutcome ?? "APPROVE",
    1,
  );

  const confirmed = await getPaymentGateway().confirm({
    attemptKey,
    orderNo: order.orderNo,
    pgPaymentKey,
    amount: order.amounts.total,
  });

  if (confirmed.status !== "APPROVED") {
    // 주문은 결제대기로 남는다 — 30분 미확정 자동 만료(5.7)는 배치 도입 시 처리(TODO).
    return {
      ok: false,
      kind: "PAYMENT_FAILED",
      message: confirmed.failMessage ?? "결제에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      userCancelled: isUserCancelledPayment(confirmed),
    };
  }

  // 재고 차감은 결제 승인 시점에 수행(5.1). in-memory 목 카탈로그 직접 반영 —
  // TODO(Phase 3 후반): core 재고 차감 유스케이스 + DB 트랜잭션(원자성)으로 이동.
  decrementMockStock(order);

  order = {
    ...order,
    status: transition(order.status, "PAID"),
    paidAt: confirmed.approvedAt,
    payment: {
      method: confirmed.method ?? input.method,
      pgPaymentKey,
      approvedAt: confirmed.approvedAt,
    },
  };
  saveOrder(order);

  return { ok: true, orderNo: order.orderNo };
}

function decrementMockStock(order: Order): void {
  for (const item of order.items) {
    const product = getMockCatalog().products.find((p) => p.id === item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    if (variant) {
      variant.stock = Math.max(0, variant.stock - item.quantity);
    }
  }
}

/** 주문 완료 페이지 데이터 (서버 컴포넌트에서 직접 store를 읽어도 되지만 액션으로도 노출). */
export async function findOrder(orderNo: string): Promise<Order | null> {
  return getOrder(orderNo) ?? null;
}
