# 디자인 시스템 — common_market

상태: 초안
작성일: 2026-07-07 (2026-07-08 개정: 상품 목록·상세 정의서 반영 — 품절 임박 라벨, 10장 탐색·필터 요소 추가 / 2026-07-08 v0.3.1 보완: Danger hover 토큰·스피너 회전 규격·스테퍼 ±버튼 최소 타깃 예외 규칙 4.5.1 추가)
작성: designer
근거: `docs/planning/item-research/item-candidates.md` 7장 (브랜드 방향: 반려동물 용품, "신뢰 + 따뜻함"),
화면 정의서 5종(`docs/planning/specs/signup-login.md`, `cart.md`, `order-payment.md`, `product-list.md`, `product-detail.md`), `specs/product-attributes.md`
토큰: `docs/design/tokens.json` v0.3.1 — 이 문서의 모든 값은 토큰을 참조한다.

## 1. 브랜드 톤 해석

"보호자가 안심하고 사줄 수 있는 신뢰 + 반려 생활의 따뜻함"을 다음 축으로 번역한다.

| 축 | 신뢰 | 따뜻함 |
|---|---|---|
| 색 | 딥 그린티얼(secondary) — 포커스·안내·무료배송 등 "안심" 맥락 | 테라코타(primary) — 구매 행동·강조, 웜 그레이 중립 스케일 |
| 형태 | 일관된 간격·정렬, 충분한 여백 | 넉넉한 라운드(`radius.md` 이상), 각진 모서리 회피 |
| 타이포 | Pretendard 단일 체계, 명확한 위계 | 본문 행간 1.5~1.7로 여유 있게 |
| 언어 | 정확한 상태 안내(에러·재고·가격) | 부드러운 어미("~해 주세요"), 빈 상태에 안내+다음 행동 제시 |

- 채도 높은 원색·검정 100% 사용 금지. 텍스트 최고 명도는 `neutral.900`.
- 일러스트/사진 무드: 자연광, 웜톤. `[아이템 확정 후→확정됨]` 로고·마스코트·사진 가이드는 별도 브랜드 작업으로 후속 진행.

## 2. 토큰 사용 원칙

1. **시맨틱 우선**: 퍼블리셔는 `color.semantic.*`(text/bg/border/action/feedback/badge)을 바인딩한다. 원시 스케일(`color.brand.*`, `color.neutral.*`)은 시맨틱에 없는 경우에만 사용하고, 사용 시 이 문서에 사례를 추가 요청한다.
2. **브랜드 교체 슬롯**: 포인트 컬러 변경은 `color.brand.primary/secondary` 스케일 값 교체만으로 완결된다. 시맨틱 토큰 이름을 코드에 하드코딩하되 원시 hex를 하드코딩하지 않는다.
3. **임의 값 금지**: 간격은 `spacing.*` 4px 배수, 크기·라운드·그림자·모션도 토큰만 사용.
4. **접근성**:
   - 텍스트 대비 WCAG AA 이상. 검증된 조합만 사용(부록 A). 새 조합이 필요하면 디자이너에게 검증 요청.
   - 비활성 상태 텍스트(`text.disabled`)는 WCAG 대비 예외 대상이나, 비활성 사유를 색에만 의존하지 않는다(버튼 라벨 유지, 커서 변경 등).
   - 상태 전달은 색 + 텍스트/아이콘 병행 (색약 대응). 예: 에러는 빨간 테두리 + 메시지, 품절은 흐림 + "품절" 라벨.
   - 포커스 표시는 `shadow.focusRing` + `border.focus` — 키보드 포커스를 절대 제거하지 않는다.
   - 터치 타깃: **단독·주요 컨트롤은 최소 44×44px**(`size.control.md`) — 이것이 본 시스템의 기본 원칙이다. **예외 — 밀집(inline·그룹) 컨트롤**: 한 행에 여러 조작 요소가 밀집하는 경우(수량 스테퍼의 −/+ 등)에 한해 WCAG 2.5.8(Target Size Minimum, AA)의 하한인 **24×24px 이상**을 지키는 선에서 44px 미만을 허용한다. 이때 (a) 인접 타깃 사이 간격을 확보하고 (b) 같은 조작을 더 큰 대안 경로로도 제공한다. 구체 규격과 근거는 4.5장. (44px는 WCAG 2.5.5 AAA 수준의 자체 상향 기준이며, 밀집 컨트롤에까지 강제하지 않는다.)

## 3. 버튼

### 3.1 위계

