# packages/ui — 공용 UI 컴포넌트 (소유: publisher)

상태: 초안 (2026-07-08, `docs/design/tokens.json` v0.3.0 기준)

`docs/design/tokens.json` 토큰 기반의 프레젠테이션 컴포넌트.
로직 없음 — 데이터는 props, 이벤트는 핸들러 props로만. developer는 내부를 수정하지 않고 연결만 한다.
수정이 필요하면 퍼블리셔에게 요청 (`docs/CONVENTIONS.md` 4항).

근거 문서: `docs/design/design-system.md`(3~9장), `docs/design/screens/`(signup-login, cart, order-payment)

## 구조

```
packages/ui/
  scripts/generate-tokens.mjs   tokens.json → CSS 변수 변환 스크립트
  src/
    index.ts                    컴포넌트 배럴 (@common-market/ui)
    styles.css                  스타일 진입점 (@common-market/ui/styles.css)
    styles/
      tokens.css                ★ 자동 생성 — 직접 수정 금지 (단일 출처: docs/design/tokens.json)
      base.css                  @font-face, 전역 :focus-visible, 숫자 tabular-nums, 스피너
      button.css / form.css / badge.css / stepper.css / feedback.css / patterns.css
    components/                 컴포넌트 (tsx)
    utils/format.ts             formatPrice
```

## 소비 방법 (개발 연결 규약)

1. 앱 의존성에 `"@common-market/ui": "workspace:*"` 추가.
2. Next.js는 TS 소스를 직접 소비하므로 `next.config` 에 `transpilePackages: ["@common-market/ui"]` 필요 (개발 소관).
3. 앱 루트 레이아웃에서 스타일 1회 로드: `import "@common-market/ui/styles.css";`
4. 컴포넌트 import: `import { Button, CartItemRow } from "@common-market/ui";`

### 토큰 매핑 방식

- 단일 출처는 `docs/design/tokens.json`. `pnpm --filter @common-market/ui tokens` 실행 시
  `src/styles/tokens.css` 가 재생성된다 (`--cm-*` CSS 변수 + `.cm-text-*` 타이포 프리셋 클래스).
- 시맨틱 토큰(`color.semantic.*`)이 1차 바인딩 대상. 원시 hex는 컴포넌트/스타일 코드에 존재하지 않는다.
- 디자이너가 tokens.json을 갱신하면 퍼블리셔가 재생성 커밋한다. **tokens.css 직접 수정 금지.**
- 앱에서 스타일이 필요하면 `--cm-*` 변수와 `.cm-text-*` 프리셋을 사용하고 임의 값을 만들지 않는다.

## 컴포넌트와 연결 지점

모든 컴포넌트는 상태를 스스로 만들지 않는다(예외: PasswordInput의 보기/숨기기 — 순수 뷰 상태).
아래 "연결"은 개발이 데이터/핸들러를 꽂는 지점이다. 전체 export는 `src/index.ts` 참조.

### Button (`variant`, `size`, `fullWidth`, `loading`, `iconOnly` + 표준 button props)
- 위계: `primary`(화면당 1개) / `secondary` / `tertiary` / `danger`. 크기: `sm|md|lg`(주요 CTA는 lg).
- 연결: `onClick`, `disabled`, `loading`(제출 중 — 스피너 교체 + disabled, 너비 유지로 레이아웃 점프 방지).
- 재발송 쿨다운 버튼(signup-login 시안 3장): 타이머는 개발이 소유하고
  `<Button variant="secondary" disabled={cooldown > 0}>재발송 ({cooldown}초)</Button>` 처럼 라벨에 초를 넣어 전달.
- `iconOnly`: 44px 정사각 터치 타깃 — `aria-label` 필수.
- **TextLink**: `href` 있으면 `<a>`, 없으면 링크 모양 버튼. Next `<Link>` 사용 시 `className="cm-textlink"` 직접 부여 가능.

