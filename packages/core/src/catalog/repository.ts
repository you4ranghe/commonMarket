/**
 * 상품 조회 리포지토리 포트 — `docs/planning/specs/product-list.md`·`product-detail.md`.
 *
 * 목록/상세 조회 인터페이스(포트)만 정의한다. Phase 2는 in-memory 구현체
 * (`in-memory-repository.ts` + `mock-data.ts`)로 동작시키고, Phase 3에서 동일
 * 인터페이스를 구현하는 Prisma 어댑터로 교체한다 — apps 레이어는 포트에만 의존한다.
 *
 * 매핑 헬퍼(toListCard/toDetailView)는 구현체와 무관한 순수 함수로,
 * 도메인 규칙(대표 variant 최저가·priceRange·품절·lowStock)을 한 곳에 고정한다.
 */

import type { AttributeDefinition, ProductAttributeValues } from "./attribute";
import type { Category } from "./category";
import type { Product, ProductVariant, SaleStatus } from "./product";
import { deriveSaleStatus } from "./product";

/** 카드/상세 표기용 대상 동물 enum (product-list.md 6장). 유연 속성 값 → enum 매핑. */
export type TargetAnimal = "DOG" | "CAT" | "ALL";

/** 유연 속성 `target-animal`(강아지/고양이/공용) 코드. */
export const TARGET_ANIMAL_ATTR_CODE = "target-animal";

const TARGET_ANIMAL_MAP: Record<string, TargetAnimal> = {
  강아지: "DOG",
  고양이: "CAT",
  공용: "ALL",
};

/** 유연 속성 값을 카드/상세 enum으로 매핑한다. 미상 값은 공용(ALL) 취급. */
export function toTargetAnimal(attributes: ProductAttributeValues): TargetAnimal {
  const raw = attributes[TARGET_ANIMAL_ATTR_CODE];
  return (typeof raw === "string" && TARGET_ANIMAL_MAP[raw]) || "ALL";
}

/**
 * 재고 임박 임계치 — 재고가 이 값 **미만**(0 초과)이면 lowStock=true.
 * "10개 미만일 때만 품절 임박 표기" (product-detail.md 5장 3항). C-3(디자이너 요청) 해소.
 */
export const LOW_STOCK_THRESHOLD = 10;

export function isLowStock(stock: number): boolean {
  return stock > 0 && stock < LOW_STOCK_THRESHOLD;
}

/** 목록 정렬 (product-list.md 5장 4항). 인기순은 판매량 축적 후 P2. */
export type ProductSort = "NEWEST" | "PRICE_ASC" | "PRICE_DESC";
export const DEFAULT_SORT: ProductSort = "NEWEST";

/** 목록 페이지 크기 (product-list.md 3장 — 페이지당 24개). */
export const DEFAULT_PAGE_SIZE = 24;

export interface ProductListQuery {
  /** 대분류 또는 소분류 code. 소분류면 정확 일치, 대분류면 하위 소분류 전체 포함. */
  categoryCode?: string;
  /** 대상 동물 필터 (E2-4 최우선 필터). */
  targetAnimal?: TargetAnimal;
  /** 가격대 필터 (대표가 기준). */
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  /** "더보기" 커서 — 직전 페이지 마지막 카드의 productId (product-list.md 7장 중복 방지). */
  cursor?: string | null;
  limit?: number;
}

/** 목록 카드 필드 — 상세 데이터 미포함 (product-list.md 6장·5장 7항). */
export interface ProductListCard {
  productId: string;
  name: string;
  thumbnailUrl: string;
  targetAnimal: TargetAnimal;
  /** 대표(최저가) variant 판매가 */
  price: number;
  /** 대표 variant 정가 — 있고 price보다 클 때만 (없으면 null) */
  originalPrice: number | null;
  /** variant 가격이 상이하면 true → "12,900원~" 물결 표기 (5장 2항) */
  priceRange: boolean;
  soldOut: boolean;
}

export interface ProductListPage {
  items: ProductListCard[];
  /** null이면 마지막 페이지. */
  nextCursor: string | null;
  /** 필터 적용 후 전체 결과 수 ("전체 N개" 표기 대비 — P-6). */
  total: number;
}

export interface ProductDetailVariant {
  id: string;
  options: Record<string, string>;
  price: number;
  originalPrice: number | null;
  /** 재고 정확 수량은 노출하지 않지만, 담기 검증·표기 판단용으로 전달 (UI는 표기만). */
  stock: number;
  soldOut: boolean;
  /** 재고 10개 미만(0 초과) → "품절 임박" 표기 (5장 3항). */
  lowStock: boolean;
  isActive: boolean;
}

/** 상세 "상품 정보" 표 한 행 — 속성 정의 순서대로 렌더링 (product-attributes.md 4장 4항). */
export interface ProductSpecRow {
  code: string;
  name: string;
  value: string;
}

/** 옵션 축 표기 (드롭다운/버튼형 UI 입력). */
export interface ProductOptionAxis {
  code: string;
  name: string;
  values: string[];
}

