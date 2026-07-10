/**
 * 관리자 카탈로그 포트 — 상품 목록/조회/등록/수정 (백로그 E7-1, Phase 3 C-6).
 *
 * 고객용 조회 포트(`repository.ts`)와 분리된 쓰기 포함 포트다.
 * Phase 3 초반은 in-memory 구현(`in-memory-admin-repository.ts`)으로 동작시키고,
 * 후반에 동일 인터페이스의 Prisma 어댑터로 교체한다 — apps/admin은 포트에만 의존한다.
 *
 * 도메인 규칙(검증)은 순수 함수 `validateAdminProductInput`에 고정한다:
 *   - 상품은 활성 소분류(리프)에만 소속 (category.ts `canAssignProduct`)
 *   - 옵션 축 최대 2개·중복 금지 (product.ts `validateOptionAxes`)
 *   - 필수 속성 존재 + 속성 값 타입/허용값 (attribute.ts `validateAttributeValue`)
 *   - 가격은 양의 정수(원), 판매가 ≤ 정가, 재고는 0 이상 정수
 *   - variant 옵션 값은 옵션 축과 정확히 일치, 옵션 조합 중복 금지
 */

import type { AttributeDefinition, ProductAttributeValues } from "./attribute";
import { validateAttributeValue } from "./attribute";
import type { Category } from "./category";
import { canAssignProduct } from "./category";
import type { Product, ProductVariant, SaleStatus } from "./product";
import { MAX_OPTION_AXES } from "./product";

/** 관리자가 직접 지정할 수 있는 판매 상태 — 품절(SOLD_OUT)은 재고에서 파생된다. */
export type AdminSaleStatusInput = "ON_SALE" | "SUSPENDED";

export interface AdminProductListQuery {
  /** 상품명 부분 일치 (대소문자 무시) */
  keyword?: string;
  /** 카테고리 code — 대분류면 하위 소분류 전체 포함 */
  categoryCode?: string;
  /** 파생 판매 상태 필터 */
  status?: SaleStatus;
}

/** 관리자 목록 행 — 파생 상태·재고 합계 포함. */
export interface AdminProductRow {
  productId: string;
  name: string;
  categoryId: string;
  /** "대분류 > 소분류" 표기용 경로명 */
  categoryName: string;
  /** 파생 판매 상태 (deriveSaleStatus) */
  status: SaleStatus;
  /** 대표(최저가 활성) variant 판매가 — 활성 variant 없으면 salePrice */
  representativePrice: number;
  /** 전체 variant 재고 합계 */
  totalStock: number;
  variantCount: number;
  isReturnRestricted: boolean;
  createdAt: string;
}

export interface AdminVariantInput {
  /** 기존 variant 수정 시 id 유지 — 없으면 신규 발급 */
  id?: string;
  options: Record<string, string>;
  price: number;
  listPrice?: number;
  stock: number;
  isActive: boolean;
}

export interface AdminProductInput {
  name: string;
  categoryId: string;
  listPrice: number;
  salePrice: number;
  description: string;
  images: string[];
  isReturnRestricted: boolean;
  attributes: ProductAttributeValues;
  optionAxes: string[];
  variants: AdminVariantInput[];
  status: AdminSaleStatusInput;
}

/** 상품 수정 화면용 상세 — 고객용 DetailView와 달리 원본 필드를 그대로 노출한다. */
export interface AdminProductDetail extends Product {
  createdAt: string;
  variants: ProductVariant[];
}

/** 카테고리에 바인딩된 속성 정의 + 필수 여부 (등록/수정 폼 렌더링용). */
export interface CategoryAttributeView {
  definition: AttributeDefinition;
  isRequired: boolean;
}

export type AdminWriteResult =
  | { ok: true; productId: string }
  | { ok: false; errors: string[] };

/** 관리자 카탈로그 포트. Phase 3 후반 Prisma 어댑터가 동일 시그니처를 구현한다. */
export interface AdminCatalogRepository {
  listProducts(query: AdminProductListQuery): Promise<AdminProductRow[]>;
  getProduct(productId: string): Promise<AdminProductDetail | null>;
  createProduct(input: AdminProductInput): Promise<AdminWriteResult>;
  updateProduct(productId: string, input: AdminProductInput): Promise<AdminWriteResult>;
  /** 전체 카테고리 트리 (비활성 포함 — 관리 화면은 전체를 본다) */
  listCategories(): Promise<Category[]>;
  /** 소분류에 바인딩된 속성 정의 (폼 필드 구성용) */
  listCategoryAttributes(categoryId: string): Promise<CategoryAttributeView[]>;
}

