/**
 * AdminCatalogRepository의 in-memory 구현체 — Phase 3 초반 목 데이터 구동용.
 *
 * 고객용 `InMemoryProductRepository`와 **같은 MockCatalog 인스턴스를 공유**하면
 * 관리자에서 등록/수정한 내용이 같은 프로세스의 조회에도 반영된다(products 배열 변이).
 * Phase 3 후반에 동일 포트의 Prisma 어댑터로 교체한다 — apps/admin은 포트에만 의존한다.
 *
 * 주의: 프로세스 메모리 저장이므로 서버 재시작 시 초기화된다(목 전제).
 */

import type {
  AdminCatalogRepository,
  AdminProductDetail,
  AdminProductInput,
  AdminProductListQuery,
  AdminProductRow,
  AdminWriteResult,
  CategoryAttributeView,
} from "./admin-repository";
import { validateAdminProductInput } from "./admin-repository";
import type { AttributeDefinition } from "./attribute";
import type { Category } from "./category";
import type { MockCatalog, MockProduct } from "./mock-data";
import type { ProductVariant } from "./product";
import { deriveSaleStatus } from "./product";
import { representativeVariant } from "./repository";

export class InMemoryAdminCatalogRepository implements AdminCatalogRepository {
  private readonly categoriesById: Map<string, Category>;
  private readonly attrsById: Map<string, AttributeDefinition>;

  constructor(
    private readonly catalog: MockCatalog,
    private readonly clock: () => Date = () => new Date(),
  ) {
    this.categoriesById = new Map(catalog.categories.map((c) => [c.id, c]));
    this.attrsById = new Map(catalog.attributeDefinitions.map((a) => [a.id, a]));
  }

  async listProducts(query: AdminProductListQuery): Promise<AdminProductRow[]> {
    const keyword = query.keyword?.trim().toLowerCase();
    const categoryIds = this.resolveCategoryIds(query.categoryCode);

    return this.catalog.products
      .filter((p) => {
        if (keyword && !p.name.toLowerCase().includes(keyword)) return false;
        if (categoryIds && !categoryIds.has(p.categoryId)) return false;
        if (query.status && deriveSaleStatus(p.status, p.variants) !== query.status) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
      .map((p) => this.toRow(p));
  }

  async getProduct(productId: string): Promise<AdminProductDetail | null> {
    // 관리자는 판매중지 상품도 본다 — 고객용(SUSPENDED 404)과 다름.
    return this.catalog.products.find((p) => p.id === productId) ?? null;
  }

  async createProduct(input: AdminProductInput): Promise<AdminWriteResult> {
    const errors = this.validate(input);
    if (errors.length > 0) return { ok: false, errors };

    const productId = this.nextProductId();
    const product: MockProduct = {
      id: productId,
      ...this.toProductFields(input),
      createdAt: this.clock().toISOString(),
      variants: this.buildVariants(productId, input, []),
    };
    this.catalog.products.push(product);
    return { ok: true, productId };
  }

  async updateProduct(productId: string, input: AdminProductInput): Promise<AdminWriteResult> {
    const existing = this.catalog.products.find((p) => p.id === productId);
    if (!existing) return { ok: false, errors: ["존재하지 않는 상품입니다"] };

    const errors = this.validate(input);
    if (errors.length > 0) return { ok: false, errors };

    Object.assign(existing, this.toProductFields(input));
    existing.variants = this.buildVariants(productId, input, existing.variants);
    return { ok: true, productId };
  }

  async listCategories(): Promise<Category[]> {
    return this.catalog.categories;
  }

  async listCategoryAttributes(categoryId: string): Promise<CategoryAttributeView[]> {
    return this.catalog.categoryAttributes
      .filter((bind) => bind.categoryId === categoryId)
      .flatMap((bind) => {
        const definition = this.attrsById.get(bind.attributeDefinitionId);
        return definition ? [{ definition, isRequired: bind.isRequired }] : [];
      })
      .sort((a, b) => a.definition.sortOrder - b.definition.sortOrder);
  }

  // ── 내부 헬퍼 ──────────────────────────────────────────────────────

  private validate(input: AdminProductInput): string[] {
    const category = this.categoriesById.get(input.categoryId);
    const categoryHasChildren = this.catalog.categories.some(
      (c) => c.parentId === input.categoryId,
    );
    const categoryAttributes = this.catalog.categoryAttributes
      .filter((bind) => bind.categoryId === input.categoryId)
      .flatMap((bind) => {
        const definition = this.attrsById.get(bind.attributeDefinitionId);
        return definition ? [{ definition, isRequired: bind.isRequired }] : [];
      });
    return validateAdminProductInput(input, { category, categoryHasChildren, categoryAttributes });
  }

  /** 입력 → 상품 정형 필드 (id/createdAt/variants 제외). */
  private toProductFields(input: AdminProductInput) {
    return {
      name: input.name.trim(),
      listPrice: input.listPrice,
      salePrice: input.salePrice,
      categoryId: input.categoryId,
      status: input.status,
      description: input.description,
      images: [...input.images],
      isReturnRestricted: input.isReturnRestricted,
      attributes: { ...input.attributes },
      optionAxes: [...input.optionAxes],
    };
  }

  /** variant 입력 → 도메인 variant. 기존 id는 유지, 신규는 발급. */
  private buildVariants(
    productId: string,
    input: AdminProductInput,
    existing: readonly ProductVariant[],
  ): ProductVariant[] {
    let seq = existing.reduce((max, v) => {
      const m = /-v(\d+)$/.exec(v.id);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    const existingIds = new Set(existing.map((v) => v.id));

    return input.variants.map((v) => {
      let id = v.id && existingIds.has(v.id) ? v.id : undefined;
      if (!id) {
        seq += 1;
        id = `${productId}-v${seq}`;
      }
      return {
        id,
        productId,
        options: { ...v.options },
        price: v.price,
        stock: v.stock,
        isActive: v.isActive,
        ...(v.listPrice !== undefined ? { listPrice: v.listPrice } : {}),
      };
    });
  }

  private nextProductId(): string {
    const max = this.catalog.products.reduce((acc, p) => {
      const m = /^p-(\d+)$/.exec(p.id);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    return `p-${String(max + 1).padStart(2, "0")}`;
  }

  private toRow(p: MockProduct): AdminProductRow {
    const rep = representativeVariant(p.variants);
    return {
      productId: p.id,
      name: p.name,
      categoryId: p.categoryId,
      categoryName: this.categoryPathName(p.categoryId),
      status: deriveSaleStatus(p.status, p.variants),
      representativePrice: rep?.price ?? p.salePrice,
      totalStock: p.variants.reduce((sum, v) => sum + v.stock, 0),
      variantCount: p.variants.length,
      isReturnRestricted: p.isReturnRestricted,
      createdAt: p.createdAt,
    };
  }

  private categoryPathName(categoryId: string): string {
    const names: string[] = [];
    let current = this.categoriesById.get(categoryId);
    while (current) {
      names.unshift(current.name);
      current = current.parentId ? this.categoriesById.get(current.parentId) : undefined;
    }
    return names.join(" > ");
  }

  /** 카테고리 code → 대상 소분류 id 집합 (in-memory-repository.ts와 동일 규칙). */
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
}

/** 목 카탈로그로 구성한 관리자 리포지토리. apps/admin에서 주입해 사용한다. */
export function createMockAdminCatalogRepository(
  catalog: MockCatalog,
): InMemoryAdminCatalogRepository {
  return new InMemoryAdminCatalogRepository(catalog);
}