### FormField / Input / PasswordInput / FormBanner (design-system 4장)
- `FormField`: `label`, `required`, `help`, `error`, children으로 Input. Context로 `htmlFor`/`aria-describedby`/`aria-invalid` 자동 배선 — 개발은 배선 코드 불필요.
- 연결: `error`에 검증 메시지 문자열(존재하면 에러 스타일 + 헬프 텍스트 대체). 검증 시점(blur 1차/제출 전체/입력 재개 시 해제)은 개발이 `error` 값 제어로 구현.
- `Input`: 표준 input props 전부 위임(`value`, `onChange`, `onBlur`, `disabled`, `readOnly`…). `readOnly`는 disabled와 다른 스타일(주소 필드용, order-payment ②).
- `PasswordInput`: 보기/숨기기 토글 내장. 나머지는 Input과 동일.
- `FormBanner`: 폼 상단 서버/네트워크 배너, `role="alert"`. `tone`(`error|warning|info|success`), `action`에 재시도 버튼(Secondary sm). 배너로의 스크롤 이동은 개발이 ref로 처리.

### Checkbox (`checked`, `onCheckedChange`, `disabled`, children=라벨)
- 20px 박스, 선택 시 신뢰 그린. 라벨 없이 쓰면 `aria-label` 필수.
- 약관 "전체 동의" 위계 상승(4.4장)은 화면 마크업에서 `bg.surfaceAlt` 박스로 감싸 구현(화면 작업 시 퍼블리셔가 처리).

### Badge (`variant`, children으로 라벨 교체, `hideIcon`)
- variant: `dog | cat | all | soldout | stopped | priceChanged | freeShipping | returnRestricted | neutral`.
- 기본 한국어 라벨 내장. 색 단독 전달 금지 원칙에 따라 텍스트 항상 표시.
- 가격 변동 상세 문구("12,000원 → 13,500원")는 CartItemRow가 담당.
- (참고) v0.3에 `badge.lowStock`(재고 부족) 토큰이 추가됨 — 이를 쓰는 컴포넌트는 U-3에서 제작 예정.

### QuantityStepper (완전 controlled — design-system 4.5장)
- 연결: `value`, `min`(기본 1), `max`(재고 상한, 기본 99), `onDecrement`, `onIncrement`,
  `onInputChange(raw)`(직접 입력), `onInputBlur(raw)`(blur 시 범위 보정 트리거).
- 범위 보정·재고 초과 토스트·낙관적 갱신/롤백은 전부 개발 소관.
- `loading`: 행 단위 로딩 — 전체 disabled + 값 자리 스피너.

### Toast / ToastRegion (design-system 8.1장)
- `ToastRegion`을 앱 루트에 1개(aria-live 영역). 그 안에 `Toast` 렌더.
- 연결: 표출 큐·자동 소멸 타이머(3초, undo 포함 5초)는 개발이 마운트/언마운트로 제어.
- `Toast`: children=메시지, `actionLabel`+`onAction`(예: "장바구니 보기", "실행 취소").

### Modal (design-system 8.2장)
- `open`, `onClose`, `title`, children, `footer`, `dismissible`(기본 true), `initialFocusRef`.
- 접근성 내장: `role="dialog"` + `aria-modal`, 포커스 트랩, 열림 시 포커스 이동/닫힘 시 복원, ESC(dismissible일 때만), 배경 스크롤 잠금.
- footer 버튼 순서 규칙: `[Tertiary 취소][Primary/Danger 확정]` 우측 정렬. 이탈 방지 모달(order-payment 2장)은
  `initialFocusRef`를 "계속 작성" 버튼에 연결해 안전한 행동을 기본 포커스로.

### ProgressOverlay (결제 진행/확인 — design-system 8.4장)
- `open`, `title`, `description`. ESC·클릭·Tab 이탈 전부 차단, `aria-busy`.
- "결제 확인 중" 상태는 문구 교체로 표현.
- **히스토리 뒤로가기 차단은 라우터 의존이라 미포함** — 개발이 앱 레벨(beforeunload/popstate)에서 처리.

### Skeleton / SkeletonText (design-system 8.3장)
- `Skeleton`: `variant`(`rect|text|circle`), `width`, `height`. `SkeletonText`: `lines`.
- 페이지 스피너 금지 — 실제 레이아웃과 동일 골격을 화면 단위로 조립(화면 구현 시 퍼블리셔가 골격 제공).

