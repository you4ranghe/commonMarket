# apps/web — 쇼핑몰 프론트엔드

Next.js(App Router) 앱.

- 마크업·스타일: publisher 소유
- 라우팅·데이터·로직: developer 소유

## Phase 2 기반 셋업 (C-5, 2026-07-08)

DB 연결 없이 **in-memory 목 데이터**로 상품 화면을 동작시키는 기반. 데이터는
`packages/core`의 조회 포트(`ProductRepository`) + 목 구현(`InMemoryProductRepository`)에서
가져온다. Phase 3에서 `apps/web/lib/catalog.ts` 한 곳만 Prisma 어댑터로 교체하면 된다.

### 라우팅

| 경로 | 파일 | 상태 |
|---|---|---|
| `/` | `app/page.tsx` | `/products`로 리다이렉트 (홈 명세 없음) |
| `/products` | `app/products/page.tsx` | 목록 — repo.list() 페칭 + `ProductBrowser`(클라이언트) 조립 완료 (C-4) |
| `/products/[id]` | `app/products/[id]/page.tsx` | 상세 — repo.getDetail() 페칭, 없는/판매중지 404 + 갤러리/구매패널/탭 조립 완료 (C-4) |
| `/cart` | `app/cart/page.tsx` | 장바구니 — `CartView`(클라이언트) + `resolveCartLines` 서버 액션 조립 완료 (C-4) |
| `/login` | `app/login/page.tsx` | 스캐폴드 (C-4/Phase3) |
| `/showcase` | `app/showcase/page.tsx` | 기존 UI 쇼케이스 이관 |

- 데이터 접근: `lib/catalog.ts`(리포지토리 싱글턴), `lib/list-query.ts`(URL 쿼리 ↔ ProductListQuery).
- 헤더/GNB: `app/_components/SiteHeader.tsx` — 대분류 데이터 기반 렌더링.
- `next.config.mjs`에 `@common-market/core`를 `transpilePackages`에 추가(TS 소스 직배포).

### 로컬 실행

- `pnpm --filter @common-market/web dev` → http://localhost:3000/products
- 빌드 검증: `pnpm --filter @common-market/web build`

## C-4 상품 화면 조립 (2026-07-10, 완료)

U-3 컴포넌트를 목 데이터에 연결해 목록·상세·장바구니를 실제 동작시켰다. 컴포넌트는
프레젠테이션 전용이므로 상태·페칭·핸들러는 전부 apps/web 쪽에 둔다.

- **목록** `app/products/_components/ProductBrowser.tsx`(client): `ProductCard` 그리드,
  `CategoryTabs`(소분류, 링크형), `FilterChip`(대상 동물 select + 적용 시 remove), `SortDropdown`
  (신상품/가격), `LoadMoreButton`(서버 액션 `actions.ts`로 다음 페이지 누적), 빈 상태 `StatusPanel`
  (필터 결과 0 / 준비 중 카테고리 구분). 결과 수 라벨은 필터 적용 시 "필터 결과 N개", 아니면
  "전체 N개"(product-list.md 9장 P-6). 필터·정렬·카테고리는 URL 질의로 표현(5장 6항).
- **상세** `app/products/[id]/_components/PurchasePanel.tsx`(client): `ImageGallery`,
  `OptionSelect`(2축 조합 품절 판정 포함), `OptionSummary`(lowStock=품절 임박), 단일 variant는
  `QuantityStepper`, `InfoTabs`+`SpecTable`+`PolicyNotice`(배송·반품 안내). 옵션 미선택 담기 차단·
  스크롤(5장 1항), 전체 품절 시 버튼 품절 disabled(4장). 담기→toast + localStorage.
- **배송·반품 안내 공통 블록**(4장 6항): `lib/policy-content.ts`에 단일 출처로 분리(배송비 표는
  core `DEFAULT_SHIPPING_CONFIG`에서 파생, 반품 제4조 4항 표준 문구 원문 인용). **Phase 3에서
  DB PolicySetting/CMS 로더로 교체**(정책 개정 시 배포 없이 갱신).
- **장바구니** `app/cart/_components/CartView.tsx`(client) + `app/cart/actions.ts`(서버 액션
  `resolveCartLines`): localStorage(`lib/cart-storage.ts`) 라인을 서버에서 현재가·재고·상태로
  재검증(5장) → `CartItemRow` + 합계/배송비 요약(core `calculateShippingFee`/`amountToFreeShipping`)
  + `StickyActionBar`. 수량 보정은 core `clampQuantity`, 품절/판매중지는 선택 불가·삭제만.

### 주의 — client 컴포넌트의 core import
core 배럴(`@common-market/core`)은 `order-number.ts`가 `node:crypto`를 정적 import해서 **클라이언트
번들에 넣으면 빌드가 깨진다**. 클라이언트에서 core **값 함수**가 필요하면 client-safe 서브패스를
쓴다: `@common-market/core/cart`(clampQuantity), `@common-market/core/shipping`(배송비). 타입은
`import type`로 배럴에서 가져와도 무방(런타임에 소거).

## 요청사항

- **기획**:
  - 홈(`/`) 화면 정의서가 없어 현재 `/products`로 리다이렉트 처리했다. 별도 랜딩이 필요하면 명세를 요청한다.
  - 목록 **가격대 필터**의 구체 구간(버킷) 정의가 없어 C-4에서는 대상 동물 필터만 구현했다(product-list.md
    3장은 "가격대"만 언급). 가격 필터가 필요하면 구간 값을 명세로 내려주면 `minPrice`/`maxPrice` 질의에 연결한다.
  - 초기 SKU 16개가 페이지 크기(24) 미만이라 "더보기"가 실제로 노출되지 않는다. 버튼·서버 액션 경로는
    구현·연결돼 있으니 데이터가 24개를 넘으면 자동 동작한다.
- **퍼블리셔**:
  - **"바로 구매"** 버튼은 주문서(order-payment, Phase 3)가 없어 현재 담기 후 `/cart`로 이동하는 임시 흐름이다
    (원 명세는 장바구니 미경유 직행). 주문서 구현 시 흐름 교체 예정.
  - 목록 툴바/그리드, 상세 2단 레이아웃, 장바구니 요약 박스 등 **컴포넌트 바깥 레이아웃은 인라인 스타일**로
    임시 구성했다(C-5 컨벤션 답습, `--cm-*` 변수 우선). 브랜드 확정 후 페이지 레이아웃 CSS를 정식화하려면
    퍼블리셔가 앱 레벨 레이아웃 클래스를 제공해 주기 바란다 — 개발은 컴포넌트 데이터/핸들러만 연결한다.
- **디자이너/기획**: 배송·반품 안내 문구·배송비 값은 `apps/web/lib/policy-content.ts`(단일 출처, 정책 조항
  인용)에서 가져온다. Phase 3에서 DB/CMS로 이관하면 정책 개정 시 배포 없이 갱신된다.
