/**
 * 목(mock) 상품 데이터셋 — 반려동물 용품 샘플 16개 SKU.
 *
 * `specs/product-attributes.md` 2장(카테고리 트리)·3장(속성 3층) 정합.
 * DB 연결 전 Phase 2 화면을 동작시키기 위한 in-memory 픽스처다.
 * Prisma 시드로 옮길 때 이 구조(카테고리/속성 정의/상품+variant)를 그대로 사용할 수 있다.
 *
 * 커버리지: 5개 대분류 전체 / 강아지·고양이·공용 / 옵션(사이즈·색상·수량) /
 *   품절(전체·일부 variant) / 재고 임박(lowStock<10) / 할인(정가>판매가) /
 *   가격 상이(priceRange) / 반품 제한 품목(위생·미용).
 */

import type { AttributeDefinition, CategoryAttributeBinding } from "./attribute";
import type { Category } from "./category";
import type { Product, ProductVariant } from "./product";

export interface MockProduct extends Product {
  /** 신상품순 정렬 기준 (product-list.md 5장 4항). */
  createdAt: string;
  variants: ProductVariant[];
}

export interface MockCatalog {
  categories: Category[];
  attributeDefinitions: AttributeDefinition[];
  categoryAttributes: CategoryAttributeBinding[];
  products: MockProduct[];
  /** 옵션 축 코드 → 표기명 (product-attributes.md 3.3). */
  axisLabels: Record<string, string>;
}

// ── 카테고리 트리 (대분류 5 > 소분류) ────────────────────────────────

const cat = (
  id: string,
  code: string,
  name: string,
  parentId: string | null,
  sortOrder: number,
): Category => ({ id, code, name, parentId, sortOrder, isActive: true });

export const CATEGORIES: Category[] = [
  cat("c-toys", "toys", "장난감", null, 1),
  cat("c-toys-dog", "toys-dog", "강아지 장난감", "c-toys", 1),
  cat("c-toys-cat", "toys-cat", "캣토이·스크래처", "c-toys", 2),

  cat("c-living", "living", "리빙", null, 2),
  cat("c-living-bed", "living-bed", "방석·쿠션", "c-living", 1),
  cat("c-living-house", "living-house", "하우스·텐트", "c-living", 2),
  cat("c-living-step", "living-step", "계단·스텝", "c-living", 3),

  cat("c-outdoor", "outdoor", "외출용품", null, 3),
  cat("c-outdoor-leash", "outdoor-leash", "리드줄", "c-outdoor", 1),
  cat("c-outdoor-harness", "outdoor-harness", "하네스", "c-outdoor", 2),
  cat("c-outdoor-carrier", "outdoor-carrier", "이동가방·켄넬", "c-outdoor", 3),

  cat("c-hygiene", "hygiene", "위생·배변", null, 4),
  cat("c-hygiene-pad", "hygiene-pad", "배변패드", "c-hygiene", 1),
  cat("c-hygiene-litter", "hygiene-litter", "배변용 모래", "c-hygiene", 2),
  cat("c-hygiene-wipe", "hygiene-wipe", "물티슈", "c-hygiene", 3),

  cat("c-grooming", "grooming", "미용·목욕", null, 5),
  cat("c-grooming-shampoo", "grooming-shampoo", "샴푸·세정제", "c-grooming", 1),
  cat("c-grooming-brush", "grooming-brush", "브러시", "c-grooming", 2),
  cat("c-grooming-clipper", "grooming-clipper", "이발기", "c-grooming", 3),
];

// ── 유연 속성 정의 (product-attributes.md 3.2) ──────────────────────

const attr = (
  code: string,
  name: string,
  type: AttributeDefinition["type"],
  sortOrder: number,
  extra: Partial<AttributeDefinition> = {},
): AttributeDefinition => ({
  id: `a-${code}`,
  code,
  name,
  type,
  sortOrder,
  isFilterable: false,
  isActive: true,
  ...extra,
});

