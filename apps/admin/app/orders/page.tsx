/**
 * 주문 관리 목록 — 상태 필터 + 주문 테이블 (C-6).
 * 주문 데이터는 admin 로컬 목 스토어(lib/orders.ts), 상태 enum·라벨은 core 기준.
 */

import Link from "next/link";

import { ORDER_STATUSES, type OrderStatus } from "@common-market/core";
import { formatPrice } from "@common-market/ui";

import { formatDateTime, ORDER_STATUS_LABEL, summarizeItems } from "@/lib/format";
import { listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrderListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawStatus = first(params.status);
  const status = ORDER_STATUSES.find((s) => s === rawStatus) as OrderStatus | undefined;
  const orders = listOrders(status);

  return (
    <>
      <div className="adm-page-head">
        <h1>주문 관리</h1>
      </div>

      <form className="adm-filter" method="get" action="/orders">
        <select name="status" className="adm-select" defaultValue={status ?? ""} aria-label="주문 상태 필터">
          <option value="">전체 상태</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="submit" className="cm-btn cm-btn--secondary cm-btn--sm">
          <span className="cm-btn__label">적용</span>
        </button>
      </form>

      <p className="adm-count">전체 {orders.length}건</p>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>주문번호</th>
              <th>주문일시</th>
              <th>수령인</th>
              <th>상품</th>
              <th className="num">결제 금액</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <div className="adm-empty">조건에 맞는 주문이 없습니다.</div>
                </td>
              </tr>
            )}
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link href={`/orders/${order.id}`}>{order.orderNo}</Link>
                </td>
                <td>{formatDateTime(order.createdAt)}</td>
                <td>{order.shippingAddress.recipient}</td>
                <td>{summarizeItems(order.items)}</td>
                <td className="num">{formatPrice(order.amounts.total)}</td>
                <td>{ORDER_STATUS_LABEL[order.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