| 위계 | 배경 | 텍스트 | 테두리 | 용도 |
|---|---|---|---|---|
| Primary | `action.primary` | `action.primaryText` | 없음 | 화면당 1개 원칙 — 결제하기, 주문하기, 가입하기, 로그인 |
| Secondary | `bg.surface` | `action.primary` | 1px `action.primary` | 보조 행동 — 쇼핑 계속하기, 재시도 |
| Tertiary | 투명 | `text.secondary` | 없음(hover 시 `bg.surfaceAlt`) | 낮은 행동 — 취소, 전체 선택, 선택 삭제 |
| Danger | `action.danger` | `action.dangerText` | 없음 | 파괴적 확정 — 삭제 확인 모달의 확정 버튼 |
| TextLink | 투명 | `text.link` (밑줄) | 없음 | 문장 내 이동 — 비밀번호 재설정, 약관 보기 |

### 3.2 상태 (모든 위계 공통)

| 상태 | 규칙 |
|---|---|
| default | 위계별 기본값. `radius.md`, 높이 `size.control.md`(주요 CTA는 `lg`), 좌우 패딩 `spacing.5` |
| hover | Primary: `action.primaryHover`. Secondary/Tertiary: 배경 `bg.brandSubtle`/`bg.surfaceAlt`. Danger: `action.dangerHover`(error.700, 흰 텍스트 대비 9.11:1 — 부록 A). 전환 `motion.duration.fast` |
| active | Primary: `action.primaryActive` |
| focus-visible | `shadow.focusRing` 추가 |
| disabled | 배경 `action.disabledBg`, 텍스트 `action.disabledText`, 그림자·hover 제거, `cursor: not-allowed`. 예: 가입 필수값 미충족, 장바구니 선택 0개 |
| loading | 텍스트를 스피너(18px, 텍스트색)로 교체 **+ disabled 동작**(중복 제출 방지 — signup-login.md 4장). 버튼 너비 유지(레이아웃 점프 금지) |

## 4. 폼 입력 (공통 패턴 — 회원가입·장바구니·주문서 재사용)

> signup-login.md 8장 요청 반영: 에러/포커스/비활성 상태와 인라인 검증 메시지를 공통화한다.

### 4.1 구조 (위→아래)

```
[라벨 label 스타일, text.secondary, 필수 표시 * = text.error]
[입력 필드]
[헬프 텍스트 caption, text.caption]  또는  [에러 메시지 caption, text.error, 아이콘 ⚠ 병행]
```

- 필드 간 수직 간격 `spacing.5`. 라벨-필드 `spacing.2`, 필드-메시지 `spacing.1`.
- 에러 메시지는 헬프 텍스트 자리를 **대체**한다(레이아웃 점프 최소화 — 메시지 영역 최소 높이 확보).

### 4.2 입력 필드 상태

| 상태 | 규칙 |
|---|---|
| default | 배경 `bg.surface`, 테두리 1px `border.default`, `radius.sm`, 높이 `size.control.md`, 좌우 패딩 `spacing.4`, 텍스트 `text.primary` / placeholder `text.caption` |
| hover | 테두리 `border.strong` |
| focus | 테두리 `border.focus` + `shadow.focusRing`. 에러 상태였다면 focus 동안에도 에러 메시지 유지 |
| error | 테두리 `border.error`(1.5px) + 하단 에러 메시지. 검증 시점: blur 시 1차, 제출 시 전체. 입력 재개로 통과하면 즉시 해제 |
| disabled | 배경 `bg.disabled`, 텍스트 `text.disabled`, 테두리 `border.disabled` |
| 비밀번호 토글 | 필드 우측 내부 아이콘 버튼(보기/숨기기), `text.secondary`, 터치 타깃 44px |

### 4.3 서버/네트워크 에러 배너 (폼 상단)

- 배경 `feedback.errorBg`, 텍스트 `feedback.errorText`, `radius.sm`, 패딩 `spacing.4`, 아이콘 병행.
- 문구 예: "일시적인 오류입니다. 잠시 후 다시 시도해 주세요" + 필요 시 재시도 버튼(Secondary/sm).
- 배너 표출 시 스크롤을 배너 위치로 이동, `role="alert"`.

### 4.4 체크박스·라디오

- 20px 박스, `radius.xs`(라디오는 `full`), 선택 시 배경 `action.secondary`(신뢰 그린) + 흰 체크.
- 약관 "전체 동의"는 항목 체크박스보다 시각 위계 상승: `bg.surfaceAlt` 박스로 감싸고 `label` 볼드.

