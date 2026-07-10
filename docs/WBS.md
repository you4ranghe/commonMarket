# 총괄 WBS — common_market

> **이 문서가 프로젝트 상태의 단일 출처다.**
> 새 세션은 이 문서를 가장 먼저 읽고, 각 에이전트는 작업 완료 시 **자기 담당 행만** 갱신한다.
> 상태 값: `⬜ 대기` `🔵 진행중` `⏸ 중단` `✅ 완료` `🙋 사람결정대기`
> 마지막 갱신: 2026-07-10 (개발: C-7 완료 — 주문서·결제 화면 조립(목 PG), 구매 흐름 완결. web/admin build·core 테스트 144개 통과)

## 세션 재개 가이드

1. 이 문서 → `CLAUDE.md` → `docs/CONVENTIONS.md` 순으로 읽는다.
2. `⏸ 중단`/`🔵 진행중` 작업이 있으면 해당 역할 에이전트를 그 작업부터 재개시킨다 (아래 표의 "재개 지침" 참조).
3. 상세 맥락이 필요할 때만 해당 산출물 문서를 읽는다 — 전체 문서를 훑지 않는다 (토큰 절약).
4. 에이전트에게 지시할 때 이 문서의 작업 ID를 인용한다.

## 확정된 핵심 결정 (요약)

- **아이템**: 반려동물 용품, 사료·간식 제외(사료관리법 회피, `[확장 포인트]`). 카테고리: 장난감/리빙/외출/위생·배변/미용·목욕
- **브랜드**: "신뢰 + 따뜻함" — primary 테라코타 `#B14E1C`, secondary 그린티얼 `#1F6E5C`, 웜 그레이 중립
- **배송비**: 기본 3,000 / 30,000 이상 무료 / 제주 +3,000 / 도서산간 +5,000 (설정값 주입식)
- **정책 6종 전부 확정** (`docs/planning/policies/`): 반품·교환/배송/환불/회원/결제/CS운영 — 조항 번호로 인용, 말미 "운영 개시 전 법률 검토 필요"
- **물류**: 자체 포장+택배 위탁 시작, 일 50건 이상 시 3PL 재검토. 초기 SKU 50~100
- **기술**: pnpm 모노레포, Next.js App Router, `packages/ui`는 소스 직배포(`transpilePackages` 필요), 상품 속성 3층 구조(정형/유연 JSONB/variant)

## Phase 1–2 작업 현황

### 기획 (planner) — `docs/planning/`
| ID | 작업 | 상태 | 산출물 |
|---|---|---|---|
| P-1 | 아이템 리서치·확정 | ✅ | `item-research/` (확정: 반려동물 용품) |
| P-2 | 기능 백로그 (E1~E9) | ✅ | `backlog.md` |
| P-3 | 화면 정의서 6종 | ✅ | `specs/` signup-login, cart, order-payment, product-attributes, product-list, product-detail |
| P-4 | 정책 6종 확정 | ✅ | `policies/` |
| P-5 | 디자이너 질의 회신(약관 새탭, 토스트 등 5건) | ✅ | 각 정의서에 반영 |
| P-6 | "전체 N개" 결과 수 표기 P0 포함 여부 확인 (디자이너 질의) | ✅ | `specs/product-list.md` 9장 회신 — P1 유보(검색·필터와 동반), 근거 4건 |

### 디자이너 (designer) — `docs/design/`
| ID | 작업 | 상태 | 산출물 |
|---|---|---|---|
| D-1 | 디자인 토큰 v0.3 | ✅ | `tokens.json` |
| D-2 | 디자인 시스템 (10장) | ✅ | `design-system.md` |
| D-3 | 화면 시안 5종 | ✅ | `screens/` (signup-login, cart, order-payment, product-list, product-detail) |
| D-4 | 토큰 보완 4건 (퍼블리셔 U-2 요청) | ✅ | `tokens.json` v0.3.1: `action.dangerHover`(error.700, 대비 9.11:1)·`shadow.lgUp`(상방향 그림자)·`motion.spinner`(700ms linear infinite, reduced 1400ms) 추가. 스테퍼 ±버튼 32×36px 확정(밀집 컨트롤 예외, WCAG 2.5.8 하한 충족) — `design-system.md` 2·3.2·4.5.1·8.3·부록A. 퍼블리셔 tokens.css 재생성 요청 기록 |