### StatusPanel (안내 화면 패턴 — signup-login 시안 요청)
- `tone`(`neutral|info|success|warning|error`), `icon`(기본: success=체크, warning/error=경고), `title`,
  `headingLevel`(1~3), `description`, children(이메일·주문번호 등), `actions`(버튼).
- 용례: 빈 장바구니(neutral), 조회 실패(warning + 재시도 Secondary), 인증 메일 발송(info), 링크 만료(warning), 주문 완료 상단(success + headingLevel 1).

### StickyActionBar (모바일 하단 고정 바 — cart 시안 요청)
- `summary`(`{label, value}` — 총액), children=행동 버튼. safe-area 패딩·z-index 내장.
- 모바일 전용 노출 등 표시 조건은 소비 측 레이아웃에서 제어.

### SelectableCard (배송지/결제수단 선택 타일 — order-payment 시안 요청)
- `name`(라디오 그룹), `value`, `selected`, `onSelect(value)`, `title`, `badge`, `description`, `disabled`.
- 그룹 컨테이너에 `role="radiogroup"` + `aria-label` 부여는 소비 측 마크업에서.
- 선택 상태 = border.focus 1.5px + bg.secondarySubtle + 체크 아이콘 (시안 규칙 그대로).

### CartItemRow (장바구니 행 — cart 시안 요청: 상태 props 분기 단일 컴포넌트)
- `status`: `normal | soldout | stopped | priceChanged`. `loading`: 행 단위 로딩.
- 데이터: `thumbnailUrl`, `name`, `optionText`, `animal`(`dog|cat|all`), `unitPrice`,
  `previousUnitPrice`(priceChanged 시), `quantity`, `minQuantity`, `maxQuantity`(재고), `lineTotal`.
- 핸들러: `checked`+`onCheckedChange`, `onRemove`, `onDecrement`/`onIncrement`/`onQuantityInputChange`/`onQuantityInputBlur`.
- 금액 계산(행 합계·현재가 기준)은 core 소관 — 이 컴포넌트는 받은 값을 표기만 한다.
- soldout/stopped: 텍스트 토큰 강등 + 썸네일만 40% 흐림 + 체크박스 disabled + 스테퍼 비노출(삭제만 가능).

## 상품 목록·상세 컴포넌트 (U-3 — product-list/product-detail 시안)

근거: `docs/design/screens/product-list.md`·`product-detail.md`, `design-system.md` 5·6·10장.
core 조회 타입(`ProductListCard`/`ProductDetailView`/`ProductDetailVariant`)을 그대로 수용하도록 props를 설계했다.
스타일은 `src/styles/product.css`(공유 프리미티브 `cm-thumb-placeholder`·`cm-chip`·`cm-menu` 포함).

### ProductCard (`href`, `linkComponent`, `thumbnailUrl`, `name`, `animal`, `price`, `priceRange`, `originalPrice`, `discountRate`, `soldOut`)
- 라우팅: 기본 `<a href>`. Next.js는 `linkComponent={Link}` + `href` 주입(내부 상태·데이터 페칭 없음).
- 표기 우선순위(5장): 대상 동물 뱃지 → 상품명(2줄 말줄임) → 판매가 → 정가(취소선)·할인율.
- 연결: `price`/`originalPrice`/`discountRate`는 **표기 전용** — 할인율 계산은 core. `priceRange`면 "12,900원~"(대표 variant 최저가).
- `soldOut`: 썸네일 오버레이 + [품절] 라벨 + 본문 텍스트 강등, **클릭(상세 진입)은 유지**. 썸네일 로드 실패 시 발자국 플레이스홀더 자동.

### FilterChip (`variant`, `selected`, `onRemove`, `onClick`, children=라벨)
- `variant="select"`: 토글형 — `selected`로 `aria-pressed`, 선택 시 체크 아이콘 + `bg.secondarySubtle`(색 단독 금지).
- `variant="remove"`: 적용된 필터 제거형 — 칩 전체가 제거 버튼(우측 ×), `aria-label="필터 제거: {라벨}"`, 클릭은 `onRemove`.
- 필터 상태(적용/해제)·"필터 초기화"는 소비 측 소유. `cm-chip` CSS는 CategoryTabs와 공유.