### 4.5 수량 스테퍼 (cart.md 8장 요청)

```
┌────┬──────┬────┐
│ −  │  3   │ +  │   높이 36px(size.control.sm), radius.sm, 테두리 border.default
└────┴──────┴────┘
```

- −/+ 버튼: 32px 폭 × 36px 높이(`size.control.sm`), `text.secondary`, hover 시 `bg.surfaceAlt`. 최소(1)/최대(99 또는 재고)에서 해당 버튼 disabled.
- 가운데: 직접 입력 가능(숫자만), 폭 40px, 중앙 정렬. blur 시 범위 보정(재고 초과 → 재고 수량으로 보정 + 토스트).
- 변경 처리 중: 스테퍼 전체 disabled + 값 자리에 인라인 스피너(행 단위 로딩 — cart.md 4장). 스피너 회전은 `motion.spinner`(8.3장).

#### 4.5.1 ±버튼 32×36px vs 44px 원칙 — 결정과 근거 (퍼블리셔 U-2 상충 확인 요청 답)

**결정: 스테퍼 −/+ 버튼은 32×36px을 유지한다.** 2장의 44px는 *단독·주요* 컨트롤 기준이고, 스테퍼는 한 행에 −/값/+가 붙는 **밀집 컨트롤**이므로 2장에 명시한 예외를 적용한다. 근거:

1. **접근성 하한 충족**: 32×36px은 WCAG 2.5.8(Target Size Minimum, AA)의 24×24px 하한을 넘는다. 44px는 2.5.5(AAA)에 해당하는 자체 상향 기준으로, 밀집 컨트롤에까지 강제하면 스테퍼가 장바구니 행에서 과대해지고(높이 44px) 값 입력칸·삭제 버튼과의 균형이 깨진다.
2. **대체 경로 확보(예외 조건 b)**: 수량은 −/+ 외에 **가운데 입력칸 직접 타이핑**(폭 40px)으로도 조정 가능하므로, 정밀 조작이 어려운 사용자에게 더 큰 대안 타깃이 항상 존재한다.
3. **간격 확보(예외 조건 a)**: 스테퍼는 인접한 다른 조작 요소(행 체크박스·삭제 버튼)와 `spacing.3` 이상 떨어뜨려, 밀집 타깃의 오조작 위험을 완화한다. 스테퍼 컨테이너 자체 높이(36px)와 −/+/값의 명확한 3분할 경계로 오탭을 줄인다.

**퍼블리셔 반영**: 32×36px 규격을 확정으로 사용한다(임시 아님). README 접근성 메모의 "예외" 서술을 이 결정(4.5.1)에 링크하면 된다 — 별도 토큰 변경은 없다.

## 5. 상품 카드

> product-attributes.md 6장 요청 반영: 대상 동물 뱃지 + 속성 표기 우선순위.

```
┌──────────────────┐
│   썸네일 1:1      │  radius.md, bg.surfaceAlt(로딩 전)
│  [품절 오버레이]   │
├──────────────────┤
│ [강아지] [고양이]  │  ← 대상 동물 뱃지 (6장), 썸네일 아래 첫 줄
│ 상품명 (2줄 말줄임)│  bodySm, text.body
│ 12,900원          │  price, text.primary
│ ~~15,000원~~ 14%  │  정가 취소선 caption text.caption + 할인율 label text.error
└──────────────────┘
```

- 표기 우선순위: ① 대상 동물 뱃지 ② 상품명 ③ 판매가 ④ 정가·할인율(정가 존재 시). 대상 체급·사이즈는 카드에 표기하지 않고 상세에서 노출(카드 과밀 방지 — 옵션 축이므로 상세에서 선택).
- 카드 배경 `bg.surface`, 테두리 없음, hover 시 `shadow.md` + 썸네일 미세 확대(`motion.duration.normal`).
- **품절**: 썸네일 위 `bg.overlay` 40% + 중앙 "품절" 라벨(뱃지 soldout 스타일), 카드 전체 채도 유지(텍스트는 `text.secondary`로 낮춤). 클릭은 가능(상세에서 재입고 안내 여지).
- **판매 중지**: 목록 비노출이 원칙(기획 정의). 장바구니 잔존 항목에서만 라벨 노출(6장).
- **가격 범위 표기**: variant별 가격이 다르면 대표 variant(최저가) 기준 "12,900원~" 물결 표기(`product-list.md` 5장 2항). "~"는 가격과 동일 스타일로 붙여 쓴다.

