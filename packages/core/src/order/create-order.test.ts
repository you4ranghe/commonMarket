import { describe, expect, it } from "vitest";

import type { ProductDetailView, ProductRepository } from "../catalog/repository";
import { createRegionClassifier } from "../shipping/region";
import { ORDER_NO_PATTERN } from "./order-number";
import { buildOptionLabel, createOrder, type CreateOrderInput } from "./create-order";

const NOW = new Date("2026-07-10T10:00:00+09:00");

/** 테스트용 상세 뷰 스텁 — 유스케이스가 참조하는 필드 중심으로 구성. */
function makeDetail(overrides: Partial<ProductDetailView> = {}): ProductDetailView {
  return {
    productId: "p-1",
    name: "강아지 하네스",
    images: ["/img/p-1.jpg"],
    targetAnimal: "DOG",
    categoryId: "c-1",
    categoryPath: [{ code: "walk", name: "외출" }],
    description: "설명",
    specs: [],
    optionAxes: [
      { code: "size", name: "사이즈", values: ["S", "M"] },
      { code: "color", name: "컬러", values: ["그레이"] },
    ],
    variants: [
      {
        id: "v-1",
        options: { size: "M", color: "그레이" },
        price: 13_900,
        originalPrice: null,
        stock: 20,
        soldOut: false,
        lowStock: false,
        isActive: true,
      },
    ],
    representativePrice: 13_900,
    representativeOriginalPrice: null,
    priceRange: false,
    returnRestricted: false,
    saleStatus: "ON_SALE",
    lowStock: false,
    ...overrides,
  };
}

function stubRepository(details: Record<string, ProductDetailView | null>): ProductRepository {
  return {
    async list() {
      throw new Error("not used");
    },
    async getDetail(productId: string) {
      return details[productId] ?? null;
    },
    async listCategories() {
      return [];
    },
  };
}

const ADDRESS = {
  recipient: "김주은",
  phone: "010-1234-5678",
  postalCode: "04524", // 서울 — STANDARD
  address1: "서울시 중구 세종대로 110",
  address2: "1001호",
  requestNote: "문 앞에 놓아주세요",
};

function deps(repo: ProductRepository) {
  return {
    repository: repo,
    regionClassifier: createRegionClassifier(new Set(["23004"])),
    now: () => NOW,
    generateOrderId: () => "order-id-1",
  };
}

function input(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    userId: "guest",
    lines: [{ productId: "p-1", variantId: "v-1", quantity: 2 }],
    shippingAddress: ADDRESS,
    claimedTotal: 13_900 * 2 + 3_000,
    ...overrides,
  };
}

describe("주문 생성 해피 패스 (order-payment.md 5.2·5.5)", () => {
  it("스냅샷·금액·주문번호·결제대기 상태로 주문을 만든다", async () => {
    const repo = stubRepository({ "p-1": makeDetail() });
    const result = await createOrder(input(), deps(repo));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { order } = result;
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.orderNo).toMatch(ORDER_NO_PATTERN);
    expect(order.orderNo.startsWith("260710-")).toBe(true);
    expect(order.id).toBe("order-id-1");
    expect(order.items).toEqual([
      {
        productId: "p-1",
        variantId: "v-1",
        productName: "강아지 하네스",
        optionLabel: "사이즈 M / 컬러 그레이",
        unitPrice: 13_900,
        quantity: 2,
        isReturnRestricted: false,
      },
    ]);
    expect(order.amounts).toEqual({ itemsSubtotal: 27_800, shippingFee: 3_000, total: 30_800 });
    expect(order.shippingRegion).toBe("STANDARD");
    expect(order.isFreeShippingApplied).toBe(false);
    expect(order.createdAt).toBe(NOW);
  });

  it("30,000원 이상이면 기본 배송비 무료 (배송 제3조)", async () => {
    const repo = stubRepository({ "p-1": makeDetail() });
    const result = await createOrder(
      input({ lines: [{ productId: "p-1", variantId: "v-1", quantity: 3 }], claimedTotal: 41_700 }),
      deps(repo),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.amounts).toEqual({ itemsSubtotal: 41_700, shippingFee: 0, total: 41_700 });
    expect(result.order.isFreeShippingApplied).toBe(true);
  });

  it("제주 우편번호는 무료배송이어도 추가 배송비가 붙는다", async () => {
    const repo = stubRepository({ "p-1": makeDetail() });
    const result = await createOrder(
      input({
        lines: [{ productId: "p-1", variantId: "v-1", quantity: 3 }],
        shippingAddress: { ...ADDRESS, postalCode: "63100" },
        claimedTotal: 41_700 + 3_000,
      }),
      deps(repo),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.shippingRegion).toBe("JEJU");
    expect(result.order.amounts.shippingFee).toBe(3_000);
    expect(result.order.isFreeShippingApplied).toBe(true);
  });

  it("반품 제한 상품은 스냅샷에 표시된다 (5.9 고지)", async () => {
    const repo = stubRepository({ "p-1": makeDetail({ returnRestricted: true }) });
    const result = await createOrder(input(), deps(repo));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.items[0]!.isReturnRestricted).toBe(true);
  });
});

