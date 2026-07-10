/**
 * 주문서 (order-payment.md) — C-7.
 *
 * 진입 경로(2장 1항):
 *  - 장바구니 "주문하기" → 선택 항목(localStorage)으로 진입
 *  - 상품 상세 "바로 구매" → `?productId=&variantId=&quantity=` 단일 상품 직행(장바구니 미경유)
 *
 * 정책 문구(`lib/policy-content` — core 배럴 의존)는 서버에서 props로 내린다:
 * 클라이언트 번들에 core 배럴(node:crypto)을 넣지 않기 위함(apps/web/README "주의" 절).
 *
 * 목 PG 실패 시나리오 데모: `?mockPay=fail`(승인 거절 배너) / `?mockPay=cancel`(사용자 취소 —
 * 배너 생략). 실 PG 어댑터 교체 시 제거.
 *
 * TODO(회원 트랙): 로그인 필수(2장 1항)이나 인증이 별도 트랙이라 게스트로 우회 중.
 */

import type { MockPaymentOutcome } from "@common-market/core";

import {
  RETURN_DEDUCTION_NOTICE,
  RETURN_RESTRICTED_NOTICE,
  RETURN_SUMMARY,
  SHIPPING_FEE_ROWS,
} from "@/lib/policy-content";
import { CheckoutView } from "./_components/CheckoutView";

interface CheckoutSearchParams {
  productId?: string;
  variantId?: string;
  quantity?: string;
  mockPay?: string;
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<CheckoutSearchParams>;
}) {
  const params = await searchParams;

  const buyNow =
    params.productId && params.variantId
      ? {
          productId: params.productId,
          variantId: params.variantId,
          quantity: Math.max(1, parseInt(params.quantity ?? "1", 10) || 1),
        }
      : undefined;

  const mockOutcome: MockPaymentOutcome | undefined =
    params.mockPay === "fail" ? "FAIL" : params.mockPay === "cancel" ? "USER_CANCEL" : undefined;

  return (
    <main style={{ maxWidth: 1024, margin: "0 auto", padding: "24px 20px 120px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>주문·결제</h1>
      <CheckoutView
        buyNow={buyNow}
        mockOutcome={mockOutcome}
        policyContent={{
          returnDeductionNotice: RETURN_DEDUCTION_NOTICE,
          returnRestrictedNotice: RETURN_RESTRICTED_NOTICE,
          returnSummary: RETURN_SUMMARY,
          shippingFeeRows: SHIPPING_FEE_ROWS,
        }}
      />
    </main>
  );
}