### CategoryTabs (`items[{value,label,href?}]`, `activeValue`, `onSelect`, `linkComponent`, `ariaLabel`)
- 소분류 내비게이션(단일 선택). `href` 있으면 링크(`aria-current="page"`), 없으면 버튼(`aria-pressed`)로 렌더.
- "전체" 탭은 소비 측이 `items` 맨 앞에 배치. 가로 스크롤 목록. FilterChip과 시맨틱이 달라 별도 컴포넌트.

### SortDropdown (`options[{value,label}]`, `value`, `onChange`, `ariaLabel`)
- controlled: 정렬 값은 `value`/`onChange` 위임. 열림/닫힘·바깥 클릭 닫기는 순수 뷰 상태(내부). 미노출 항목은 `options`에서 제외.
- 접근성: 트리거 `aria-haspopup="listbox"`/`aria-expanded`, 패널 `role="listbox"`/`option`, ESC·ArrowDown 키. 패널은 우측 정렬(`cm-menu` 공유).

### LoadMoreButton (`loadedCount`, `totalCount`, `loading`, `onClick`, `label`)
- Secondary md, 폭 240px(10.4장). 무한 스크롤 금지. `loadedCount`+`totalCount` 둘 다 있으면 "(24/57)" 병기(P-6 결정으로 전체 수는 P1 — 선택적).
- 전부 로드되면 소비 측에서 버튼 자체를 제거. `loading` 중 스피너+disabled.

### ImageGallery (`images[{url,alt?}]`, `selectedIndex?`, `onSelect?`, `productName?`)
- 대표 이미지 1:1 + 썸네일 캐러셀(64px, 가로 스크롤, 선택 2px `action.primary`). 로드 실패 시 발자국 플레이스홀더(ProductCard와 공통).
- 선택 상태는 uncontrolled(내부) 기본, `selectedIndex`/`onSelect` 주면 controlled. 썸네일은 실제 버튼(←→↑↓ 키 이동).

### OptionSelect (`label`, `options[{value,label,soldOut?}]`, `value`, `onChange`, `placeholder`, `error`, `disabled`)
- variant 축 선택 드롭다운(트리거=입력필드 형태 4.2장). controlled: `value`/`onChange`. 열림/닫힘은 내부 뷰 상태.
- 품절 값: `option.soldOut` → `text.disabled` + [품절] 뱃지 + 선택 불가(`aria-disabled`, 목록에서 숨기지 않음). 2축 조합 갱신·딥링크 초기화는 개발 소관.
- `error`: 옵션 미선택 등 인라인 안내(`caption text.error`, `role="alert"`, `aria-invalid`/`aria-describedby` 자동 배선).

### OptionSummary (`optionText`, `quantity`, `minQuantity`, `maxQuantity`, `lineTotal`, `lowStock`, `loading`, 스테퍼 핸들러)
- 옵션 상품 전용 선택 요약 박스(`bg.surfaceAlt`): 선택 옵션명 / QuantityStepper(4.5장) / 행 합계(price).
- 스테퍼 연결(`onDecrement`/`onIncrement`/`onQuantityInputChange`/`onQuantityInputBlur`)은 QuantityStepper 규약과 동일 — 범위 보정·재고 토스트는 개발.
- `lowStock`(재고 10개 미만, core C-3 `lowStock` boolean): [품절 임박] 뱃지 — **정확 수량 미표기**. `lineTotal`은 core 계산값 표기만.
- 단일 variant 상품은 이 박스 없이 스테퍼만 노출(소비 측 조립).

### InfoTabs (`tabs[{id,label,content}]`, `activeId?`, `onTabChange?`, `defaultActiveId?`, `ariaLabel`)
- 탭 콘텐츠는 `content`(ReactNode) 슬롯 — 하드코딩 없이 소비 측 주입. 활성 탭 controlled(`activeId`) 또는 uncontrolled(`defaultActiveId`).
- 접근성: `role="tablist"/"tab"/"tabpanel"` 배선 + ←→/Home/End 키(WAI-ARIA 탭 패턴). 리뷰(P1) 등 미노출 탭은 `tabs`에서 제외(자리 예약 불요).