### 퍼블리셔 (publisher) — `packages/ui/`
| ID | 작업 | 상태 | 산출물 / 재개 지침 |
|---|---|---|---|
| U-1 | 공용 컴포넌트 15종 + 토큰 CSS 변환 | ✅ | `src/components/`, `scripts/generate-tokens.mjs`. 타입체크 통과 |
| U-2 | README 사용법·개발 연결 규약 | ✅ | `packages/ui/README.md` (컴포넌트별 데이터/핸들러 연결 지점, 토큰 매핑, 접근성, 디자이너·개발 요청사항). tokens.css v0.3.0 재생성 |
| U-3 | 상품 화면용 신규 컴포넌트 11종 (디자이너 요청) | ✅ | tsx 11종(ProductCard, FilterChip, CategoryTabs, SortDropdown, LoadMoreButton, ImageGallery, OptionSelect, OptionSummary, InfoTabs, SpecTable, PolicyNotice) + `src/styles/product.css`(styles.css에 연결, 공유 프리미티브 cm-thumb-placeholder·cm-chip·cm-menu 포함) + `src/index.ts` export 11종 + `README.md` 연결 규약. InfoTabs 키보드 이동 타입오류(noUncheckedIndexedAccess) 수정. `tsc --noEmit` 통과. 근거: `screens/product-list.md`·`product-detail.md`, core 조회 타입 그대로 수용. → 개발 C-4 착수 가능 |

### 개발 (developer) — `packages/core/`, `apps/*`
| ID | 작업 | 상태 | 산출물 / 재개 지침 |
|---|---|---|---|
| C-1 | 코어 도메인 모델 + Prisma 스키마 + 테스트 69개 | ✅ | `packages/core/` 전체. 테스트 전부 통과 |
| C-2 | 환불 계산 귀책 구분 수정 | ✅ | `packages/core/src/refund/calculate.ts`(faultParty 입력·deriveFaultParty 추가), `calculate.test.ts`(귀책 케이스 5건 추가). 테스트 74개 전체 통과. 환불 제4조 4항 반영 |
| C-3 | 상세 API에 `lowStock` boolean 포함 (디자이너 요청) | ✅ | `packages/core/src/catalog/repository.ts` — `LOW_STOCK_THRESHOLD=10`, variant·상품 단위 lowStock 플래그(`ProductDetailVariant.lowStock`·`ProductDetailView.lowStock`). C-5 리포지토리에 반영 |
| C-4 | Phase 2 상품 화면 조립 (목록·상세·장바구니) | ✅ | U-3 컴포넌트로 목 데이터 실동작 조립. **목록** `apps/web/app/products/_components/ProductBrowser.tsx`+`products/actions.ts`(카드/소분류탭/동물필터/정렬/더보기·결과수 P-6). **상세** `products/[id]/_components/PurchasePanel.tsx`+`products/[id]/page.tsx`(갤러리/옵션2축품절/lowStock/수량/담기·InfoTabs·배송반품안내). **장바구니** `cart/_components/CartView.tsx`+`cart/actions.ts`(localStorage 재검증·배송비·합계). 지원: `lib/{view-helpers,policy-content,cart-storage}.ts`, `lib/list-query.ts`(직렬화). core 서브패스 export 추가(`./cart`·`./shipping`, 클라이언트 번들 node:crypto 회피). next build 통과, core 테스트 104개 회귀 없음. 상세: `apps/web/README.md` |
| C-5 | apps/web Phase 2 기반 셋업 | ✅ | 목 데이터 16 SKU(`packages/core/src/catalog/mock-data.ts`)·조회 포트+in-memory 구현(`repository.ts`·`in-memory-repository.ts`, 테스트 30개)·라우팅(`apps/web/app/products`·`products/[id]`·`cart`·`login`, `/`→`/products`, 쇼케이스→`/showcase`)·리포지토리 연결(`apps/web/lib/`). next build 통과. U-3 의존 마크업은 TODO(C-4) 플레이스홀더로 남김. 상세: `apps/web/README.md` |
| C-7 | 주문서·결제 화면 조립 (목 게이트웨이, 구매 흐름 완결) | ✅ | **core**: `payment/mock-gateway.ts`(승인/취소/조회 시뮬레이션 — 멱등·부분취소·사용자취소 구분)+`order/create-order.ts`(재검증·스냅샷·금액검증·배송비·주문번호)+`Order.payment` 스냅샷, 테스트 22개 추가(계 144개). **web**: `/checkout` 주문서(배송지 폼·지역 추가배송비 즉시 재계산·SelectableCard 결제수단·반품제한/공제 고지·ProgressOverlay·실패 배너, 사용자취소는 배너 생략)+`/checkout/complete/[orderNo]`. 바로구매 직행 교체(C-4 임시 흐름 해소)·주문 완료 시 장바구니 라인 제거. in-memory 싱글턴 globalThis 고정(서버액션/RSC 레이어 이중 인스턴스 버그 수정). web·admin build+스모크(해피패스/실패/품절/금액불일치) 통과. 실 PG·주문 저장소 포트·admin 주문 통합은 TODO — `apps/web/README.md` C-7 절 |
| C-6 | 관리자 페이지(apps/admin) 기반 셋업 + 상품·주문 관리 화면(목 데이터) | ✅ | apps/admin 부트스트랩(Next 15, 포트 3001)·사이드바 GNB·대시보드. **상품**: 목록(검색·카테고리·파생상태 필터)/등록/수정 — core 신규 관리자 포트 `catalog/admin-repository.ts`(검증 `validateAdminProductInput`)+`in-memory-admin-repository.ts`(MOCK_CATALOG 공유, 테스트 18개) 경유 in-memory 반영. **주문**: 목록(상태 필터)/상세/상태 변경 — `state-machine` 허용 전이만 버튼 노출, 주문 목 7건은 admin 로컬(`lib/orders.ts`). 신규 등록은 단일 variant만·옵션 축 편집기/Prisma 교체/인증은 TODO(`apps/admin/README.md`). admin·web build 통과, core 테스트 122개 통과 |

