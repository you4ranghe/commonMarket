/**
 * @common-market/core — 쇼핑몰 코어 도메인 (Phase 1, 백로그 E8-1).
 *
 * 도메인 규칙은 이 패키지에만 두고 UI 레이어(apps/*)로 흘리지 않는다.
 * 정책 수치(배송비·공제액·기간)는 전부 설정 주입 — DEFAULT_* 는 2026-07-07 확정값.
 */

// 회원 (specs/signup-login.md)
export * from "./member/member";
export * from "./member/policy";

// 카탈로그 — 카테고리 / 유연 속성 / 상품·variant (specs/product-attributes.md)
export * from "./catalog/category";
export * from "./catalog/attribute";
export * from "./catalog/product";
// 조회 포트 + in-memory 구현 + 목 데이터 (specs/product-list.md·product-detail.md, Phase 2)
export * from "./catalog/repository";
export * from "./catalog/in-memory-repository";
export * from "./catalog/mock-data";
// 관리자 카탈로그 포트 — 등록/수정 포함 (백로그 E7-1, Phase 3 C-6)
export * from "./catalog/admin-repository";
export * from "./catalog/in-memory-admin-repository";

// 장바구니 (specs/cart.md)
export * from "./cart/cart";

// 주문 — 상태 머신 / 주문번호 / 스냅샷 / 생성 유스케이스 (specs/order-payment.md)
export * from "./order/state-machine";
export * from "./order/order-number";
export * from "./order/order";
export * from "./order/create-order";

// 결제 — PG 추상화 포트 + 목 게이트웨이 (specs/order-payment.md 5.6~5.7, policies/refund.md 제3조)
export * from "./payment/gateway";
export * from "./payment/mock-gateway";

// 배송 — 지역 판별 / 배송비 계산 (policies/shipping.md 제3조)
export * from "./shipping/region";
export * from "./shipping/fee";

// 환불 — 공제·소급 정산 계산 / 환불 상태 (policies/refund.md 제4조·제5조)
export * from "./refund/calculate";
export * from "./refund/refund";
