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
