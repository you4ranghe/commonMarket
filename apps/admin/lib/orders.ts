/**
 * 주문 목 스토어 — admin 로컬 (core에 주문 목 데이터가 없어 최소 구성, C-6).
 *
 * 주문 타입·상태 전이 규칙은 전부 core(`order/order`, `order/state-machine`)를
 * 사용하고, 여기는 데이터 보관과 전이 적용만 담당한다 — 도메인 규칙 없음.
 * 프로세스 메모리 저장이므로 서버 재시작 시 초기화된다(목 전제).
 *
 * TODO(Phase3 후반): Prisma 주문 리포지토리로 교체. 그때 이 스토어의 함수
 * 시그니처(list/get/changeStatus)를 포트로 승격해 core에 정의한다.
 */

import {
  canTransition,
  ORDER_STATUSES,
  transition,
  type Order,
  type OrderStatus,
} from "@common-market/core";

/** 주문 목 데이터 — MOCK_CATALOG 상품의 스냅샷으로 구성 (주문번호는 5.5항 형식 고정값). */
function buildMockOrders(): Order[] {
  const address = (recipient: string, phone: string): Order["shippingAddress"] => ({
    recipient,
    phone,
    postalCode: "06236",
    address1: "서울 강남구 테헤란로 123",
    address2: "101동 1001호",
  });

  return [
    {
      id: "o-01",
      orderNo: "260710-KQ2M8XPZ",
      userId: "u-01",
      status: "PENDING_PAYMENT",
      items: [
        {
          productId: "p-01",
          variantId: "p-01-v1",
          productName: "천연고무 노즈워크 콩 장난감",
          optionLabel: "",
          unitPrice: 12900,
          quantity: 2,
          isReturnRestricted: false,
        },
      ],
      shippingAddress: address("김하늘", "010-1234-5678"),
      shippingRegion: "STANDARD",
      amounts: { itemsSubtotal: 25800, shippingFee: 3000, total: 28800 },
      isFreeShippingApplied: false,
      createdAt: new Date("2026-07-10T09:12:00+09:00"),
    },
    {
      id: "o-02",
      orderNo: "260709-H7RWQ4TN",
      userId: "u-02",
      status: "PAID",
      items: [
        {
          productId: "p-05",
          variantId: "p-05-v6",
          productName: "도넛형 극세사 방석",
          optionLabel: "사이즈 M / 그레이",
          unitPrice: 29900,
          quantity: 1,
          isReturnRestricted: false,
        },
        {
          productId: "p-09",
          variantId: "p-09-v14",
          productName: "반사 리드줄 1.5m",
          optionLabel: "색상 블랙",
          unitPrice: 16900,
          quantity: 1,
          isReturnRestricted: false,
        },
      ],
      shippingAddress: address("이도윤", "010-2345-6789"),
      shippingRegion: "STANDARD",
      amounts: { itemsSubtotal: 46800, shippingFee: 0, total: 46800 },
      isFreeShippingApplied: true,
      createdAt: new Date("2026-07-09T14:03:00+09:00"),
      paidAt: new Date("2026-07-09T14:05:00+09:00"),
    },
    {
      id: "o-03",
      orderNo: "260709-B3XCVN9D",
      userId: "u-03",
      status: "PREPARING",
      items: [
        {
          productId: "p-11",
          variantId: "p-11-v17",
          productName: "숯 배변패드 (약콩·데오드란트)",
          optionLabel: "수량 100매",
          unitPrice: 22900,
          quantity: 2,
          isReturnRestricted: true,
        },
      ],
      shippingAddress: address("박서연", "010-3456-7890"),
      shippingRegion: "JEJU",
      amounts: { itemsSubtotal: 45800, shippingFee: 3000, total: 48800 },
      isFreeShippingApplied: true,
      createdAt: new Date("2026-07-09T10:41:00+09:00"),
      paidAt: new Date("2026-07-09T10:42:00+09:00"),
    },
    {
      id: "o-04",
      orderNo: "260708-P5WMK2RJ",
      userId: "u-04",
      status: "SHIPPING",
      items: [
        {
          productId: "p-08",
          variantId: "p-08-v12",
          productName: "논슬립 강아지 하네스",
          optionLabel: "사이즈 M / 블랙",
          unitPrice: 24900,
          quantity: 1,
          isReturnRestricted: false,
        },
      ],
      shippingAddress: address("최지우", "010-4567-8901"),
      shippingRegion: "STANDARD",
      amounts: { itemsSubtotal: 24900, shippingFee: 3000, total: 27900 },
      isFreeShippingApplied: false,
      createdAt: new Date("2026-07-08T16:20:00+09:00"),
      paidAt: new Date("2026-07-08T16:21:00+09:00"),
    },
    {
      id: "o-05",
      orderNo: "260706-T8NQZ4WV",
      userId: "u-02",
      status: "DELIVERED",
      items: [
        {
          productId: "p-14",
          variantId: "p-14-v20",
          productName: "저자극 약산성 샴푸 500ml",
          optionLabel: "",
          unitPrice: 15900,
          quantity: 2,
          isReturnRestricted: true,
        },
      ],
      shippingAddress: address("이도윤", "010-2345-6789"),
      shippingRegion: "STANDARD",
      amounts: { itemsSubtotal: 31800, shippingFee: 0, total: 31800 },
      isFreeShippingApplied: true,
      createdAt: new Date("2026-07-06T11:02:00+09:00"),
      paidAt: new Date("2026-07-06T11:03:00+09:00"),
      deliveredAt: new Date("2026-07-08T13:30:00+09:00"),
    },
    {
      id: "o-06",
      orderNo: "260701-C2JDF7HK",
      userId: "u-05",
      status: "CONFIRMED",
      items: [
        {
          productId: "p-04",
          variantId: "p-04-v4",
          productName: "원목 스크래처 하우스",
          optionLabel: "",
          unitPrice: 34000,
          quantity: 1,
          isReturnRestricted: false,
        },
      ],
      shippingAddress: address("정민준", "010-5678-9012"),
      shippingRegion: "STANDARD",
      amounts: { itemsSubtotal: 34000, shippingFee: 0, total: 34000 },
      isFreeShippingApplied: true,
      createdAt: new Date("2026-07-01T09:00:00+09:00"),
      paidAt: new Date("2026-07-01T09:01:00+09:00"),
      deliveredAt: new Date("2026-07-03T15:00:00+09:00"),
      confirmedAt: new Date("2026-07-05T09:00:00+09:00"),
    },
    {
      id: "o-07",
      orderNo: "260708-M9XKW3QF",
      userId: "u-06",
      status: "CANCELLED",
      items: [
        {
          productId: "p-12",
          variantId: "p-12-v18",
          productName: "벤토나이트 응고 모래 6kg",
          optionLabel: "",
          unitPrice: 18900,
          quantity: 1,
          isReturnRestricted: true,
        },
      ],
      shippingAddress: address("한수아", "010-6789-0123"),
      shippingRegion: "ISLAND",
      amounts: { itemsSubtotal: 18900, shippingFee: 8000, total: 26900 },
      isFreeShippingApplied: false,
      createdAt: new Date("2026-07-08T08:15:00+09:00"),
      paidAt: new Date("2026-07-08T08:16:00+09:00"),
      cancelledAt: new Date("2026-07-08T09:00:00+09:00"),
    },
  ];
}