## 6. 배지 / 태그 / 상태 라벨

공통 형태: `caption` + `fontWeight.medium`, 패딩 `spacing.1 spacing.2`, `radius.xs`. 아이콘은 12px, 텍스트 병행 필수(색 단독 전달 금지).

| 라벨 | 배경/텍스트 토큰 | 아이콘 | 사용처 |
|---|---|---|---|
| 강아지 | `badge.dogBg` / `badge.dogText` | 🐶(발자국 아이콘 대체 가능) | 상품 카드·상세 — 대상 동물 |
| 고양이 | `badge.catBg` / `badge.catText` | 🐱 | 〃 |
| 공용 | `badge.allBg` / `badge.allText` | 없음 | 〃 |
| 품절 | `badge.soldoutBg` / `badge.soldoutText` | 없음 | 카드 오버레이, 장바구니 행 |
| 판매 중지 | `badge.stoppedBg` / `badge.stoppedText` | 없음 | 장바구니 행 (품절과 동일 처리, 라벨 텍스트만 상이 — cart.md 5장) |
| 가격 변동 | `badge.priceChangedBg` / `badge.priceChangedText` | ⚠ | 장바구니 행 — "가격이 변경되었습니다 (12,000원 → 13,500원)" 형식, 이전가 취소선 |
| 무료배송 | `badge.freeShippingBg` / `badge.freeShippingText` | 없음 | 금액 요약, (P1) 상품 카드 |
| 반품 제한 | `badge.returnRestrictedBg` / `badge.returnRestrictedText` | ⚠ | 상품 상세·주문서 — 위생·미용용품 개봉 시 반품 제한 고지 |
| 품절 임박 | `badge.lowStockBg` / `badge.lowStockText` | 없음 | 상품 상세 — 선택 variant 재고 10개 미만 시 (`product-detail.md` 5장 3항). 정확한 수량 미표기 |

라벨 규칙(장바구니 상태 라벨 — cart.md 8장 요청에 대한 답):
- **품절/판매 중지 = 중립 회색**(에러가 아님 — 사용자 잘못이 아니고 행동 유도는 "삭제"뿐), 행 전체 흐림은 opacity가 아닌 텍스트 토큰 강등(`text.disabled`)으로 처리해 라벨 대비는 유지.
- **가격 변동 = warning 주황**(주의 환기, 결제는 가능), **재고 부족·검증 실패 = error 빨강**(진행 차단).

## 7. 금액·가격 표기

- 통화: "12,900원" 형식(₩ 기호 미사용), 천 단위 콤마. 숫자는 `fontFamily.number`(탭ular 숫자 권장 — 퍼블리셔 font-feature `tnum` 적용 요청).
- 총 결제 금액: `priceLg` + `text.primary`. 할인·차감액은 `text.error` 아님 — `text.secondary`(빨강은 에러 전용).
- 무료배송 안내: "12,000원 더 담으면 무료배송" — `bodySm` + `text.success` 또는 무료배송 뱃지, 진행바(선택, P1) 색 `action.secondary`.

## 8. 피드백 컴포넌트

### 8.1 토스트
- 하단 중앙(모바일)/우하단(데스크톱), 배경 `neutral.800`, 텍스트 `text.inverse`, `radius.md`, `shadow.lg`, 자동 소멸 3초(undo 포함 시 5초 — cart.md 7장).
- 행동 링크(예: "장바구니 보기", "실행 취소")는 `brand.primary.300`(어두운 배경 위 AA 확보 — 부록 A).

### 8.2 모달 / 확인 다이얼로그
- 배경 `bg.overlay`, 패널 `bg.surface`, `radius.lg`, 패딩 `spacing.6`, 최대 폭 420px, `shadow.lg`.
- 버튼 순서: [Tertiary 취소] [Primary/Danger 확정] 우측 정렬. 파괴적 행동(선택 삭제 등)은 Danger.
- 검증 실패 모달(주문서 진입 시 품절 발견 — order-payment.md 4장): 문제 항목 목록 + "장바구니로 돌아가기" Primary 단일 버튼.

### 8.3 스켈레톤 / 로딩
- 스켈레톤: `bg.skeleton` 블록 + 1.2s 펄스. 목록형(장바구니·주문서)은 실제 레이아웃과 동일 골격 3행.
- 페이지 로딩 스피너 사용 금지 — 스켈레톤 우선. 부분 로딩(스테퍼 등)만 인라인 스피너.
- **스피너 회전**: `motion.spinner` — 700ms `linear` 무한 반복(`iterationCount: infinite`). `prefers-reduced-motion` 시 정지가 아니라 `reducedDuration`(1400ms)로 감속해 "진행 중"임은 계속 전달한다. 버튼 loading(3.2장)·스테퍼 값 자리(4.5장)·결제 오버레이(8.4장)의 스피너가 공통으로 이 토큰을 쓴다.

