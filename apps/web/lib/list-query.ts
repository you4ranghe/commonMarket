/**
 * URL 쿼리 ↔ ProductListQuery 변환 (product-list.md 5장 6항: 필터를 URL로 표현).
 * 정렬·필터·커서를 쿼리스트링으로 주고받아 공유·뒤로가기 시 상태를 유지한다.
 */

import type { ProductListQuery, ProductSort, TargetAnimal } from "@common-market/core";

type RawSearchParams = Record<string, string | string[] | undefined>;

const SORTS: ProductSort[] = ["NEWEST", "PRICE_ASC", "PRICE_DESC"];
const ANIMALS: TargetAnimal[] = ["DOG", "CAT", "ALL"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toInt(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function parseListQuery(params: RawSearchParams): ProductListQuery {
  const sort = first(params.sort);
  const animal = first(params.animal);
  return {
    categoryCode: first(params.category),
    targetAnimal: animal && (ANIMALS as string[]).includes(animal)
      ? (animal as TargetAnimal)
      : undefined,
    sort: sort && (SORTS as string[]).includes(sort) ? (sort as ProductSort) : undefined,
    minPrice: toInt(first(params.minPrice)),
    maxPrice: toInt(first(params.maxPrice)),
    cursor: first(params.cursor) ?? null,
  };
}

/**
 * ProductListQuery → URL 검색문자열 (parseListQuery의 역함수).
 * 커서는 목록 이동 시 항상 초기화하므로 직렬화 대상에서 제외한다(더보기는 서버 액션이 담당).
 * 기본값(NEWEST 정렬)은 URL을 깔끔히 유지하기 위해 생략한다.
 */
export function serializeListQuery(query: Partial<ProductListQuery>): string {
  const params = new URLSearchParams();
  if (query.categoryCode) params.set("category", query.categoryCode);
  if (query.targetAnimal) params.set("animal", query.targetAnimal);
  if (query.sort && query.sort !== "NEWEST") params.set("sort", query.sort);
  if (query.minPrice !== undefined) params.set("minPrice", String(query.minPrice));
  if (query.maxPrice !== undefined) params.set("maxPrice", String(query.maxPrice));
  return params.toString();
}

/** 목록 링크 href — 검색문자열이 있으면 `?`를 붙인다. */
export function listHref(query: Partial<ProductListQuery>): string {
  const qs = serializeListQuery(query);
  return qs ? `/products?${qs}` : "/products";
}

/** 필터(카테고리 외: 대상 동물·가격)가 하나라도 적용됐는지 — 결과 수 라벨 판단용(P-6 9장). */
export function hasActiveFilter(query: ProductListQuery): boolean {
  return (
    query.targetAnimal !== undefined ||
    query.minPrice !== undefined ||
    query.maxPrice !== undefined
  );
}
