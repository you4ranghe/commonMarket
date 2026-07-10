# apps/admin — 관리자 페이지 (소유: developer)

상태: 초안 (2026-07-10, C-6 — 목 데이터 기반 1차 슬라이스)

상품/주문 관리용 어드민. Next.js(App Router) + `@common-market/core` 포트 + `@common-market/ui` 토큰/컴포넌트 재사용.
**DB 없음** — in-memory 목 데이터로 실동작하며, Phase 3 후반에 `lib/admin-catalog.ts`·`lib/orders.ts`만 Prisma 어댑터로 교체한다.

## 실행

```bash
pnpm --filter @common-market/admin dev    # http://localhost:3001 (web과 포트 분리)
pnpm --filter @common-market/admin build  # next build 검증
```

## 구조

```
apps/admin/
  app/
    layout.tsx              사이드바 GNB(대시보드/상품/주문) 셸. ui styles.css + admin.css 로드
    admin.css               어드민 전용 레이아웃·테이블·폼 스타일 — 값은 --cm-* 토큰 변수만 사용
    page.tsx                대시보드 (상품·주문 요약 카운트)
    _components/AdminNav.tsx  현재 경로 표시용 클라이언트 내비
    products/
      page.tsx              상품 목록 — 상품명 검색·카테고리·파생 상태 필터 (GET 폼 → URL 쿼리)
      new/page.tsx          신규 등록 (단일 variant 상품만 — 옵션 축 등록은 Phase 3 후반)
      [id]/page.tsx         상세/수정 (variant별 가격·정가·재고·활성 편집, 축은 읽기 전용)
      actions.ts            서버 액션 — core AdminCatalogRepository.create/updateProduct 호출
      _components/ProductForm.tsx  등록/수정 공용 폼 (클라이언트, core import는 타입 전용)
    orders/
      page.tsx              주문 목록 — 상태 필터
      [id]/page.tsx         주문 상세 — 항목/금액/배송지 + 상태 변경(허용 전이 버튼만 노출)
      actions.ts            서버 액션 — 상태 전이 (core state-machine이 재검증)
  lib/
    admin-catalog.ts        AdminCatalogRepository 싱글턴 (in-memory 목) ★ Phase 3: Prisma 교체 지점
    orders.ts               주문 목 스토어 (admin 로컬 — core Order 타입·transition 사용) ★ 〃
    format.ts               enum 한국어 라벨·날짜 표기 (프레젠테이션 전용)
```

## 설계 원칙

- **포트 의존**: 페이지·액션은 core의 `AdminCatalogRepository` 포트 타입에만 의존한다.
  등록/수정 검증(`validateAdminProductInput`)·상태 전이(`transition`)는 전부 core 소관 — 어드민에 도메인 규칙 없음.
- **목 데이터 공유**: 카탈로그는 `MOCK_CATALOG`를 고객용 조회와 공유하는 in-memory 구현
  (`createMockAdminCatalogRepository`). 등록/수정은 프로세스 메모리에만 반영되고 서버 재시작 시 초기화된다.
- **클라이언트 번들 주의**: 클라이언트 컴포넌트에서 core는 `import type`만 사용
  (배럴이 node:crypto를 끌고 옴 — apps/web C-4와 동일 규칙). 값 함수가 필요하면 서브패스(`/cart`·`/shipping`)를 쓴다.
- 모든 페이지는 `dynamic = "force-dynamic"` — in-memory 데이터가 런타임에 변하므로 정적 프리렌더 금지.
- 스타일 값은 `--cm-*` 토큰 변수만 사용(임의 값 금지). 어드민 셸·테이블은 admin.css, 폼 컨트롤·버튼·뱃지는 `@common-market/ui` 재사용.

## TODO (Phase 3 후반)

- [ ] Prisma 어댑터 교체: `lib/admin-catalog.ts`(AdminCatalogRepository 구현), `lib/orders.ts`(주문 포트 승격 후 구현)
- [ ] 옵션 축 편집기 — 축 추가/삭제·variant 조합 생성 (core `canEditOptionAxes` 규칙 연동)
- [ ] 관리자 인증·접근제어 (별도 트랙 — layout.tsx·actions에 TODO 주석)
- [ ] 이미지 업로드 (현재 URL 직접 입력)
- [ ] 운영 에이전트(CS봇·상품등록 도우미) 어드민 내장 (Phase 3 범위, CLAUDE.md)
