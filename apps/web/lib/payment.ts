/**
 * 결제 게이트웨이 접근 지점 (apps/web ↔ packages/core 연결).
 *
 * Phase 3 초반은 목 게이트웨이(MockPaymentGateway)로 승인/취소/조회를 시뮬레이션한다.
 * 실제 PG(토스페이먼츠/포트원) 어댑터가 준비되면 이 파일만 교체한다 — 서버 액션은
 * `PaymentGateway` 포트 타입에만 의존한다.
 *
 * TODO(C-7/Phase3 후반): createMockPaymentGateway → 실 PG 어댑터로 교체 (백로그 E4-2).
 */

import { createMockPaymentGateway, type PaymentGateway } from "@common-market/core";

// 서버 액션/RSC 레이어 간 모듈 이중 인스턴스 문제 회피 — globalThis 고정(멱등 기록 공유).
const GLOBAL_KEY = "__cmPaymentGateway";

type GlobalWithGateway = typeof globalThis & { [GLOBAL_KEY]?: PaymentGateway };

export function getPaymentGateway(): PaymentGateway {
  return ((globalThis as GlobalWithGateway)[GLOBAL_KEY] ??= createMockPaymentGateway());
}
