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
| `/products` | `app/products/page.tsx` | 목록 — repo.list() 페칭 + URL 쿼리(카테고리/정렬/커서) 연동. 카드/필터/정렬/더보기 마크업은 **C-4 플레이스홀더** |
| `/products/[id]` | `app/products/[id]/page.tsx` | 상세 — repo.getDetail() 페칭, 없는/판매중지 상품 404. 갤러리/옵션/탭은 **C-4 플레이스홀더** |
| `/cart` | `app/cart/page.tsx` | 스캐폴드 (C-4) |
| `/login` | `app/login/page.tsx` | 스캐폴드 (C-4/Phase3) |
| `/showcase` | `app/showcase/page.tsx` | 기존 UI 쇼케이스 이관 |

- 데이터 접근: `lib/catalog.ts`(리포지토리 싱글턴), `lib/list-query.ts`(URL 쿼리 ↔ ProductListQuery).
- 헤더/GNB: `app/_components/SiteHeader.tsx` — 대분류 데이터 기반 렌더링.
- `next.config.mjs`에 `@common-market/core`를 `transpilePackages`에 추가(TS 소스 직배포).

### 로컬 실행

- `pnpm --filter @common-market/web dev` → http://localhost:3000/products
- 빌드 검증: `pnpm --filter @common-market/web build`

## C-4 착수 시 필요한 것 (U-3 컴포넌트 확정 후)

플레이스홀더 자리마다 `TODO(C-4)` 주석으로 표시해 두었다. 데이터 계약은 core 포트에
고정되어 있으므로 **마크업/상호작용만** 얹으면 된다.

- **목록**: `ProductCard`(카드), `CategoryTabs`(소분류), `FilterChip`(대상 동물·가격),
  `SortDropdown`(정렬), `LoadMoreButton`(nextCursor 더보기), 빈/에러 상태 `StatusPanel`.
  → 입력 타입: `ProductListCard` / `ProductListPage`(core).
- **상세**: `ImageGallery`, `OptionSelect`(옵션 축·variant), `InfoTabs`/`SpecTable`/`PolicyNotice`,
  `StickyActionBar`(담기/바로구매). 옵션 선택-가격-재고 연동은 클라이언트 컴포넌트로 분리
  (product-detail.md 5장 1~3항). → 입력 타입: `ProductDetailView`(core).
- **배송·반품 안내 공통 블록**(product-detail.md 4장 6항): 정책 데이터(배송비 표·반품 제4조 4항
  표준 문구) 참조 렌더링 — 정책 원본 참조 소스를 core 설정/CMS로 분리 후 연결.
- **장바구니**: `CartItemRow`(U-1 존재) + 합계·배송비 요약. 비회원 상태는 localStorage.

## 요청사항

- **퍼블리셔(U-3)**: 위 신규 컴포넌트의 props는 core 조회 타입(`ProductListCard`,
  `ProductDetailView`, `ProductDetailVariant`)을 그대로 받을 수 있게 설계해 주면 연결이 수월하다.
  특히 `ProductDetailVariant`에 `soldOut`·`lowStock`(재고 10개 미만) 플래그가 포함되어 있으니
  옵션 선택지의 "품절"/"품절 임박" 표기에 그대로 쓰면 된다.
- **기획**: 홈(`/`) 화면 정의서가 없어 현재 `/products`로 리다이렉트 처리했다. 별도 랜딩이
  필요하면 명세를 요청한다.