// ── 입력 검증 (순수 함수) ─────────────────────────────────────────────

export interface AdminProductValidationContext {
  /** input.categoryId로 찾은 카테고리 — 없으면 undefined */
  category: Category | undefined;
  /** 해당 카테고리에 하위 카테고리가 있는지 (리프 판정) */
  categoryHasChildren: boolean;
  /** 카테고리에 바인딩된 속성 정의 */
  categoryAttributes: readonly CategoryAttributeView[];
}

function isPositiveInt(n: number): boolean {
  return Number.isInteger(n) && n > 0;
}

function isNonNegativeInt(n: number): boolean {
  return Number.isInteger(n) && n >= 0;
}

/** 검증 오류 메시지 목록을 반환한다 — 빈 배열이면 유효. */
export function validateAdminProductInput(
  input: AdminProductInput,
  ctx: AdminProductValidationContext,
): string[] {
  const errors: string[] = [];

  if (input.name.trim().length === 0) {
    errors.push("상품명을 입력해야 합니다");
  }

  if (!ctx.category) {
    errors.push("존재하지 않는 카테고리입니다");
  } else if (!canAssignProduct(ctx.category, ctx.categoryHasChildren)) {
    errors.push("상품은 활성 소분류 카테고리에만 등록할 수 있습니다");
  }

  if (!isPositiveInt(input.listPrice)) errors.push("정가는 양의 정수(원)여야 합니다");
  if (!isPositiveInt(input.salePrice)) errors.push("판매가는 양의 정수(원)여야 합니다");
  if (
    isPositiveInt(input.listPrice) &&
    isPositiveInt(input.salePrice) &&
    input.salePrice > input.listPrice
  ) {
    errors.push("판매가는 정가를 초과할 수 없습니다");
  }

  if (input.images.length === 0) {
    errors.push("상품 이미지는 최소 1장 필요합니다");
  }

  // 옵션 축 — product.ts 규칙 (최대 2축, 중복 금지)
  if (input.optionAxes.length > MAX_OPTION_AXES) {
    errors.push(`옵션 축은 최대 ${MAX_OPTION_AXES}개까지 허용됩니다`);
  }
  if (new Set(input.optionAxes).size !== input.optionAxes.length) {
    errors.push("옵션 축이 중복되었습니다");
  }

  // variant — 최소 1개, 옵션 값은 축과 정확히 일치, 조합 중복 금지
  if (input.variants.length === 0) {
    errors.push("variant는 최소 1개 필요합니다");
  }
  const seenCombos = new Set<string>();
  for (const [i, variant] of input.variants.entries()) {
    const label = `variant #${i + 1}`;
    const optionKeys = Object.keys(variant.options).sort();
    const axes = [...input.optionAxes].sort();
    if (optionKeys.join("|") !== axes.join("|")) {
      errors.push(`${label}: 옵션 값이 옵션 축(${input.optionAxes.join(", ") || "없음"})과 일치해야 합니다`);
    } else {
      const combo = input.optionAxes.map((axis) => variant.options[axis]).join("|");
      if (seenCombos.has(combo)) {
        errors.push(`${label}: 옵션 조합이 중복되었습니다`);
      }
      seenCombos.add(combo);
    }
    if (!isPositiveInt(variant.price)) errors.push(`${label}: 판매가는 양의 정수여야 합니다`);
    if (variant.listPrice !== undefined && !isPositiveInt(variant.listPrice)) {
      errors.push(`${label}: 정가는 양의 정수여야 합니다`);
    }
    if (!isNonNegativeInt(variant.stock)) errors.push(`${label}: 재고는 0 이상의 정수여야 합니다`);
  }

  // 카테고리별 속성 — 필수 존재 + 값 검증 (정의 없는 코드는 보존 원칙에 따라 통과)
  for (const { definition, isRequired } of ctx.categoryAttributes) {
    if (!definition.isActive) continue;
    const value = input.attributes[definition.code];
    if (value === undefined) {
      if (isRequired) errors.push(`필수 속성 '${definition.name}'(${definition.code})이 없습니다`);
      continue;
    }
    const result = validateAttributeValue(definition, value);
    if (!result.ok) errors.push(result.error);
  }

  return errors;
}
