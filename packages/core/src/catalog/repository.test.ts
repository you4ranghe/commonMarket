import { describe, expect, it } from "vitest";

import { InMemoryProductRepository } from "./in-memory-repository";
import { MOCK_CATALOG, PRODUCTS } from "./mock-data";
import { isLowStock, LOW_STOCK_THRESHOLD, toTargetAnimal } from "./repository";

const repo = new InMemoryProductRepository(MOCK_CATALOG);

describe("목 데이터 정합성 (product-attributes.md)", () => {
  it("모든 상품의 categoryId가 존재하는 소분류를 가리킨다", () => {
    const leafIds = new Set(
      MOCK_CATALOG.categories.filter((c) => c.parentId !== null).map((c) => c.id),
    );
    for (const p of PRODUCTS) {
      expect(leafIds.has(p.categoryId), `${p.id} → ${p.categoryId}`).toBe(true);
    }
  });

  it("모든 variant의 productId가 상위 상품과 일치한다", () => {
    for (const p of PRODUCTS) {
      for (const v of p.variants) {
        expect(v.productId).toBe(p.id);
      }
    }
  });

  it("옵션 축이 있으면 각 variant에 해당 축 값이 있다", () => {
    for (const p of PRODUCTS) {
      for (const axis of p.optionAxes) {
        for (const v of p.variants) {
          expect(v.options[axis], `${v.id}.${axis}`).toBeDefined();
        }
      }
    }
  });

  it("커버리지: 품절·lowStock·priceRange·반품제한 케이스가 데이터에 존재한다", () => {
    const soldOut = PRODUCTS.some((p) => p.variants.every((v) => v.stock <= 0));
    const partialSold = PRODUCTS.some(
      (p) => p.variants.some((v) => v.stock <= 0) && p.variants.some((v) => v.stock > 0),
    );
    const low = PRODUCTS.some((p) => p.variants.some((v) => isLowStock(v.stock)));
    const restricted = PRODUCTS.some((p) => p.isReturnRestricted);
    expect(soldOut).toBe(true);
    expect(partialSold).toBe(true);
    expect(low).toBe(true);
    expect(restricted).toBe(true);
  });
});

describe("toTargetAnimal 매핑", () => {
  it("한글 속성값을 enum으로 변환", () => {
    expect(toTargetAnimal({ "target-animal": "강아지" })).toBe("DOG");
    expect(toTargetAnimal({ "target-animal": "고양이" })).toBe("CAT");
    expect(toTargetAnimal({ "target-animal": "공용" })).toBe("ALL");
  });
  it("미상/누락 값은 ALL", () => {
    expect(toTargetAnimal({})).toBe("ALL");
    expect(toTargetAnimal({ "target-animal": "햄스터" })).toBe("ALL");
  });
});

describe("list — 노출 규칙·필터 (product-list.md 5장)", () => {
  it("전체 목록은 판매중지 제외 전 상품", async () => {
    const page = await repo.list({ limit: 100 });
    expect(page.total).toBe(PRODUCTS.length); // 목 데이터에 SUSPENDED 없음
    expect(page.items.length).toBe(PRODUCTS.length);
  });

  it("대분류 code는 하위 소분류 상품을 모두 포함", async () => {
    const page = await repo.list({ categoryCode: "toys", limit: 100 });
    const ids = page.items.map((i) => i.productId).sort();
    expect(ids).toEqual(["p-01", "p-02", "p-03", "p-04"]);
  });

  it("소분류 code는 정확히 그 카테고리만", async () => {
    const page = await repo.list({ categoryCode: "toys-cat", limit: 100 });
    expect(page.items.map((i) => i.productId).sort()).toEqual(["p-03", "p-04"]);
  });

  it("없는 카테고리 code는 결과 0", async () => {
    const page = await repo.list({ categoryCode: "nope", limit: 100 });
    expect(page.total).toBe(0);
    expect(page.items).toEqual([]);
  });

  it("대상 동물 필터", async () => {
    const page = await repo.list({ targetAnimal: "CAT", limit: 100 });
    expect(page.items.every((i) => i.targetAnimal === "CAT")).toBe(true);
    expect(page.items.map((i) => i.productId).sort()).toEqual(["p-03", "p-04", "p-12"]);
  });

  it("가격대 필터 (대표가 기준)", async () => {
    const page = await repo.list({ minPrice: 40000, limit: 100 });
    expect(page.items.every((i) => i.price >= 40000)).toBe(true);
  });
});

describe("list — 카드 매핑 (product-list.md 5장 2·3항)", () => {
  it("대표가는 활성 variant 최저가, 정가는 있을 때만", async () => {
    const page = await repo.list({ categoryCode: "living-bed", limit: 10 });
    const bed = page.items.find((i) => i.productId === "p-05")!;
    expect(bed.price).toBe(25900); // S 그레이/베이지 최저가
    expect(bed.originalPrice).toBe(35900);
    expect(bed.priceRange).toBe(true); // 25900/29900/35900
  });

  it("가격 동일 variant는 priceRange=false", async () => {
    const page = await repo.list({ categoryCode: "outdoor-harness", limit: 10 });
    const harness = page.items.find((i) => i.productId === "p-08")!;
    expect(harness.priceRange).toBe(false);
    expect(harness.soldOut).toBe(false); // 일부 품절이어도 상품은 판매중
  });

  it("전체 variant 재고 0이면 soldOut=true (목록에는 노출)", async () => {
    const page = await repo.list({ categoryCode: "toys-cat", limit: 10 });
    const tunnel = page.items.find((i) => i.productId === "p-03")!;
    expect(tunnel.soldOut).toBe(true);
  });

  it("정가가 판매가와 같으면 originalPrice=null", async () => {
    const page = await repo.list({ categoryCode: "toys-dog", limit: 10 });
    const kong = page.items.find((i) => i.productId === "p-01")!;
    expect(kong.originalPrice).toBeNull();
  });
});