### 8.4 결제 진행 오버레이 (order-payment.md 8장 요청)
- `zIndex.paymentOverlay`, 배경 `bg.overlay`(불투명 55%), 전체 화면 차단 — 클릭·ESC·뒤로가기 모두 무시(중복 결제 방지).
- 중앙 카드: `bg.surface`, `radius.lg`, 패딩 `spacing.8`: 스피너(32px, `action.secondary` — 신뢰 그린) + "결제 진행 중입니다" `h3` + "창을 닫지 말고 잠시만 기다려 주세요" `bodySm text.secondary`.
- "결제 확인 중"(결과 유실 복구) 상태도 동일 오버레이에 문구만 교체: "결제 결과를 확인하고 있습니다".

### 8.5 주문 완료 화면 방향 (order-payment.md 8장 요청)
- 톤: 성공 축하 + 안심. 상단 중앙 성공 아이콘(원형 `feedback.successBg` 배경 + 체크 `text.success`, 64px) → "주문이 완료되었습니다" `h1` → 주문번호 `body` + 복사 버튼.
- 이어서 요약 카드 3단(주문 상품 / 배송지 / 결제 내역)을 `bg.surface` + `radius.md` 카드로 분리, 하단 [주문 상세 보기 Secondary] [쇼핑 계속하기 Primary].
- `[아이템 확정 후→확정됨]` 성공 아이콘 자리에 브랜드 마스코트 일러스트 교체 여지(후속 브랜드 작업).

## 9. 레이아웃 공통

- 컨테이너 최대 폭 `size.container.maxWidth`(1200px), 좌우 패딩 `spacing.4`(모바일)/`spacing.6`(데스크톱).
- 인증 폼 화면은 `size.container.formMaxWidth`(420px) 중앙 단일 컬럼.
- 브레이크포인트: 모바일 우선, 768px(태블릿)·1024px(데스크톱) 2단.
- 페이지 배경 `bg.page`(웜 화이트), 콘텐츠 카드 `bg.surface`(순백) — 이 미세 대비가 "따뜻한 바탕 + 깨끗한 콘텐츠" 구도의 기본.

## 10. 탐색·필터 요소 (상품 목록 — product-list.md 반영)

### 10.1 카테고리 내비게이션
- **대분류(GNB)**: 헤더 하단 가로 목록, `label` 스타일 `text.secondary`, 현재 대분류는 `text.primary` semibold + 하단 2px `action.primary` 인디케이터.
- **소분류 탭**: 목록 상단 가로 스크롤 탭. 형태는 필터 칩(10.2)과 동일하되 단일 선택. "전체" 탭이 항상 첫 번째.

### 10.2 필터 칩
- 형태: 높이 `size.control.sm`(36px), `radius.full`, 좌우 패딩 `spacing.4`, `buttonSm` 스타일.
- 미선택: `bg.surface` + 1px `border.default` + `text.secondary`. hover: `border.strong`.
- 선택: `bg.secondarySubtle` + 1px `border.focus` + `secondary.700` 텍스트(뱃지 cat 조합과 동일 — 대비 검증 완료) + 좌측 체크 아이콘 12px.
- **적용된 필터 칩**(제거 가능): 선택 스타일 + 우측 [×] 아이콘(터치 타깃 확보를 위해 칩 전체가 제거 버튼). 전체 해제는 Tertiary 텍스트 버튼 "필터 초기화".
- 색만으로 선택 상태를 전달하지 않는다 — 체크 아이콘 병행(접근성 원칙 2.4).

### 10.3 정렬 드롭다운
- 트리거: Tertiary 스타일 + 현재 정렬명 + ▾ 아이콘 (예: "신상품순 ▾"), 목록 우측 상단.
- 패널: `bg.surface`, `radius.md`, `shadow.md`, `zIndex.dropdown`, 항목 높이 44px, 선택 항목은 `bg.secondarySubtle` + 체크 아이콘.
- 배송 요청사항 등 폼 내 셀렉트도 동일 패널 규칙(트리거만 4.2장 입력 필드 형태).

