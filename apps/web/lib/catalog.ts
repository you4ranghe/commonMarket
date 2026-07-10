/**
 * 카탈로그 리포지토리 접근 지점 (apps/web ↔ packages/core 연결).
 *
 * Phase 2는 in-memory 목 구현체를 쓴다. Phase 3에서 이 파일만 Prisma 어댑터로
 * 교체하면 라우트/페이지 코드는 그대로 동작한다 — 페이지는 `ProductRepository`
 * 포트 타입에만 의존한다.
 *
 * Next.js는 서버 액션(action-browser)과 RSC 레이어에서 모듈을 별도 인스턴스로 로드하므로
 * 목 카탈로그·리포지토리를 globalThis에 고정한다 — 결제 승인 시 재고 차감(C-7)이
 * 페이지 조회에도 반영되게 하기 위함(단일 데이터 보장).
 *
 * TODO(C-4/Phase3): `createMockProductRepository`를 PrismaProductRepository로 교체.
 */

import {
  createMockProductRepository,
  MOCK_CATALOG,
  type MockCatalog,
  type ProductRepository,
} from "@common-market/core";

type GlobalWithCatalog = typeof globalThis & {
  __cmMockCatalog?: MockCatalog;
  __cmProductRepository?: ProductRepository;
};

const g = globalThis as GlobalWithCatalog;

/** 프로세스 유일 목 카탈로그 — 재고 차감 등 변이는 반드시 이 인스턴스에 한다. */
export function getMockCatalog(): MockCatalog {
  return (g.__cmMockCatalog ??= MOCK_CATALOG);
}

export function getProductRepository(): ProductRepository {
  return (g.__cmProductRepository ??= createMockProductRepository(getMockCatalog()));
}
