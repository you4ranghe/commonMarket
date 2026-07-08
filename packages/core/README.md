# packages/core — 코어 도메인 (소유: developer)

상태: 초안 (Phase 1 — 백로그 E8-1, E4-4)
작성일: 2026-07-07

회원 / 카탈로그(상품·카테고리·속성) / 장바구니 / 주문 / 결제 / 배송 / 환불 도메인의
타입·규칙·계산 로직. **순수 TypeScript 모듈 + Prisma 스키마 초안**으로 구성하며,
DB 연결·API 레이어는 Phase 2~3에서 apps 쪽에 얹는다.

## 구조

```
prisma/schema.prisma      DB 스키마 초안 (검증 완료, 마이그레이션은 Phase 2)
src/
  member/                 회원 — 상태, 비밀번호·이메일 정책, 로그인 잠금, 토큰 TTL
  catalog/                카테고리 트리 / 유연 속성 정의·검증 / 상품·variant 규칙
                          + 조회 포트(repository) · in-memory 구현 · 목 데이터(Phase 2)
  cart/                   수량 보정, 비회원 병합, 보존 기간
  order/                  주문 상태 머신, 주문번호, 스냅샷 타입, 금액 검증
  payment/                PG 추상화 포트 (토스페이먼츠/포트원 어댑터 전제 — 인터페이스만)
  shipping/               지역 판별(우편번호) + 배송비 계산 (설정 주입)
  refund/                 환불 계산 (공제·무료배송 소급 정산) + 환불 상태
```

- 테스트: `pnpm --filter @common-market/core test` (vitest)
- 타입체크: `pnpm --filter @common-market/core build`
- 스키마 검증: `DATABASE_URL=<임의값> pnpm --filter @common-market/core prisma:validate`

## 핵심 설계 결정

### 1. 상품 3층 속성 구조 (`specs/product-attributes.md`)

| 층 | 저장 방식 | 근거 |
|---|---|---|
| 공통 속성 | `Product` 정형 컬럼 | 모든 상품 필수 — 쿼리·제약이 필요한 값 |
| 카테고리별 속성 | `AttributeDefinition` 테이블(정의) + `Product.attributes` JSON(값) | 새 속성/카테고리 = **데이터 추가, 무배포** (사료·간식 확장 E9-4 대비) |
| 옵션 축(variant) | `ProductVariant` 행 + `options` JSON | 재고·가격이 variant 단위로 분리 |

- 속성 값을 EAV 행이 아닌 상품 JSON으로 둔 트레이드오프: 조회·상세 렌더링이 단순해지고
  정의 삭제 시 값 보존(명세 5장)이 자연스러움. 대신 속성 기반 필터는 PostgreSQL JSONB
  인덱스(GIN)로 처리해야 함 — 초기 필터가 "대상 동물" 하나뿐이라 충분하다고 판단.
- 판매 상태 자동 전환(전 variant 재고 0 → 품절)은 `deriveSaleStatus()`로 코드 강제.
- 옵션 축 최대 2개, 편집은 판매중지 상태에서만(`canEditOptionAxes`).

### 2. 주문 상태 머신 (`specs/order-payment.md` 5.4~5.8)

- `PENDING_PAYMENT → PAID → PREPARING → SHIPPING → DELIVERED → CONFIRMED`
  전이 테이블을 코드로 고정(`transition()`이 허용 외 전이에 예외). 취소는
  결제대기/결제완료에서만 — **배송준비 이후 취소는 상태 머신이 아니라 반품 절차**
  (`ReturnRequest`)로 처리하고 주문 상태를 되돌리지 않는다.
- 30분 미확정 만료(`shouldExpire`)·배송완료 7일 자동 구매확정(`shouldAutoConfirm`,
  반품 접수 중 보류)은 순수 함수로 두고 배치가 호출한다.
- 노출용 주문번호는 내부 id와 분리: `YYMMDD-` + 암호학적 난수 8자
  (0/O·1/I 등 혼동 문자 제외 — CS 구두 안내 대비).
- 스냅샷: 상품명·옵션·단가·배송비·반품제한 플래그를 `OrderItem`/`Order`에 복사 저장.
- 서버 금액 재계산 검증(`verifyOrderAmounts`) — 클라이언트 금액 신뢰 금지.

### 3. PG 추상화 포트 (`payment/gateway.ts`)

- `PaymentGateway` 인터페이스만 정의, 어댑터(토스페이먼츠/포트원)는 Phase 3.
- `confirm`(승인) / `cancel`(**부분 취소 지원** — 환불 제4조 3항 요구) /
  `lookup`(결제 결과 유실 복구) / `verifyWebhook`(서명 검증 + 공통 이벤트 변환).
- 멱등성: 주문당 결제 시도 키(`attemptKey`, unique) + 웹훅 중복은
  `PgWebhookLog`의 `(provider, pgPaymentKey, eventType)` unique로 차단.

### 4. 배송비·환불 — 정책 수치는 전부 설정 주입

- 코드에는 **구조만** 고정, 수치(기본 3,000 / 무료 30,000 / 제주 +3,000 / 도서산간
  +5,000 / 회수비 3,000)는 `ShippingConfig`/`RefundConfig`로 주입. `DEFAULT_*` 상수는
  2026-07-07 확정값이며 운영에서는 DB `PolicySetting`에서 로드 — 택배사 계약 조정 시
  무배포 교체.
- 지역 판별: 제주는 우편번호 범위(63000~63644), 기타 도서산간은 **주입된 목록**
  (택배사 계약 후 확정 — `PolicySetting`에 저장).
