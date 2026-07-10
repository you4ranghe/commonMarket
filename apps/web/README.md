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
| `/checkout` | `app/checkout/page.tsx` | 주문서 — 배송지·결제수단·금액 패널 + 목 PG 결제 조립 완료 (C-7) |
| `/checkout/complete/[orderNo]` | `app/checkout/complete/[orderNo]/page.tsx` | 주문 완료 — in-memory 주문 저장소에서 PAID 주문 표시 (C-7) |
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
쓴다: `@common-market/core/cart`(clampQuantity), `@common-market/core/shipping`(배송비),
`@common-market/core/shipping/region`(우편번호 지역 판별 — C-7 추가). 타입은
`import type`로 배럴에서 가져와도 무방(런타임에 소거).

### 주의 — in-memory 싱글턴은 globalThis에 고정 (C-7)
Next.js는 **서버 액션(action-browser) 레이어와 RSC 레이어에서 같은 모듈을 별도 인스턴스로
로드**한다. 모듈 스코프 변수로 만든 in-memory 저장소는 레이어 간 공유되지 않는다(서버 액션이
저장한 주문을 페이지가 못 읽는 실제 버그가 있었다). 목 단계의 프로세스 단일 상태는 반드시
`globalThis` 키로 고정한다 — `lib/catalog.ts`(목 카탈로그·리포지토리), `lib/order-store.ts`(주문),
`lib/payment.ts`(목 게이트웨이)가 이 패턴을 쓴다. Prisma 교체 시 자연 해소.

## C-7 주문서·결제 조립 (2026-07-10, 완료 — 목 PG)

order-payment.md(정의서)·screens/order-payment.md(시안) 기준. DB·실 PG 없이 구매 흐름을
장바구니/바로구매 → 주문서 → 목 승인 → 주문 완료까지 완결했다.

- **core 신규**: `payment/mock-gateway.ts`(승인/취소/조회/웹훅 시뮬레이션 — 멱등·부분 취소·
  사용자 취소 구분, pgPaymentKey에 outcome 인코딩), `order/create-order.ts`(주문 생성 유스케이스 —
  재검증 5.1·스냅샷 5.2·금액 검증 5.3·배송비 배송 제3조·주문번호 5.5), `Order.payment` 스냅샷
  (정의서 6장 payment 항목). 테스트 22개 추가(계 144개).
- **주문서** `app/checkout/_components/CheckoutView.tsx`(client) + `actions.ts`(`placeOrder`):
  진입 재검증(`resolveCartLines` 재사용, 불가 항목 모달→복귀), 배송지 폼(FormField, blur 검증),
  우편번호 즉시 지역 판별→추가 배송비 행(7장), 결제수단 SelectableCard(카드/간편결제,
  가상계좌 자리 예약 disabled), 반품 제한 warning·배송비 소급 공제 info 고지(5.9·3장, 문구는
  `lib/policy-content` 단일 출처를 서버 페이지에서 props로 주입 — client 번들에 core 배럴 금지),
  동의 체크 전 결제하기 disabled, ProgressOverlay(결제 중), 실패 시 FormBanner(**사용자 취소는
  배너 생략** — 목 게이트웨이 failCode로 구분).
- **주문 완료** `app/checkout/complete/[orderNo]`: StatusPanel success + 주문번호 복사 +
  확정 배송 안내 문구(2026-07-08, 임의 수정 금지) + 상품/배송지/결제 내역 카드.
- **진입 교체**: 상세 "바로 구매" → `/checkout?productId=&variantId=&quantity=` 직행(C-4 임시
  흐름 해소), 장바구니 "주문하기" → `/checkout`. 주문 완료 시 주문된 라인 localStorage 제거.
- **재고 차감은 결제 승인 시점**(5.1) — 목 카탈로그 직접 차감(`decrementMockStock`).
- **목 PG 실패 데모**: `/checkout?mockPay=fail`(승인 거절 → 에러 배너 + 재시도),
  `?mockPay=cancel`(사용자 취소 → 배너 없이 주문서 복귀). 실 PG 어댑터 교체 시 제거.

