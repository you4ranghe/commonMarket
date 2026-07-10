/**
 * 주문 상세 — 항목/배송지/금액 + 상태 변경 (C-6).
 *
 * 상태 변경 버튼은 core state-machine의 **허용 전이만** 노출한다(nextStatuses).
 * 종결 상태(구매확정/취소/만료)는 전이 버튼이 없다. 배송준비 이후 취소가 없는 것은
 * 정책(반품 절차로만 처리 — order-payment.md 5장) 그대로다.
 */

import Link from "next/link";
import { notFound } from "next/navigation";

import { formatPrice } from "@common-market/ui";

import {
  formatDateTime,
  ORDER_STATUS_LABEL,
  SHIPPING_REGION_LABEL,
} from "@/lib/format";
import { getOrder, nextStatuses } from "@/lib/orders";
import { changeOrderStatusAction } from "../actions";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const order = getOrder(id);
  if (!order) notFound();

  const error = first((await searchParams).error);
  const transitions = nextStatuses(order.status);

  return (
    <>
      <div className="adm-breadcrumb">
        <Link href="/orders">주문 관리</Link> / {order.orderNo}
      </div>
      <div className="adm-page-head">
        <h1>주문 {order.orderNo}</h1>
      </div>

      {error && (
        <div className="adm-panel" role="alert" style={{ color: "var(--cm-color-text-error)" }}>
          {error}
        </div>
      )}

      <div className="adm-panel">
        <h2>상태</h2>
        <dl className="adm-dl">
          <dt>현재 상태</dt>
          <dd>
            <strong>{ORDER_STATUS_LABEL[order.status]}</strong>
          </dd>
          <dt>주문일시</dt>
          <dd>{formatDateTime(order.createdAt)}</dd>
          <dt>결제일시</dt>
          <dd>{formatDateTime(order.paidAt)}</dd>
          <dt>배송완료</dt>
          <dd>{formatDateTime(order.deliveredAt)}</dd>
          <dt>구매확정</dt>
          <dd>{formatDateTime(order.confirmedAt)}</dd>
          <dt>취소일시</dt>
          <dd>{formatDateTime(order.cancelledAt)}</dd>
        </dl>

        <div className="adm-actions-inline" style={{ marginTop: "var(--cm-space-4)" }}>
          {transitions.length === 0 && (
            <span className="adm-count" style={{ margin: 0 }}>
              종결 상태 — 더 이상 전이할 수 없습니다.
            </span>
          )}
          {transitions.map((to) => (
            <form key={to} action={changeOrderStatusAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <input type="hidden" name="to" value={to} />
              <button
                type="submit"
                className={
                  to === "CANCELLED" || to === "EXPIRED"
                    ? "cm-btn cm-btn--danger cm-btn--sm"
                    : "cm-btn cm-btn--secondary cm-btn--sm"
                }
              >
                <span className="cm-btn__label">{ORDER_STATUS_LABEL[to]}(으)로 변경</span>
              </button>
            </form>
          ))}
        </div>
      </div>

      <div className="adm-panel">
        <h2>주문 상품</h2>
        <div className="adm-table-wrap" style={{ border: "none" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>상품명</th>
                <th>옵션</th>
                <th className="num">단가</th>
                <th className="num">수량</th>
                <th className="num">금액</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={`${item.productId}-${item.variantId}`}>
                  <td>
                    <Link href={`/products/${item.productId}`}>{item.productName}</Link>
                    {item.isReturnRestricted && (
                      <span className="adm-count" style={{ margin: "0 0 0 8px", display: "inline" }}>
                        (반품 제한)
                      </span>
                    )}
                  </td>
                  <td>{item.optionLabel || "-"}</td>
                  <td className="num">{formatPrice(item.unitPrice)}</td>
                  <td className="num">{item.quantity}</td>
                  <td className="num">{formatPrice(item.unitPrice * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="adm-dl" style={{ marginTop: "var(--cm-space-4)" }}>
          <dt>상품 합계</dt>
          <dd>{formatPrice(order.amounts.itemsSubtotal)}</dd>
          <dt>배송비</dt>
          <dd>
            {formatPrice(order.amounts.shippingFee)}
            {order.isFreeShippingApplied ? " (무료배송 적용)" : ""}
          </dd>
          <dt>총 결제 금액</dt>
          <dd>
            <strong>{formatPrice(order.amounts.total)}</strong>
          </dd>
        </dl>
      </div>

      <div className="adm-panel">
        <h2>배송지</h2>
        <dl className="adm-dl">
          <dt>수령인</dt>
          <dd>{order.shippingAddress.recipient}</dd>
          <dt>연락처</dt>
          <dd>{order.shippingAddress.phone}</dd>
          <dt>주소</dt>
          <dd>
            ({order.shippingAddress.postalCode}) {order.shippingAddress.address1}{" "}
            {order.shippingAddress.address2}
          </dd>
          <dt>배송 지역</dt>
          <dd>{SHIPPING_REGION_LABEL[order.shippingRegion]}</dd>
          <dt>요청사항</dt>
          <dd>{order.shippingAddress.requestNote ?? "-"}</dd>
        </dl>
      </div>
    </>
  );
}