### CS (cs) — `docs/cs/`
| ID | 작업 | 상태 | 산출물 / 재개 지침 |
|---|---|---|---|
| S-1 | FAQ·응대 매뉴얼·반품 안내문 | ✅ | `faq.md`, `response-manual.md`, `return-guide.md` |
| S-2 | 정책 확정판 반영 갱신 | ✅ | `faq.md`·`response-manual.md`·`return-guide.md`. 회원/결제 FAQ 신규·SLA 문구, "배송준비 전" 통일, 교환 차액·도서산간 편도/왕복·귀책불명 미수령·회수 1~3영업일·환불 제4조 4항(판매자 귀책 부분 반품) 반영, 반품 제2조 5항·제4조 4항 원문 교차 확인 완료. 정책 공백 잔여 없음 |

## 사람(의사결정자) 대기 항목 🙋

- 공급처 확보·매입 마진율 (백로그 E9-2, P0)
- 택배사 위탁 계약 → 도서산간 실비·회수 리드타임 확정
- 운영 개시 전 정책 법률 검토
- 트랜잭션 메일 벤더 선정 (SES/NHN Cloud 급)

## 갱신 규칙

- 이 문서는 **공용(총괄) 소유** — 예외적으로 모든 에이전트가 쓸 수 있는 유일한 문서. 단, **자기 역할 표의 행과 "마지막 갱신" 날짜만** 수정한다.
- 작업 완료 시: 상태를 ✅로 바꾸고 산출물 경로를 남긴다. 새 작업이 파생되면 자기 표에 행을 추가한다(타 역할 작업은 총괄이 추가).
- 작업이 중단되면 ⏸ + "재개 지침"(중단 지점, 남은 일, 근거 문서)을 반드시 남긴다.
- 상세 내용은 여기 쓰지 않는다 — 산출물 문서 경로만 가리킨다 (이 문서는 인덱스다).

## 로컬 실행

- UI 미리보기: `cd apps/web && pnpm dev` → http://localhost:3000
- 코어 테스트: `pnpm --filter @common-market/core test`
