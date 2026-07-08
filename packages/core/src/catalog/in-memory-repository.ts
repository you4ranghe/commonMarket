/**
 * ProductRepository의 in-memory 구현체 — Phase 2 목 데이터 구동용.
 *
 * Phase 3에서 동일한 `ProductRepository` 인터페이스를 구현하는 Prisma 어댑터로
 * 교체한다. apps 레이어는 이 구현체가 아니라 포트 타입에만 의존해야 한다.
 *
 * 노출 규칙 (product-list.md 5장 1항): `판매중`·`품절`만 목록/상세 노출,
 * `판매중지`는 목록 제외·상세 404. 정렬은 결정적(동점 시 id)으로 하여
 * 커서 페이지네이션의 "더보기" 중복을 방지한다 (7장).
 */

import type { AttributeDefinition } from "./attribute";
import type { Category } from "./category";
import type { MockCatalog, MockProduct } from "./mock-data";
import type {
  ProductDetailView,
  ProductListCard,
  ProductListPage,
  ProductListQuery,
  ProductRepository,
  ProductSort,
} from "./repository";
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  representativeVariant,
  toDetailView,
  toListCard,
  toTargetAnimal,
} from "./repository";

export class InMemoryProductRepository implements ProductRepository {
  private readonly categoriesById: Map<string, Category>;
  private readonly attrsById: Map<string, AttributeDefinition>;
  /** 소분류 categoryId → 적용 속성 정의 목록 (표기 순서용). */
  private readonly attrsByCategory: Map<string, AttributeDefinition[]>;

  constructor(private readonly catalog: MockCatalog) {
    this.categoriesById = new Map(catalog.categories.map((c) => [c.id, c]));
    this.attrsById = new Map(catalog.attributeDefinitions.map((a) => [a.id, a]));
    this.attrsByCategory = new Map();
    for (const bind of catalog.categoryAttributes) {
      const def = this.attrsById.get(bind.attributeDefinitionId);
      if (!def) continue;
      const list = this.attrsByCategory.get(bind.categoryId) ?? [];
      list.push(def);
      this.attrsByCategory.set(bind.categoryId, list);
    }
  }

  async list(query: ProductListQuery): Promise<ProductListPage> {
    const visible = this.catalog.products.filter((p) => p.status !== "SUSPENDED");
    const categoryIds = this.resolveCategoryIds(query.categoryCode);

    const filtered = visible.filter((p) => {
      if (categoryIds && !categoryIds.has(p.categoryId)) return false;
      if (query.targetAnimal && toTargetAnimal(p.attributes) !== query.targetAnimal) {
        return false;
      }
      const rep = representativeVariant(p.variants);
      const price = rep?.price ?? p.salePrice;
      if (query.minPrice !== undefined && price < query.minPrice) return false;
      if (query.maxPrice !== undefined && price > query.maxPrice) return false;
      return true;
    });

    const sorted = sortProducts(filtered, query.sort ?? DEFAULT_SORT);

    const limit = query.limit ?? DEFAULT_PAGE_SIZE;
    let startIdx = 0;
    if (query.cursor) {
      const found = sorted.findIndex((p) => p.id === query.cursor);
      startIdx = found >= 0 ? found + 1 : 0;
    }
    const slice = sorted.slice(startIdx, startIdx + limit);
    const hasMore = startIdx + limit < sorted.length;
    const last = slice[slice.length - 1];

    const items: ProductListCard[] = slice.map((p) => toListCard(p, p.variants));
    return {
      items,
      nextCursor: hasMore && last ? last.id : null,
      total: filtered.length,
    };
  }

  async getDetail(productId: string): Promise<ProductDetailView | null> {
    const product = this.catalog.products.find((p) => p.id === productId);
    // 판매중지 상품의 상세 직접 접근은 없는 상품과 동일 처리 (product-detail.md 5장 5항).
    if (!product || product.status === "SUSPENDED") return null;

    return toDetailView({
      product,
      variants: product.variants,
      categoryPath: this.categoryPath(product.categoryId),
      attributeDefs: this.attrsByCategory.get(product.categoryId) ?? [],
      axisLabels: this.catalog.axisLabels,
    });
  }

  async listCategories(): Promise<Category[]> {
    return this.catalog.categories.filter((c) => c.isActive);
  }

  /**
   * 카테고리 code를 대상 소분류 id 집합으로 해석한다.
   * 대분류면 하위 소분류 전체, 소분류면 자신. 없는 code면 빈 집합(결과 0).
   * code 미지정이면 undefined(전체).
   */
  private resolveCategoryIds(code?: string): Set<string> | undefined {
    if (!code) return undefined;
    const category = this.catalog.categories.find((c) => c.code === code);
    if (!category) return new Set();
    if (category.parentId === null) {
      const children = this.catalog.categories.filter((c) => c.parentId === category.id);
      return new Set(children.map((c) => c.id));
    }
    return new Set([category.id]);
  }

  private categoryPath(categoryId: string): { code: string; name: string }[] {
    const leaf = this.categoriesById.get(categoryId);
    if (!leaf) return [];
    const path = [leaf];
    let current = leaf;
    while (current.parentId) {
      const parent = this.categoriesById.get(current.parentId);
      if (!parent) break;
      path.unshift(parent);
      current = parent;
    }
    return path.map((c) => ({ code: c.code, name: c.name }));
  }
}

/** 결정적 정렬 — 동점은 항상 id 오름차순으로 안정화(커서 중복 방지). */
function sortProducts(products: MockProduct[], sort: ProductSort): MockProduct[] {
  const priceOf = (p: MockProduct): number =>
    representativeVariant(p.variants)?.price ?? p.salePrice;

  const byId = (a: MockProduct, b: MockProduct): number => a.id.localeCompare(b.id);

  return [...products].sort((a, b) => {
    switch (sort) {
      case "PRICE_ASC":
        return priceOf(a) - priceOf(b) || byId(a, b);
      case "PRICE_DESC":
        return priceOf(b) - priceOf(a) || byId(a, b);
      case "NEWEST":
      default:
        return b.createdAt.localeCompare(a.createdAt) || byId(a, b);
    }
  });
}

/** 기본 목 카탈로그로 구성한 리포지토리. apps에서 이 인스턴스를 주입해 사용한다. */
export function createMockProductRepository(catalog: MockCatalog): InMemoryProductRepository {
  return new InMemoryProductRepository(catalog);
}
