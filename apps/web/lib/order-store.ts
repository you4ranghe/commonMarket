/**
 * 주문 in-memory 저장소 — 목 단계(C-7) 임시.
 *
 * core에는 아직 주문 저장소 포트(OrderRepository)가 없어 앱 로컬 Map으로 보관한다.
 * 프로세스 메모리 저장이므로 서버 재시작 시 사라진다(목 전제). 주문 완료 페이지가
 * orderNo로 읽는다.
 *
 * TODO(Phase 3 후반): core에 OrderRepository 포트 + Prisma 어댑터를 만들고 이 파일을
 * 어댑터 접근 지점으로 교체한다. 그 시점에 apps/admin 주문 목록(현재 로컬 목 7건,
 * `apps/admin/lib/orders.ts`)도 같은 포트로 통합한다 — admin 통합은 C-7 범위 밖.
 */

import type { Order } from "@common-market/core";

// Next.js는 서버 액션(action-browser)과 RSC 레이어에서 모듈을 별도 인스턴스로 로드하므로
// 모듈 스코프 Map은 레이어 간 공유되지 않는다 — globalThis에 고정해 단일 저장소를 보장한다.
const GLOBAL_KEY = "__cmOrderStore";

type GlobalWithStore = typeof globalThis & { [GLOBAL_KEY]?: Map<string, Order> };

const orders: Map<string, Order> = ((globalThis as GlobalWithStore)[GLOBAL_KEY] ??= new Map());

export function saveOrder(order: Order): void {
  orders.set(order.orderNo, order);
}

export function getOrder(orderNo: string): Order | undefined {
  return orders.get(orderNo);
}
