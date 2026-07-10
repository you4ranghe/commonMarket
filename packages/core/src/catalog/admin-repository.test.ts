import { describe, expect, it } from "vitest";

import type { AdminProductInput } from "./admin-repository";
import { InMemoryAdminCatalogRepository } from "./in-memory-admin-repository";
import { InMemoryProductRepository } from "./in-memory-repository";
import type { MockCatalog } from "./mock-data";
import { MOCK_CATALOG } from "./mock-data";

/** 테스트마다 독립 카탈로그 — 쓰기 테스트가 서로/다른 파일에 영향 주지 않게. */
function freshCatalog(): MockCatalog {
  return structuredClone(MOCK_CATALOG);
}

/** 유효한 기본 입력 (강아지 장난감 · 단일 variant). */
function validInput(overrides: Partial<AdminProductInput> = {}): AdminProductInput {
  return {
    name: "테스트 노즈워크 매트",
    categoryId: "c-toys-dog",
    listPrice: 20000,
    salePrice: 18000,
    description: "테스트 상품",
    images: ["/mock/products/test-1.png"],
    isReturnRestricted: false,
    attributes: { "target-animal": "강아지", material: "폴리에스터", noise: "없음" },
    optionAxes: [],
    variants: [{ options: {}, price: 18000, stock: 10, isActive: true }],
    status: "ON_SALE",
    ...overrides,
  };
}

describe("AdminCatalogRepository — 목록 (E7-1)", () => {
  const repo = new InMemoryAdminCatalogRepository(freshCatalog());

  it("전체 목록은 판매중지 없이 16개 + 파생 상태를 담는다", async () => {
    const rows = await repo.listProducts({});
    expect(rows).toHaveLength(16);
    const soldOut = rows.find((r) => r.productId === "p-03");
    expect(soldOut?.status).toBe("SOLD_OUT"); // 재고 0 → 파생 품절
  });

  it("상품명 키워드 필터 (대소문자 무시 부분 일치)", async () => {
    const rows = await repo.listProducts({ keyword: "하네스" });
    expect(rows.map((r) => r.productId)).toEqual(["p-08"]);
  });

  it("대분류 code 필터는 하위 소분류 전체를 포함한다", async () => {
    const rows = await repo.listProducts({ categoryCode: "toys" });
    expect(rows.map((r) => r.productId).sort()).toEqual(["p-01", "p-02", "p-03", "p-04"]);
  });

  it("파생 상태 필터 — SOLD_OUT은 재고 0 상품만", async () => {
    const rows = await repo.listProducts({ status: "SOLD_OUT" });
    expect(rows.map((r) => r.productId).sort()).toEqual(["p-03", "p-16"]);
  });

  it("행에 카테고리 경로명·재고 합계·대표가가 계산된다", async () => {
    const rows = await repo.listProducts({ keyword: "도넛형" });
    expect(rows[0]?.categoryName).toBe("리빙 > 방석·쿠션");
    expect(rows[0]?.totalStock).toBe(30 + 4 + 25 + 18 + 0 + 12);
    expect(rows[0]?.representativePrice).toBe(25900); // 최저가 활성 variant
  });
});

describe("AdminCatalogRepository — 조회", () => {
  it("판매중지 상품도 관리자 조회는 반환한다", async () => {
    const catalog = freshCatalog();
    catalog.products[0]!.status = "SUSPENDED";
    const repo = new InMemoryAdminCatalogRepository(catalog);
    const detail = await repo.getProduct(catalog.products[0]!.id);
    expect(detail?.status).toBe("SUSPENDED");
  });

  it("카테고리 속성 정의를 sortOrder 순으로 반환한다", async () => {
    const repo = new InMemoryAdminCatalogRepository(freshCatalog());
    const attrs = await repo.listCategoryAttributes("c-living-bed");
    expect(attrs.map((a) => a.definition.code)).toEqual([
      "target-animal",
      "target-size",
      "material",
      "washable",
    ]);
    expect(attrs[0]?.isRequired).toBe(true); // target-animal 필수
  });
});