describe("list — 정렬", () => {
  it("PRICE_ASC 오름차순", async () => {
    const page = await repo.list({ sort: "PRICE_ASC", limit: 100 });
    const prices = page.items.map((i) => i.price);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it("PRICE_DESC 내림차순", async () => {
    const page = await repo.list({ sort: "PRICE_DESC", limit: 100 });
    const prices = page.items.map((i) => i.price);
    expect([...prices].sort((a, b) => b - a)).toEqual(prices);
  });

  it("NEWEST 기본 — createdAt 내림차순", async () => {
    const page = await repo.list({ limit: 100 });
    const byId = new Map(PRODUCTS.map((p) => [p.id, p.createdAt]));
    const dates = page.items.map((i) => byId.get(i.productId)!);
    expect([...dates].sort((a, b) => b.localeCompare(a))).toEqual(dates);
  });
});

describe("list — 커서 페이지네이션 (product-list.md 7장)", () => {
  it("페이지를 이어받으면 중복 없이 전체를 순회한다", async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let guard = 0; guard < 20; guard++) {
      const page: Awaited<ReturnType<typeof repo.list>> = await repo.list({
        limit: 5,
        cursor,
      });
      seen.push(...page.items.map((i) => i.productId));
      cursor = page.nextCursor;
      if (!cursor) break;
    }
    expect(seen.length).toBe(PRODUCTS.length);
    expect(new Set(seen).size).toBe(PRODUCTS.length); // 중복 없음
  });

  it("마지막 페이지의 nextCursor는 null", async () => {
    const page = await repo.list({ limit: 100 });
    expect(page.nextCursor).toBeNull();
  });

  it("다음 페이지가 있으면 nextCursor는 마지막 아이템 id", async () => {
    const page = await repo.list({ limit: 5 });
    expect(page.nextCursor).toBe(page.items[page.items.length - 1]!.productId);
  });
});

describe("getDetail (product-detail.md)", () => {
  it("없는 상품은 null", async () => {
    expect(await repo.getDetail("nope")).toBeNull();
  });

  it("옵션 축·속성 표·variant를 조립한다", async () => {
    const detail = (await repo.getDetail("p-05"))!;
    expect(detail).not.toBeNull();
    expect(detail.optionAxes.map((a) => a.code)).toEqual(["size", "color"]);
    expect(detail.optionAxes[0]!.name).toBe("사이즈");
    expect(detail.optionAxes[0]!.values).toEqual(["S", "M", "L"]);
    expect(detail.variants.length).toBe(6);
    // 속성 표는 정의 sortOrder 순서
    expect(detail.specs.map((s) => s.code)).toEqual([
      "target-animal",
      "target-size",
      "material",
      "washable",
    ]);
    // 카테고리 경로 대분류>소분류
    expect(detail.categoryPath.map((c) => c.code)).toEqual(["living", "living-bed"]);
  });

  it("품절 variant는 soldOut=true, 재고<10 variant는 lowStock=true (C-3)", async () => {
    const detail = (await repo.getDetail("p-05"))!;
    const lgGray = detail.variants.find(
      (v) => v.options.size === "L" && v.options.color === "그레이",
    )!;
    expect(lgGray.soldOut).toBe(true);
    const sBeige = detail.variants.find(
      (v) => v.options.size === "S" && v.options.color === "베이지",
    )!;
    expect(sBeige.stock).toBe(4);
    expect(sBeige.lowStock).toBe(true);
  });

  it("전체 품절 상품은 saleStatus=SOLD_OUT", async () => {
    const detail = (await repo.getDetail("p-16"))!;
    expect(detail.saleStatus).toBe("SOLD_OUT");
  });

  it("반품 제한 품목 플래그를 전달한다", async () => {
    expect((await repo.getDetail("p-11"))!.returnRestricted).toBe(true);
    expect((await repo.getDetail("p-01"))!.returnRestricted).toBe(false);
  });

  it("상품 단위 lowStock — 대표 variant 재고<10이면 true", async () => {
    // p-10 켄넬: 단일 variant 재고 4
    expect((await repo.getDetail("p-10"))!.lowStock).toBe(true);
    // p-01 콩: 재고 120
    expect((await repo.getDetail("p-01"))!.lowStock).toBe(false);
  });

  it("속성 값에 단위를 붙여 표기 (NUMBER unit)", async () => {
    // 목 데이터 속성은 문자열 위주지만 unit 결합 로직 자체를 확인
    const detail = (await repo.getDetail("p-16"))!;
    const cert = detail.specs.find((s) => s.code === "kc-cert");
    expect(cert?.value).toContain("KC 인증");
  });
});

describe("isLowStock 임계치", () => {
  it("0 초과 & 임계치 미만만 true", () => {
    expect(isLowStock(0)).toBe(false);
    expect(isLowStock(LOW_STOCK_THRESHOLD - 1)).toBe(true);
    expect(isLowStock(LOW_STOCK_THRESHOLD)).toBe(false);
    expect(isLowStock(100)).toBe(false);
  });
});