describe("주문 생성 거절 (order-payment.md 5.1·5.3·4장)", () => {
  it("빈 주문은 생성 불가", async () => {
    const result = await createOrder(input({ lines: [] }), deps(stubRepository({})));
    expect(result).toEqual({ ok: false, failure: { code: "EMPTY_ORDER" } });
  });

  it("수량이 정수 범위(1~99)를 벗어나면 거절", async () => {
    const repo = stubRepository({ "p-1": makeDetail() });
    const result = await createOrder(
      input({ lines: [{ productId: "p-1", variantId: "v-1", quantity: 0 }] }),
      deps(repo),
    );
    expect(result).toEqual({
      ok: false,
      failure: { code: "INVALID_QUANTITY", variantId: "v-1" },
    });
  });

  it("품절 variant 포함 시 UNAVAILABLE_ITEMS (재고 0 주문 불가)", async () => {
    const detail = makeDetail();
    detail.variants[0] = { ...detail.variants[0]!, stock: 0, soldOut: true };
    const result = await createOrder(input(), deps(stubRepository({ "p-1": detail })));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.failure).toMatchObject({
      code: "UNAVAILABLE_ITEMS",
      items: [{ variantId: "v-1", reason: "SOLD_OUT", productName: "강아지 하네스" }],
    });
  });

  it("재고 부족이면 주문 가능 수량과 함께 거절", async () => {
    const detail = makeDetail();
    detail.variants[0] = { ...detail.variants[0]!, stock: 1 };
    const result = await createOrder(input(), deps(stubRepository({ "p-1": detail })));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.failure).toMatchObject({
      code: "UNAVAILABLE_ITEMS",
      items: [{ variantId: "v-1", reason: "INSUFFICIENT_STOCK", availableStock: 1 }],
    });
  });

  it("상품 없음(판매중지)·variant 비활성은 각각 사유로 거절", async () => {
    const detail = makeDetail();
    detail.variants[0] = { ...detail.variants[0]!, isActive: false };
    const result = await createOrder(
      input({
        lines: [
          { productId: "gone", variantId: "v-x", quantity: 1 },
          { productId: "p-1", variantId: "v-1", quantity: 1 },
        ],
      }),
      deps(stubRepository({ "p-1": detail })),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.failure).toMatchObject({
      code: "UNAVAILABLE_ITEMS",
      items: [
        { productId: "gone", reason: "NOT_FOUND" },
        { productId: "p-1", reason: "VARIANT_UNAVAILABLE" },
      ],
    });
  });

  it("클라이언트 총액이 서버 재계산과 다르면 거절 (5.3 금액 검증)", async () => {
    const repo = stubRepository({ "p-1": makeDetail() });
    const result = await createOrder(input({ claimedTotal: 27_800 }), deps(repo));
    expect(result).toEqual({
      ok: false,
      failure: { code: "AMOUNT_MISMATCH", serverTotal: 30_800 },
    });
  });
});

describe("옵션 표기 스냅샷", () => {
  it("축 이름 + 값으로 조합하고, 옵션 없으면 빈 문자열", () => {
    const detail = makeDetail();
    expect(buildOptionLabel(detail, { size: "M", color: "그레이" })).toBe(
      "사이즈 M / 컬러 그레이",
    );
    expect(buildOptionLabel({ optionAxes: [] }, {})).toBe("");
  });
});