### 10.4 더보기 버튼 (페이지네이션)
- 목록 하단 중앙, Secondary md, 폭 240px: "상품 더보기 (24/57)" — 로드 수/전체 수 병기.
- loading 상태는 3.2장 공통 규칙(스피너 + disabled, 기존 목록 유지). 전부 로드되면 버튼 제거.

## 부록 A. 대비 검증 결과 (WCAG AA, 2026-07-07 계산)

| 조합 | 대비 | 판정 |
|---|---|---|
| 흰 텍스트 / `action.primary`(#B14E1C) | 5.28:1 | AA |
| 흰 텍스트 / `action.primaryHover`(#8F3F18) | 7.26:1 | AA |
| `primary.700` / `primary.50` (뱃지) | 6.64:1 | AA |
| `text.link`(#B14E1C) / 흰 배경 | 5.28:1 | AA |
| 흰 텍스트 / `action.secondary`(#1F6E5C) | 6.10:1 | AA |
| `secondary.700` / `secondary.50` (뱃지) | 7.30:1 | AA |
| `text.primary` / 흰 배경 | 17.49:1 | AAA |
| `text.body` / 흰 배경 | 10.28:1 | AAA |
| `text.secondary` / 흰 배경 | 7.64:1 | AAA |
| `text.caption` / 흰 배경 | 4.69:1 | AA |
| `text.body` / `bg.page` | 9.84:1 | AAA |
| `text.error` / 흰 배경 | 6.54:1 | AA |
| `feedback.errorText` / `feedback.errorBg` | 8.07:1 | AA |
| `feedback.warningText` / `feedback.warningBg` | 6.62:1 | AA |
| `feedback.successText` / `feedback.successBg` | 8.31:1 | AA |
| `feedback.infoText` / `feedback.infoBg` | 7.18:1 | AA |
| 흰 텍스트 / `action.danger`(#B3261E) | 6.54:1 | AA |
| 흰 텍스트 / `action.dangerHover`(#8C1D18) | 9.11:1 | AAA |
| `text.disabled` / 흰 배경 | 2.53:1 | 예외(비활성) |

## 요청사항

- **퍼블리셔 (U-2 보완요청 4건 처리 완료 — tokens v0.3.1)**:
  - **tokens.css 재생성 필요**(`pnpm --filter @common-market/ui tokens`). v0.3.1 추가분: `action.dangerHover`, `shadow.lgUp`, `motion.spinner`(duration/reducedDuration/timing/iterationCount).
  - Danger 버튼 hover의 임시 원시 스케일(`status.error.700` 직접 사용)을 시맨틱 `action.dangerHover`로 교체.
  - 스피너 임시 1s 값을 `motion.spinner`(700ms linear infinite, reduced-motion 1400ms)로 교체 — 버튼 loading·스테퍼·결제 오버레이 공통.
  - StickyActionBar에 컴포넌트 직접 기술한 상방향 그림자를 `shadow.lgUp` 토큰으로 교체.
  - 스테퍼 ±버튼 32×36px은 **확정 규격**(임시 아님) — 근거는 4.5.1. README 접근성 메모의 "예외" 서술을 4.5.1에 연결.
  - `tokens.json`의 시맨틱 토큰을 CSS 변수(또는 Tailwind 테마)로 매핑해 `packages/ui`에 반영 요청. 원시 hex 하드코딩 금지, 시맨틱 이름 유지.
  - Pretendard Variable 웹폰트 셀프호스팅 + 숫자 `font-variant-numeric: tabular-nums` 적용 요청 (가격 표기).
  - 폼 필드·버튼·뱃지·스테퍼·토스트·모달·스켈레톤을 본 문서 3~8장 규칙대로 `packages/ui` 공용 컴포넌트로 우선 제작 요청 (화면 3종이 공통 사용).
  - 포커스 링(`shadow.focusRing`)을 전역 `:focus-visible` 규칙으로 적용 요청.
  - 10장 탐색·필터 요소(필터 칩·정렬 드롭다운·소분류 탭·더보기)도 공용 컴포넌트 대상 — 상세 요청은 `screens/product-list.md`·`product-detail.md` 요청사항 참조.
- ~~기획: 상품 목록/상세 화면 정의서 작성 요청~~ → 회신 반영 완료(2026-07-08): `specs/product-list.md`·`product-detail.md` 작성됨, 시안은 `screens/`에 반영.
- ~~기획(확인): 대상 동물 뱃지 값 확장 여부~~ → 회신 반영 완료(2026-07-08): 강아지/고양이/공용 3종 확정 (확장은 `product-attributes.md` 3.2 속성 정의로 관리).