export const ATTRIBUTE_DEFINITIONS: AttributeDefinition[] = [
  attr("target-animal", "대상 동물", "SELECT", 1, {
    allowedValues: ["강아지", "고양이", "공용"],
    isFilterable: true,
  }),
  attr("target-size", "대상 체급", "SELECT", 2, {
    allowedValues: ["소형(~7kg)", "중형(~15kg)", "대형(15kg~)"],
  }),
  attr("material", "재질", "TEXT", 3),
  attr("washable", "세탁 가능 여부", "SELECT", 4, {
    allowedValues: ["가능", "커버만", "불가"],
  }),
  attr("volume", "용량·규격", "TEXT", 5),
  attr("noise", "소음 유무", "SELECT", 6, { allowedValues: ["있음", "없음"] }),
  attr("kc-cert", "KC 인증 정보", "TEXT", 7),
];

/** 소분류 → 적용 속성 코드 (필수 여부는 초기 전부 선택 속성으로 둔다). */
const CATEGORY_ATTR_MAP: Record<string, string[]> = {
  "c-toys-dog": ["target-animal", "material", "noise"],
  "c-toys-cat": ["target-animal", "material", "noise"],
  "c-living-bed": ["target-animal", "target-size", "material", "washable"],
  "c-living-house": ["target-animal", "target-size", "material", "washable"],
  "c-living-step": ["target-animal", "target-size", "material"],
  "c-outdoor-leash": ["target-animal", "material"],
  "c-outdoor-harness": ["target-animal", "target-size", "material"],
  "c-outdoor-carrier": ["target-animal", "target-size", "material"],
  "c-hygiene-pad": ["target-animal", "volume"],
  "c-hygiene-litter": ["target-animal", "volume"],
  "c-hygiene-wipe": ["target-animal", "volume"],
  "c-grooming-shampoo": ["target-animal", "volume"],
  "c-grooming-brush": ["target-animal", "material"],
  "c-grooming-clipper": ["target-animal", "noise", "kc-cert"],
};

export const CATEGORY_ATTRIBUTES: CategoryAttributeBinding[] = Object.entries(
  CATEGORY_ATTR_MAP,
).flatMap(([categoryId, codes]) =>
  codes.map((code) => ({
    categoryId,
    attributeDefinitionId: `a-${code}`,
    isRequired: code === "target-animal",
  })),
);

export const AXIS_LABELS: Record<string, string> = {
  size: "사이즈",
  color: "색상",
  pack: "수량",
};

// ── 상품 + variant ───────────────────────────────────────────────────

let variantSeq = 0;
function v(
  productId: string,
  options: Record<string, string>,
  price: number,
  stock: number,
  extra: { listPrice?: number; isActive?: boolean } = {},
): ProductVariant {
  variantSeq += 1;
  return {
    id: `${productId}-v${variantSeq}`,
    productId,
    options,
    price,
    stock,
    isActive: extra.isActive ?? true,
    ...(extra.listPrice !== undefined ? { listPrice: extra.listPrice } : {}),
  };
}

const IMG = (label: string): string => `/mock/products/${label}.png`;

