/**
 * 주문 완료 (order-payment.md 3장, screens/order-payment.md 3장) — C-7.
 *
 * in-memory 주문 저장소(lib/order-store)에서 orderNo로 읽는다 — 결제완료(PAID) 주문만 표시.
 * 배송 안내 문구는 2026-07-08 확정 문구 그대로(임의 수정 금지 — 정의서 3장).
 * 좁은 중앙 컬럼(560px)·세로 스택 요약 카드 3단(시안 3장). 과한 축하 연출 없음 — 신뢰 우선.
 *
 * TODO(마이페이지 트랙): "주문 상세 보기" 버튼은 주문 조회 화면(마이페이지) 명세가 없어
 * 미노출 — 기획에 명세 요청 상태(apps/web/README.md).
 */

import { notFound } from "next/navigation";
import { formatPrice, SpecTable, StatusPanel } from "@common-market/ui";

import { getOrder } from "@/lib/order-store";
import { CompleteActions, CopyOrderNo } from "./_components/CompleteActions";

// in-memory 저장소를 요청 시점에 읽는다 — 정적 프리렌더 대상 아님.
export const dynamic = "force-dynamic";

/** 확정 배송 안내 문구 (배송 제2조 2항·제5조 1항 근거, 2026-07-08 기획 확정 — 임의 수정 금지) */
const SHIPPING_GUIDE =
  "결제 완료 후 1~2영업일 내 발송되며, 발송 시 송장번호를 안내드립니다.";

const METHOD_LABEL: Record<string, string> = {
  CARD: "카드",
  EASY_PAY: "간편결제",
  VIRTUAL_ACCOUNT: "가상계좌",
};

export default async function OrderCompletePage({
  params,
}: {
  params: Promise<{ orderNo: string }>;
}) {
  const { orderNo } = await params;
  const order = getOrder(orderNo);
  if (!order || order.status !== "PAID") notFound();

  const addr = order.shippingAddress;

  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "40px 20px 120px" }}>
      <StatusPanel tone="success" headingLevel={1} title="주문이 완료되었습니다">
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <CopyOrderNo orderNo={order.orderNo} />
          <p style={{ margin: 0, fontSize: 13, color: "var(--cm-color-text-secondary, #78716c)" }}>
            {SHIPPING_GUIDE}
          </p>
        </div>
      </StatusPanel>

      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 24 }}>
        <SummaryCard title="주문 상품">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {order.items.map((item) => (
              <div
                key={item.variantId}
                style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
              >
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{item.productName}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--cm-color-text-secondary, #78716c)" }}>
                    {item.optionLabel ? `${item.optionLabel} · ` : ""}수량 {item.quantity}개
                  </p>
                </div>
                <span className="cm-num" style={{ fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                  {formatPrice(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </SummaryCard>

        <SummaryCard title="배송지">
          <SpecTable
            caption="배송지 정보"
            rows={[
              { label: "받는 분", value: addr.recipient },
              { label: "연락처", value: addr.phone },
              { label: "주소", value: `(${addr.postalCode}) ${addr.address1} ${addr.address2}`.trim() },
              ...(addr.requestNote ? [{ label: "요청사항", value: addr.requestNote }] : []),
            ]}
          />
        </SummaryCard>

        <SummaryCard title="결제 내역">
          <SpecTable
            caption="결제 내역"
            rows={[
              ...(order.payment
                ? [{ label: "결제수단", value: METHOD_LABEL[order.payment.method] ?? order.payment.method }]
                : []),
              { label: "상품 합계", value: formatPrice(order.amounts.itemsSubtotal) },
              {
                label: "배송비",
                value:
                  order.amounts.shippingFee === 0
                    ? "무료"
                    : formatPrice(order.amounts.shippingFee),
              },
              {
                label: "총 결제 금액",
                value: (
                  <strong className="cm-num" style={{ fontSize: 16 }}>
                    {formatPrice(order.amounts.total)}
                  </strong>
                ),
              },
            ]}
          />
        </SummaryCard>
      </div>

      <CompleteActions />
    </main>
  );
}

function SummaryCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        padding: 20,
        borderRadius: 12,
        background: "var(--cm-color-bg-surface, #ffffff)",
        border: "1px solid var(--cm-color-border-default, #e7e5e4)",
      }}
    >
      <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 12px" }}>{title}</h2>
      {children}
    </section>
  );
}