### SpecTable (`rows[{label,value}]`, `caption?`)
- 2열 속성 표(상품 정보·배송비 표 공용). 값은 ReactNode 허용 — KC 인증번호 병기·무료배송 뱃지 등 조합 표기.
- 행 순서는 소비 측이 `product-attributes.md` 4장 정의 순서대로 주입. `caption`은 스크린리더용.

### PolicyNotice (`tone`, children=문구, `action?`, `hideIcon?`)
- 정책 고지 배너. `tone`(`warning|info|error`). warning은 반품 제한 배너(⚠ + 문구 + TextLink "자세히" 새 탭), info는 배송비 소급 공제 표준 문구(반품 제4조 4항) 강조 박스.
- **문구·링크는 정책 데이터로 주입(하드코딩 금지)** — 정책 원문 인용만. 상시 안내라 `role="alert"` 아님.

### formatPrice(amount: number): string
- "12,900원" 형식(7장). 표기 전용 — 금액 계산은 core에서.

## 접근성 구현 메모

- 전역 `:focus-visible` → `shadow.focusRing` (base.css, `:where()`로 낮은 특이도 — 컴포넌트별 오버라이드 가능).
- 터치 타깃 44px: 버튼/입력 기본 높이 `size.control.md`, 아이콘 버튼·비밀번호 토글 44px 정사각.
  (예외: 스테퍼 ± 버튼은 design-system 4.5장 명시 규격 32×36px을 따름 — 아래 요청사항 참조.)
- 가격·수량 숫자: `tabular-nums` + `font-feature 'tnum'` (`.cm-num`, price 프리셋, 스테퍼 입력).
- 상태는 색 + 텍스트/아이콘 병행: 뱃지 라벨 텍스트 필수, 에러 메시지 ⚠ 아이콘 병행, 가격 변동 화살표에 스크린리더 대체 텍스트.
- `prefers-reduced-motion`: 스켈레톤 펄스 정지, 스피너 감속.

## Pretendard Variable (셀프호스팅)

`base.css`에 `@font-face` 선언 완료 — `url("/fonts/PretendardVariable.woff2")`.
**폰트 파일은 placeholder 상태**: 개발/인프라가 실제 `PretendardVariable.woff2`를 `apps/web/public/fonts/`에 추가하면 그대로 동작한다. 파일 추가 전에는 폴백 스택(로컬 Pretendard → 시스템 폰트)으로 표시된다.

## 요청사항

- **디자이너**:
  - `action.dangerHover` 시맨틱 토큰 부재 — Danger 버튼 hover에 임시로 원시 `status.error.700` 사용 중. 시맨틱 토큰 추가 요청 (design-system 2장 원칙에 따른 원시 스케일 사용 사례 등록).
  - StickyActionBar의 "shadow.lg 상단 방향"(cart 시안)은 토큰 문자열을 뒤집을 수 없어 반전값을 컴포넌트에 직접 기술 — `shadow.lgUp`(또는 방향 분리) 토큰 추가 요청.
  - 스피너 회전 주기가 모션 토큰에 없음 — 1s 사용 중, 스펙 확정 요청.
  - 스테퍼 ± 버튼 32×36px(4.5장)은 터치 타깃 44px 원칙(2장)과 상충 — 의도 확인 요청.
- **개발**:
  - `apps/web` next.config에 `transpilePackages: ["@common-market/ui"]` 추가.
  - Pretendard Variable woff2 파일을 `apps/web/public/fonts/`에 추가.
  - ProgressOverlay 표출 중 히스토리 뒤로가기 차단(popstate) 및 Modal 이탈 방지 트리거는 앱 라우터 레벨에서 구현.
  - 토스트 자동 소멸 타이머(3초/undo 5초), 재발송 쿨다운 타이머, 스테퍼 범위 보정 로직 연결.