export interface ProductDetailView {
  productId: string;
  name: string;
  images: string[];
  targetAnimal: TargetAnimal;
  categoryId: string;
  /** 대분류 > 소분류 경로 (브레드크럼·탭용). */
  categoryPath: { code: string; name: string }[];
  description: string;
  /** 카테고리별 속성 표 (정의 순서). */
  specs: ProductSpecRow[];
  optionAxes: ProductOptionAxis[];
  variants: ProductDetailVariant[];
  /** 대표(최저가) variant 기준 표시가. */
  representativePrice: number;
  representativeOriginalPrice: number | null;
  priceRange: boolean;
  returnRestricted: boolean;
  saleStatus: SaleStatus;
  /** 상품 단위 재고 임박 — 대표 variant가 lowStock인지 (미선택 기본 표기용). C-3. */
  lowStock: boolean;
}

/**
 * 상품 조회 포트. Phase 3 Prisma 어댑터가 동일 시그니처를 구현한다.
 * 쓰기(등록·수정)는 관리자(admin) 별도 포트로 분리 — 여기서는 읽기만.
 */
export interface ProductRepository {
  list(query: ProductListQuery): Promise<ProductListPage>;
  getDetail(productId: string): Promise<ProductDetailView | null>;
  /** 카테고리 트리 (대분류>소분류) — 내비게이션 렌더링용. */
  listCategories(): Promise<Category[]>;
}

// ── 순수 매핑 헬퍼 (구현체 공용) ──────────────────────────────────────

const ACTIVE = (v: ProductVariant): boolean => v.isActive;

/** 활성 variant 중 최저가 1개 (대표 variant). 활성 variant가 없으면 undefined. */
export function representativeVariant(
  variants: readonly ProductVariant[],
): ProductVariant | undefined {
  return variants.filter(ACTIVE).reduce<ProductVariant | undefined>((min, v) => {
    return min === undefined || v.price < min.price ? v : min;
  }, undefined);
}

function originalPriceOf(variant: ProductVariant): number | null {
  return variant.listPrice !== undefined && variant.listPrice > variant.price
    ? variant.listPrice
    : null;
}

/** 활성 variant 판매가가 2종 이상이면 가격대(priceRange) 상품 (5장 2항). */
function hasPriceRange(variants: readonly ProductVariant[]): boolean {
  const prices = new Set(variants.filter(ACTIVE).map((v) => v.price));
  return prices.size > 1;
}

/** 목록 카드 매핑 — 노출 대상 판정은 호출자(list)가 담당한다. */
export function toListCard(product: Product, variants: readonly ProductVariant[]): ProductListCard {
  const rep = representativeVariant(variants);
  const status = deriveSaleStatus(product.status, variants);
  return {
    productId: product.id,
    name: product.name,
    thumbnailUrl: product.images[0] ?? "",
    targetAnimal: toTargetAnimal(product.attributes),
    price: rep?.price ?? product.salePrice,
    originalPrice: rep ? originalPriceOf(rep) : null,
    priceRange: hasPriceRange(variants),
    soldOut: status === "SOLD_OUT",
  };
}

/** 옵션 축별 값 목록을 variant 등장 순서로 수집한다. */
function collectAxisValues(
  axisCode: string,
  variants: readonly ProductVariant[],
): string[] {
  const seen: string[] = [];
  for (const v of variants) {
    const value = v.options[axisCode];
    if (value !== undefined && !seen.includes(value)) seen.push(value);
  }
  return seen;
}

export interface DetailMappingContext {
  product: Product;
  variants: readonly ProductVariant[];
  categoryPath: { code: string; name: string }[];
  /** 이 상품 카테고리에 유효한 속성 정의 (표기 순서 판단용, 정렬 전 상태 무방). */
  attributeDefs: readonly AttributeDefinition[];
  /** 옵션 축 코드 → 표기명. */
  axisLabels: Record<string, string>;
}

/** 상세 뷰 매핑 — variant 재고·lowStock·속성 표·옵션 축을 조립한다. */
export function toDetailView(ctx: DetailMappingContext): ProductDetailView {
  const { product, variants, attributeDefs, axisLabels } = ctx;
  const rep = representativeVariant(variants);
  const status = deriveSaleStatus(product.status, variants);

  const specs: ProductSpecRow[] = attributeDefs
    .filter((def) => def.isActive && product.attributes[def.code] !== undefined)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((def) => ({
      code: def.code,
      name: def.name,
      value: formatAttributeValue(product.attributes[def.code]!, def.unit),
    }));

  const optionAxes: ProductOptionAxis[] = product.optionAxes.map((code) => ({
    code,
    name: axisLabels[code] ?? code,
    values: collectAxisValues(code, variants),
  }));

  return {
    productId: product.id,
    name: product.name,
    images: product.images,
    targetAnimal: toTargetAnimal(product.attributes),
    categoryId: product.categoryId,
    categoryPath: ctx.categoryPath,
    description: product.description,
    specs,
    optionAxes,
    variants: variants.map((v) => ({
      id: v.id,
      options: v.options,
      price: v.price,
      originalPrice: originalPriceOf(v),
      stock: v.stock,
      soldOut: !v.isActive || v.stock <= 0,
      lowStock: isLowStock(v.stock),
      isActive: v.isActive,
    })),
    representativePrice: rep?.price ?? product.salePrice,
    representativeOriginalPrice: rep ? originalPriceOf(rep) : null,
    priceRange: hasPriceRange(variants),
    returnRestricted: product.isReturnRestricted,
    saleStatus: status,
    lowStock: rep !== undefined && isLowStock(rep.stock),
  };
}

function formatAttributeValue(value: unknown, unit?: string): string {
  const text = Array.isArray(value) ? value.join(", ") : String(value);
  return unit ? `${text}${unit}` : text;
}