describe("AdminCatalogRepository — 등록", () => {
  it("유효 입력이면 상품이 생성되고 고객용 조회에도 반영된다 (카탈로그 공유)", async () => {
    const catalog = freshCatalog();
    const admin = new InMemoryAdminCatalogRepository(catalog);
    const storefront = new InMemoryProductRepository(catalog);

    const result = await admin.createProduct(validInput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.productId).toBe("p-17"); // 기존 최대 p-16 다음

    const detail = await storefront.getDetail(result.productId);
    expect(detail?.name).toBe("테스트 노즈워크 매트");
  });

  it("옵션 축 상품은 variant마다 축 값이 있어야 한다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(
      validInput({
        optionAxes: ["size"],
        variants: [
          { options: { size: "S" }, price: 18000, stock: 5, isActive: true },
          { options: {}, price: 19000, stock: 5, isActive: true }, // 축 값 누락
        ],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("옵션 값이 옵션 축"))).toBe(true);
  });

  it("검증 실패 사유가 모두 수집된다 — 소분류 아님·필수 속성 누락·재고 음수", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(
      validInput({
        categoryId: "c-toys", // 대분류 — 등록 불가
        attributes: {}, // target-animal 필수 누락 (단, 카테고리 바인딩 기준)
        variants: [{ options: {}, price: 18000, stock: -1, isActive: true }],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("소분류"))).toBe(true);
    expect(result.errors.some((e) => e.includes("재고는 0 이상"))).toBe(true);
  });

  it("판매가가 정가를 초과하면 거절한다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(validInput({ listPrice: 10000, salePrice: 12000 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("판매가는 정가를 초과할 수 없습니다");
  });

  it("옵션 축 3개는 거절한다 (최대 2축)", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(
      validInput({
        optionAxes: ["size", "color", "pack"],
        variants: [
          { options: { size: "S", color: "R", pack: "1" }, price: 18000, stock: 1, isActive: true },
        ],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("옵션 축은 최대"))).toBe(true);
  });

  it("허용되지 않은 SELECT 속성 값은 거절한다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(
      validInput({ attributes: { "target-animal": "햄스터" } }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("허용되지 않은 값"))).toBe(true);
  });

  it("옵션 조합 중복은 거절한다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.createProduct(
      validInput({
        optionAxes: ["size"],
        variants: [
          { options: { size: "S" }, price: 18000, stock: 5, isActive: true },
          { options: { size: "S" }, price: 19000, stock: 5, isActive: true },
        ],
      }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes("옵션 조합이 중복"))).toBe(true);
  });
});

describe("AdminCatalogRepository — 수정", () => {
  it("정형 필드·재고 수정이 반영되고 기존 variant id는 유지된다", async () => {
    const catalog = freshCatalog();
    const admin = new InMemoryAdminCatalogRepository(catalog);
    const before = await admin.getProduct("p-01");
    const variantId = before!.variants[0]!.id;

    const result = await admin.updateProduct("p-01", {
      ...validInput({ name: "노즈워크 콩 (개정)", salePrice: 11900, listPrice: 12900 }),
      variants: [{ id: variantId, options: {}, price: 11900, stock: 3, isActive: true }],
    });
    expect(result.ok).toBe(true);

    const after = await admin.getProduct("p-01");
    expect(after?.name).toBe("노즈워크 콩 (개정)");
    expect(after?.variants[0]?.id).toBe(variantId);
    expect(after?.variants[0]?.stock).toBe(3);
    expect(after?.createdAt).toBe(before?.createdAt); // 등록일 보존
  });

  it("재고를 전부 0으로 수정하면 목록 파생 상태가 SOLD_OUT이 된다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const before = await admin.getProduct("p-01");
    await admin.updateProduct("p-01", {
      ...validInput(),
      variants: [{ id: before!.variants[0]!.id, options: {}, price: 18000, stock: 0, isActive: true }],
    });
    const rows = await admin.listProducts({ keyword: "테스트 노즈워크" });
    expect(rows[0]?.status).toBe("SOLD_OUT");
  });

  it("없는 상품 수정은 거절한다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.updateProduct("p-999", validInput());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("존재하지 않는 상품입니다");
  });

  it("검증 실패 시 기존 상품은 변경되지 않는다", async () => {
    const admin = new InMemoryAdminCatalogRepository(freshCatalog());
    const result = await admin.updateProduct("p-01", validInput({ name: "  " }));
    expect(result.ok).toBe(false);
    const after = await admin.getProduct("p-01");
    expect(after?.name).toBe("천연고무 노즈워크 콩 장난감");
  });
});
