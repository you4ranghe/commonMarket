/**
 * 관리자 카탈로그 리포지토리 접근 지점 (apps/admin ↔ packages/core 연결).
 *
 * Phase 3 초반은 in-memory 목 구현체를 쓴다 — 등록/수정은 프로세스 메모리에만
 * 반영되며 서버 재시작 시 초기화된다. 페이지는 `AdminCatalogRepository` 포트
 * 타입에만 의존하므로, Phase 3 후반 이 파일만 Prisma 어댑터로 교체하면 된다.
 *
 * TODO(C-6/Phase3 후반): createMockAdminCatalogRepository → PrismaAdminCatalogRepository 교체.
 */

import {
  createMockAdminCatalogRepository,
  MOCK_CATALOG,
  type AdminCatalogRepository,
} from "@common-market/core";

let instance: AdminCatalogRepository | null = null;

export function getAdminCatalogRepository(): AdminCatalogRepository {
  if (!instance) {
    instance = createMockAdminCatalogRepository(MOCK_CATALOG);
  }
  return instance;
}
