/**
 * 관리자 홈 — 간단한 요약 카운트 대시보드 (C-6 최소 구성).
 * in-memory 목 데이터가 런타임에 변하므로 항상 동적 렌더링한다.
 */

import Link from "next/link";

import { getAdminCatalogRepository } from "@/lib/admin-catalog";
import { countOrdersByStatus } from "@/lib/orders";
import { ORDER_STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const repo = getAdminCatalogRepository();
  const [all, soldOut, suspended] = await Promise.all([
    repo.listProducts({}),
    repo.listProducts({ status: "SOLD_OUT" }),
    repo.listProducts({ status: "SUSPENDED" }),
  ]);
  const orderCounts = countOrdersByStatus();
  const totalOrders = Object.values(orderCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="adm-page-head">
        <h1>대시보드</h1>
      </div>

      <h2 className="adm-count">상품</h2>
      <div className="adm-cards">
        <Link href="/products" className="adm-card" style={{ textDecoration: "none" }}>
          <p className="adm-card__label">전체 상품</p>
          <p className="adm-card__value">{all.length}</p>
        </Link>
        <Link
          href="/products?status=SOLD_OUT"
          className="adm-card"
          style={{ textDecoration: "none" }}
        >
          <p className="adm-card__label">품절</p>
          <p className="adm-card__value">{soldOut.length}</p>
        </Link>
        <Link
          href="/products?status=SUSPENDED"
          className="adm-card"
          style={{ textDecoration: "none" }}
        >
          <p className="adm-card__label">판매중지</p>
          <p className="adm-card__value">{suspended.length}</p>
        </Link>
      </div>

      <h2 className="adm-count">주문 (전체 {totalOrders}건)</h2>
      <div className="adm-cards">
        {(["PENDING_PAYMENT", "PAID", "PREPARING", "SHIPPING", "DELIVERED"] as const).map(
          (status) => (
            <Link
              key={status}
              href={`/orders?status=${status}`}
              className="adm-card"
              style={{ textDecoration: "none" }}
            >
              <p className="adm-card__label">{ORDER_STATUS_LABEL[status]}</p>
              <p className="adm-card__value">{orderCounts[status]}</p>
            </Link>
          ),
        )}
      </div>
    </>
  );
}
