"use server";

/**
 * 목록 서버 액션 — "더보기" 페이지네이션.
 *
 * 리포지토리 접근은 서버에 남기고(포트 의존 유지), 클라이언트 ProductBrowser는
 * 이 액션으로 다음 페이지를 받아 누적한다. 무한 스크롤이 아니라 버튼 트리거
 * (product-list.md 3장). Phase 3에서도 lib/catalog 어댑터만 교체하면 그대로 동작한다.
 */

import type { ProductListPage, ProductListQuery } from "@common-market/core";

import { getProductRepository } from "@/lib/catalog";

export async function loadMoreProducts(query: ProductListQuery): Promise<ProductListPage> {
  return getProductRepository().list(query);
}