export const PRODUCTS: MockProduct[] = [
  // 1. 장난감 · 강아지 — 단일 옵션, 재고 충분
  {
    id: "p-01",
    name: "천연고무 노즈워크 콩 장난감",
    listPrice: 12900,
    salePrice: 12900,
    categoryId: "c-toys-dog",
    status: "ON_SALE",
    description: "숨긴 간식을 찾으며 노즈워크를 즐기는 천연고무 장난감입니다.",
    images: [IMG("nosework-kong-1"), IMG("nosework-kong-2")],
    isReturnRestricted: false,
    attributes: { "target-animal": "강아지", material: "천연고무", noise: "없음" },
    optionAxes: [],
    createdAt: "2026-06-20T00:00:00Z",
    variants: [v("p-01", {}, 12900, 120)],
  },
  // 2. 장난감 · 강아지 — 색상 옵션, 일부 variant lowStock, 할인
  {
    id: "p-02",
    name: "삑삑이 터그 로프",
    listPrice: 12900,
    salePrice: 9900,
    categoryId: "c-toys-dog",
    status: "ON_SALE",
    description: "면 소재 터그 로프에 삑삑이를 넣어 사냥 본능을 자극합니다.",
    images: [IMG("tug-rope-1")],
    isReturnRestricted: false,
    attributes: { "target-animal": "강아지", material: "면", noise: "있음" },
    optionAxes: ["color"],
    createdAt: "2026-06-25T00:00:00Z",
    variants: [
      v("p-02", { color: "레드" }, 9900, 40, { listPrice: 12900 }),
      v("p-02", { color: "블루" }, 9900, 6, { listPrice: 12900 }), // lowStock
    ],
  },
  // 3. 장난감 · 고양이 — 전체 품절
  {
    id: "p-03",
    name: "우다다 캣터널 장난감",
    listPrice: 15800,
    salePrice: 15800,
    categoryId: "c-toys-cat",
    status: "ON_SALE",
    description: "바스락 소리가 나는 3구 터널로 우다다 놀이에 좋습니다.",
    images: [IMG("cat-tunnel-1")],
    isReturnRestricted: false,
    attributes: { "target-animal": "고양이", material: "폴리에스터", noise: "있음" },
    optionAxes: [],
    createdAt: "2026-06-10T00:00:00Z",
    variants: [v("p-03", {}, 15800, 0)], // 재고 0 → 자동 품절
  },
  // 4. 장난감 · 고양이 — 단일
  {
    id: "p-04",
    name: "원목 스크래처 하우스",
    listPrice: 42000,
    salePrice: 34000,
    categoryId: "c-toys-cat",
    status: "ON_SALE",
    description: "골판지 스크래처와 원목 프레임을 결합한 하우스형 스크래처입니다.",
    images: [IMG("scratcher-house-1"), IMG("scratcher-house-2")],
    isReturnRestricted: false,
    attributes: { "target-animal": "고양이", material: "원목·골판지", noise: "없음" },
    optionAxes: [],
    createdAt: "2026-07-01T00:00:00Z",
    variants: [v("p-04", {}, 34000, 33, { listPrice: 42000 })],
  },
  // 5. 리빙 · 방석 — 사이즈×색상, 가격 상이(priceRange), 일부 lowStock, 할인
  {
    id: "p-05",
    name: "도넛형 극세사 방석",
    listPrice: 35900,
    salePrice: 25900,
    categoryId: "c-living-bed",
    status: "ON_SALE",
    description: "포근하게 감싸는 도넛형 방석. 커버는 분리 세탁이 가능합니다.",
    images: [IMG("donut-bed-1"), IMG("donut-bed-2"), IMG("donut-bed-3")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "공용",
      "target-size": "소형(~7kg)",
      material: "극세사·폴리에스터",
      washable: "커버만",
    },
    optionAxes: ["size", "color"],
    createdAt: "2026-06-28T00:00:00Z",
    variants: [
      v("p-05", { size: "S", color: "그레이" }, 25900, 30, { listPrice: 35900 }),
      v("p-05", { size: "S", color: "베이지" }, 25900, 4, { listPrice: 35900 }), // lowStock
      v("p-05", { size: "M", color: "그레이" }, 29900, 25, { listPrice: 39900 }),
      v("p-05", { size: "M", color: "베이지" }, 29900, 18, { listPrice: 39900 }),
      v("p-05", { size: "L", color: "그레이" }, 35900, 0 ), // 일부 품절
      v("p-05", { size: "L", color: "베이지" }, 35900, 12, { listPrice: 45900 }),
    ],
  },
  // 6. 리빙 · 하우스 — 사이즈 옵션, priceRange
  {
    id: "p-06",
    name: "숨숨 텐트 하우스",
    listPrice: 33000,
    salePrice: 28000,
    categoryId: "c-living-house",
    status: "ON_SALE",
    description: "아늑한 공간을 좋아하는 반려동물을 위한 텐트형 하우스입니다.",
    images: [IMG("tent-house-1")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "공용",
      "target-size": "중형(~15kg)",
      material: "폴리에스터",
      washable: "커버만",
    },
    optionAxes: ["size"],
    createdAt: "2026-06-15T00:00:00Z",
    variants: [
      v("p-06", { size: "S" }, 28000, 22),
      v("p-06", { size: "M" }, 33000, 9), // lowStock
    ],
  },
  // 7. 리빙 · 계단 — 단일
  {
    id: "p-07",
    name: "3단 반려동물 계단",
    listPrice: 45000,
    salePrice: 42000,
    categoryId: "c-living-step",
    status: "ON_SALE",
    description: "소파·침대 오르내림 시 관절 부담을 줄여주는 3단 논슬립 계단입니다.",
    images: [IMG("pet-step-1")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "강아지",
      "target-size": "소형(~7kg)",
      material: "고밀도 스펀지",
    },
    optionAxes: [],
    createdAt: "2026-06-05T00:00:00Z",
    variants: [v("p-07", {}, 42000, 40, { listPrice: 45000 })],
  },
  // 8. 외출 · 하네스 — 사이즈×색상, 가격 동일(priceRange=false), 일부 품절
  {
    id: "p-08",
    name: "논슬립 강아지 하네스",
    listPrice: 24900,
    salePrice: 24900,
    categoryId: "c-outdoor-harness",
    status: "ON_SALE",
    description: "가슴을 넓게 지지해 산책 시 목 부담을 줄여주는 조끼형 하네스입니다.",
    images: [IMG("harness-1"), IMG("harness-2")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "강아지",
      "target-size": "중형(~15kg)",
      material: "폴리에스터·에어메시",
    },
    optionAxes: ["size", "color"],
    createdAt: "2026-07-03T00:00:00Z",
    variants: [
      v("p-08", { size: "S", color: "오렌지" }, 24900, 20),
      v("p-08", { size: "S", color: "블랙" }, 24900, 15),
      v("p-08", { size: "M", color: "오렌지" }, 24900, 0), // 일부 품절
      v("p-08", { size: "M", color: "블랙" }, 24900, 30),
      v("p-08", { size: "L", color: "오렌지" }, 24900, 8), // lowStock
      v("p-08", { size: "L", color: "블랙" }, 24900, 25),
    ],
  },
  // 9. 외출 · 리드줄 — 색상 옵션
  {
    id: "p-09",
    name: "반사 리드줄 1.5m",
    listPrice: 16900,
    salePrice: 16900,
    categoryId: "c-outdoor-leash",
    status: "ON_SALE",
    description: "야간 산책 시 시인성을 높이는 반사 스티치 리드줄입니다.",
    images: [IMG("leash-1")],
    isReturnRestricted: false,
    attributes: { "target-animal": "공용", material: "나일론" },
    optionAxes: ["color"],
    createdAt: "2026-06-22T00:00:00Z",
    variants: [
      v("p-09", { color: "블랙" }, 16900, 50),
      v("p-09", { color: "민트" }, 16900, 35),
    ],
  },
  // 10. 외출 · 켄넬 — 단일, 상품 lowStock
  {
    id: "p-10",
    name: "이동가방 켄넬 M",
    listPrice: 62000,
    salePrice: 58000,
    categoryId: "c-outdoor-carrier",
    status: "ON_SALE",
    description: "통풍 메시와 안전 리쉬 고리를 갖춘 이동가방입니다.",
    images: [IMG("carrier-1"), IMG("carrier-2")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "공용",
      "target-size": "소형(~7kg)",
      material: "옥스포드·메시",
    },
    optionAxes: [],
    createdAt: "2026-07-02T00:00:00Z",
    variants: [v("p-10", {}, 58000, 4, { listPrice: 62000 })], // lowStock
  },
  // 11. 위생 · 배변패드 — 수량 팩, priceRange, 반품 제한
  {
    id: "p-11",
    name: "숯 배변패드 (약콩·데오드란트)",
    listPrice: 22900,
    salePrice: 12900,
    categoryId: "c-hygiene-pad",
    status: "ON_SALE",
    description: "숯 성분으로 냄새를 잡고 흡수력을 높인 배변패드입니다.",
    images: [IMG("pad-1")],
    isReturnRestricted: true, // 위생용품 — 반품 제2조 5항
    attributes: { "target-animal": "강아지", volume: "매입" },
    optionAxes: ["pack"],
    createdAt: "2026-06-30T00:00:00Z",
    variants: [
      v("p-11", { pack: "50매" }, 12900, 80),
      v("p-11", { pack: "100매" }, 22900, 60),
    ],
  },
  // 12. 위생 · 모래 — 단일, 반품 제한, lowStock
  {
    id: "p-12",
    name: "벤토나이트 응고 모래 6kg",
    listPrice: 18900,
    salePrice: 18900,
    categoryId: "c-hygiene-litter",
    status: "ON_SALE",
    description: "빠른 응고와 먼지 최소화 처리를 한 벤토나이트 모래입니다.",
    images: [IMG("litter-1")],
    isReturnRestricted: true,
    attributes: { "target-animal": "고양이", volume: "6kg" },
    optionAxes: [],
    createdAt: "2026-06-18T00:00:00Z",
    variants: [v("p-12", {}, 18900, 7)], // lowStock
  },
  // 13. 위생 · 물티슈 — 단일, 반품 제한
  {
    id: "p-13",
    name: "반려동물 저자극 물티슈 80매",
    listPrice: 5900,
    salePrice: 5900,
    categoryId: "c-hygiene-wipe",
    status: "ON_SALE",
    description: "무향·저자극 처방으로 발·눈가·엉덩이 청결 관리에 사용합니다.",
    images: [IMG("wipe-1")],
    isReturnRestricted: true,
    attributes: { "target-animal": "공용", volume: "80매" },
    optionAxes: [],
    createdAt: "2026-06-12T00:00:00Z",
    variants: [v("p-13", {}, 5900, 200)],
  },
  // 14. 미용 · 샴푸 — 단일, 반품 제한
  {
    id: "p-14",
    name: "저자극 약산성 샴푸 500ml",
    listPrice: 19900,
    salePrice: 15900,
    categoryId: "c-grooming-shampoo",
    status: "ON_SALE",
    description: "약산성 처방으로 피부 자극을 줄인 데일리 샴푸입니다.",
    images: [IMG("shampoo-1")],
    isReturnRestricted: true,
    attributes: { "target-animal": "공용", volume: "500ml" },
    optionAxes: [],
    createdAt: "2026-06-27T00:00:00Z",
    variants: [v("p-14", {}, 15900, 90, { listPrice: 19900 })],
  },
  // 15. 미용 · 브러시 — 사이즈 옵션, priceRange
  {
    id: "p-15",
    name: "슬리커 브러시",
    listPrice: 13900,
    salePrice: 11900,
    categoryId: "c-grooming-brush",
    status: "ON_SALE",
    description: "엉킨 털과 빠진 속털을 정리하는 슬리커 브러시입니다.",
    images: [IMG("brush-1")],
    isReturnRestricted: false,
    attributes: { "target-animal": "공용", material: "스테인리스·ABS" },
    optionAxes: ["size"],
    createdAt: "2026-06-08T00:00:00Z",
    variants: [
      v("p-15", { size: "S" }, 11900, 45),
      v("p-15", { size: "L" }, 13900, 30),
    ],
  },
  // 16. 미용 · 이발기 — 단일, KC 인증, 전체 품절
  {
    id: "p-16",
    name: "저소음 반려동물 이발기",
    listPrice: 49000,
    salePrice: 45000,
    categoryId: "c-grooming-clipper",
    status: "ON_SALE",
    description: "저소음 모터와 여러 단계 가이드 콤을 갖춘 가정용 이발기입니다.",
    images: [IMG("clipper-1"), IMG("clipper-2")],
    isReturnRestricted: false,
    attributes: {
      "target-animal": "공용",
      noise: "없음",
      "kc-cert": "KC 인증 R-R-xxx-0000",
    },
    optionAxes: [],
    createdAt: "2026-07-04T00:00:00Z",
    variants: [v("p-16", {}, 45000, 0, { listPrice: 49000 })], // 전체 품절
  },
];

export const MOCK_CATALOG: MockCatalog = {
  categories: CATEGORIES,
  attributeDefinitions: ATTRIBUTE_DEFINITIONS,
  categoryAttributes: CATEGORY_ATTRIBUTES,
  products: PRODUCTS,
  axisLabels: AXIS_LABELS,
};
