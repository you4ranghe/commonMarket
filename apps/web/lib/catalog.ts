/**
 * 카탈로그 리포지토리 접근 지점 (apps/web ↔ packages/core 연결).
 *
 * Phase 2는 in-memory 목 구현체를 쓴다. Phase 3에서 이 파일만 Prisma 어댑터로
 * 교체하면 라우트/페이지 코드는 그대로 동작한다 — 페이지는 `ProductRepository`
 * 포트 타입에만 의존한다.
 *
 * TODO(C-4/Phase3): `createMockProductRepository`를 PrismaProductRepository로 교체.
 */

import {
  createMockProductRepository,
  MOCK_CATALOG,
  type ProductRepository,
} from "@common-market/core";

let instance: ProductRepository | null = null;

export function getProductRepository(): ProductRepository {
  if (!instance) {
    instance = createMockProductRepository(MOCK_CATALOG);
  }
  return instance;
}