### C-7 TODO (후속 작업)
- **실 PG 어댑터**(백로그 E4-2): `lib/payment.ts` 교체 + 결제창 연동. 이때 결과 유실
  복구("결제 확인 중" 화면, 5.7 폴링/웹훅), 결제 실패 재시도의 동일 주문 재사용(attemptSeq 증가 —
  현재는 재시도마다 새 주문), 결제대기 30분 자동 만료 배치를 함께 구현.
- **주문 저장소 포트**: core에 OrderRepository 포트 + Prisma 어댑터가 생기면
  `lib/order-store.ts`(in-memory)를 교체하고 **apps/admin 주문 목록(현재 로컬 목 7건)을 통합**.
- **회원 트랙**: 주문서는 로그인 필수(2장 1항)이나 인증 미구현으로 게스트(`userId: "guest"`)
  우회 중. 저장 배송지 라디오 목록·기본 배송지도 회원 도입 시 추가.
- **우편번호 검색**: 행안부 도로명주소 API(juso.go.kr, E8-6 확정) 연동 전까지 수동 입력.
- **단계 이탈 방지 모달**(시안 2장): popstate/beforeunload 처리 — 실 PG 도입 시 함께.
- **재고 차감의 core 이동**: DB 전환 시 트랜잭션 원자성을 갖춘 core 유스케이스로.

## 요청사항

- **기획**:
  - 홈(`/`) 화면 정의서가 없어 현재 `/products`로 리다이렉트 처리했다. 별도 랜딩이 필요하면 명세를 요청한다.
  - 목록 **가격대 필터**의 구체 구간(버킷) 정의가 없어 C-4에서는 대상 동물 필터만 구현했다(product-list.md
    3장은 "가격대"만 언급). 가격 필터가 필요하면 구간 값을 명세로 내려주면 `minPrice`/`maxPrice` 질의에 연결한다.
  - 초기 SKU 16개가 페이지 크기(24) 미만이라 "더보기"가 실제로 노출되지 않는다. 버튼·서버 액션 경로는
    구현·연결돼 있으니 데이터가 24개를 넘으면 자동 동작한다.
- **기획(신규, C-7)**: 주문 완료 화면의 "주문 상세 보기" 버튼(정의서 3장)은 주문 조회(마이페이지)
  화면 정의서가 없어 미노출했다. 마이페이지/주문 조회 명세를 요청한다. 또한 주문서의 "반품/환불
  정책 보기" 링크는 웹 정책 페이지가 없어 임시로 요약 모달(`lib/policy-content` 인용)로 처리했다 —
  정책 안내 화면(또는 약관 페이지) 명세가 있으면 링크로 교체한다.
- **퍼블리셔**:
  - ~~**"바로 구매"** 버튼은 주문서(order-payment, Phase 3)가 없어 현재 담기 후 `/cart`로 이동하는 임시 흐름이다~~
    → **해소(C-7, 2026-07-10)**: 주문서 `/checkout` 구현으로 장바구니 미경유 직행으로 교체 완료.
  - 주문서·주문 완료 화면도 **컴포넌트 바깥 레이아웃은 인라인 스타일**(블록 카드·2단 컬럼·요약 행)로
    임시 구성했다 — 기존 항목과 같은 이유(브랜드 확정 후 앱 레벨 레이아웃 클래스 제공 요청).
  - 목록 툴바/그리드, 상세 2단 레이아웃, 장바구니 요약 박스 등 **컴포넌트 바깥 레이아웃은 인라인 스타일**로
    임시 구성했다(C-5 컨벤션 답습, `--cm-*` 변수 우선). 브랜드 확정 후 페이지 레이아웃 CSS를 정식화하려면
    퍼블리셔가 앱 레벨 레이아웃 클래스를 제공해 주기 바란다 — 개발은 컴포넌트 데이터/핸들러만 연결한다.
- **디자이너/기획**: 배송·반품 안내 문구·배송비 값은 `apps/web/lib/policy-content.ts`(단일 출처, 정책 조항
  인용)에서 가져온다. Phase 3에서 DB/CMS로 이관하면 정책 개정 시 배포 없이 갱신된다.