- 환불 계산(`calculateRefund`)의 소급 정산 해석: 정책 제4조 2항의 "무료배송 전체 반품
  6,000원 공제"를 별도 규칙으로 두지 않고, 3항의 소급 정산(잔여 < 30,000 → 기본
  배송비 공제)에 통합했다. 전체 반품이면 잔여 0원 < 기준이므로 자동으로
  회수비 3,000 + 소급 3,000 = 6,000원이 된다. 부분 반품을 반복해도 소급 공제는
  주문당 1회(`retroactiveFeeApplied` 플래그).
- 환불금은 0원 하한 — 공제 방식이므로 고객에게 별도 입금을 요구하지 않는다(제4조 2항).

### 5. 상품 조회 포트 + 목 데이터 (Phase 2 — C-5)

- `catalog/repository.ts`: 조회 포트 `ProductRepository`(list/getDetail/listCategories) +
  쿼리·결과 타입 + 순수 매핑 헬퍼(`toListCard`/`toDetailView`). 도메인 규칙(대표 variant
  최저가·`priceRange` 물결 표기·품절·`lowStock`)을 한 곳에 고정한다. **쓰기(등록·수정)는
  admin 별도 포트로 분리** — 여기는 읽기 전용.
- `lowStock`: 재고 10개 미만(0 초과) 플래그(`LOW_STOCK_THRESHOLD=10`). variant 단위 +
  상품 단위(대표 variant 기준) 모두 제공 — 디자이너 요청(C-3) 해소, product-detail.md 5장 3항.
- `in-memory-repository.ts`: 포트의 목 구현. 노출 규칙(판매중지 제외·상세 404), 커서
  페이지네이션(결정적 정렬·동점 id로 "더보기" 중복 방지), 카테고리 code 해석(대분류→하위 소분류).
  Phase 3에서 동일 인터페이스의 Prisma 어댑터로 교체(apps는 포트 타입에만 의존).
- `mock-data.ts`: 반려동물 용품 16개 SKU(5개 대분류 전체·강아지/고양이/공용·옵션 사이즈/색상/수량·
  품절/lowStock/priceRange/할인/반품제한 케이스 포함). Prisma 시드로 그대로 이관 가능한 구조.
- `ProductVariant.listPrice?`(정가) 추가: variant별 할인율 상이 지원(product-detail.md 6장).

### 6. 기타

- 비회원 장바구니는 서버 테이블 없이 클라이언트 로컬 저장, 로그인 시 `mergeCarts()`로
  병합(동일 variant 수량 합산, 99 초과 절사, 회원 항목 우선 보존).
- 탈퇴 회원(`WITHDRAWN`)의 행과 주문은 보존 — 전자상거래법 거래기록 5년.
  개인정보 파기(마스킹) 배치는 Phase 3 과제.
- 재고 차감 로직(결제 승인 시점 원자적 차감)은 DB 트랜잭션이 필요하므로
  Phase 2 애플리케이션 서비스에서 구현한다. 도메인 규칙(`isOrderable` 등)만 코어에 둠.

## 미결 사항 (개발 내부)

- [ ] 재고 차감 동시성 전략: `UPDATE ... WHERE stock >= n` 조건부 갱신 예정 (Phase 2)
- [ ] `ReturnRequest` 상태 머신 코드 강제 (반품 제5조 — E6-2, Phase 3에서 구현)
- [ ] Prisma 마이그레이션·시드(카테고리 트리, 초기 속성 정의) — 아이템 소싱과 병행 (Phase 2)

## 요청사항 (타 에이전트)

- **기획(planner)**:
  1. ~~**판매자 귀책 부분 환불의 배송비 처리**~~ **[해소 — 2026-07-08]**
     기획이 환불 제4조 4항을 신설(2차 개정)해 확정: 판매자 귀책 부분 반품 시
     회수비·소급 공제 미적용, 최초 배송비 미환급(전체 환불 시에만 환급).
     `calculateRefund`에 `faultParty`(CUSTOMER/SELLER) 입력을 추가해 반영,
     소급 공제 1회 플래그도 판매자 귀책 반품에는 소모하지 않도록 구현했다.
  2. **비회원 장바구니 저장 방식 제안(cart.md 8장 요청 회신)**: `localStorage` 권장.
     쿠키 대비 용량(100개 항목 여유)이 크고 매 요청 전송이 없으며, 30일 만료는
     `addedAt` 기반 클라이언트 정리로 구현. 서버가 비회원 장바구니를 알 필요가
     없다는 전제(현 명세와 일치)로 확정 요청.
  3. **우편번호 검색(order-payment.md 8장 요청 회신)**: 행정안전부 도로명주소
     API(juso.go.kr, 무료) 사용 제안. Phase 2 주문서 구현 전 승인 요청.
  4. **이메일 발송 인프라(signup-login.md 8장 요청 회신)**: 트랜잭션 메일 SaaS
     (예: AWS SES 또는 국내 NHN Cloud) 중 택1 필요 — Phase 2 전 결정 요청.
     코어에는 `AuthToken` 모델과 TTL 규칙만 두었다.
- **퍼블리셔(publisher)**: Phase 1 요청 없음. Phase 2 화면 연결 시 장바구니
  수량 스테퍼·상태 라벨 컴포넌트의 props에 `QuantityResult.reason`
  (재고 보정 사유)과 `SaleStatus`를 받을 수 있게 설계해 주면 연결이 수월하다.
- **CS**: 환불 통지의 공제 내역 문구는 `RefundDeduction.description`
  (예: "반품 회수 배송비 3,000원 공제")으로 시스템이 생성한다 — 매뉴얼 문구와
  톤 통일이 필요하면 요청 바람.