let orders: Order[] | null = null;

function store(): Order[] {
  if (!orders) orders = buildMockOrders();
  return orders;
}

export function listOrders(status?: OrderStatus): Order[] {
  const all = [...store()].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return status ? all.filter((o) => o.status === status) : all;
}

export function getOrder(orderId: string): Order | null {
  return store().find((o) => o.id === orderId) ?? null;
}

/** 현재 상태에서 관리자가 전이시킬 수 있는 다음 상태 목록 — 허용 전이만 노출(C-6). */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  return ORDER_STATUSES.filter((to) => canTransition(status, to));
}

export type ChangeStatusResult = { ok: true } | { ok: false; error: string };

/** 상태 전이 적용 — core state-machine이 검증하고, 여기서는 타임스탬프만 채운다. */
export function changeOrderStatus(orderId: string, to: OrderStatus): ChangeStatusResult {
  const order = getOrder(orderId);
  if (!order) return { ok: false, error: "존재하지 않는 주문입니다" };

  try {
    order.status = transition(order.status, to);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "상태 전이 실패" };
  }

  const now = new Date();
  if (to === "PAID") order.paidAt = now;
  if (to === "DELIVERED") order.deliveredAt = now;
  if (to === "CONFIRMED") order.confirmedAt = now;
  if (to === "CANCELLED") order.cancelledAt = now;
  return { ok: true };
}

/** 대시보드용 상태별 주문 수. */
export function countOrdersByStatus(): Record<OrderStatus, number> {
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<
    OrderStatus,
    number
  >;
  for (const o of store()) counts[o.status] += 1;
  return counts;
}
