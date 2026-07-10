/**
 * 상품 관리 목록 — 검색(상품명)·카테고리·상태 필터 (C-6).
 *
 * 필터는 GET 폼으로 URL 쿼리에 실어 서버 컴포넌트에서 조회한다(공유·뒤로가기 유지,
 * apps/web list-query.ts와 같은 원칙). 조회는 core AdminCatalogRepository 포트만 사용.
 */

import Link from "next/link";

import type { SaleStatus } from "@common-market/core";
import { Badge, formatPrice } from "@common-market/ui";

import { getAdminCatalogRepository } from "@/lib/admin-catalog";
import { formatDate, SALE_STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUSES: SaleStatus[] = ["ON_SALE", "SOLD_OUT", "SUSPENDED"];

const STATUS_BADGE: Record<SaleStatus, "neutral" | "soldout" | "stopped"> = {
  ON_SALE: "neutral",
  SOLD_OUT: "soldout",
  SUSPENDED: "stopped",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProductListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const keyword = first(params.q)?.trim() || undefined;
  const categoryCode = first(params.category) || undefined;
  const rawStatus = first(params.status);
  const status = STATUSES.find((s) => s === rawStatus);

  const repo = getAdminCatalogRepository();
  const [rows, categories] = await Promise.all([
    repo.listProducts({ keyword, categoryCode, status }),
    repo.listCategories(),
  ]);
  const topLevel = categories
    .filter((c) => c.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <div className="adm-page-head">
        <h1>상품 관리</h1>
        <Link href="/products/new" className="cm-btn cm-btn--primary">
          <span className="cm-btn__label">신규 등록</span>
        </Link>
      </div>

      <form className="adm-filter" method="get" action="/products">
        <input
          type="search"
          name="q"
          className="cm-input"
          placeholder="상품명 검색"
          defaultValue={keyword ?? ""}
          aria-label="상품명 검색"
        />
        <select
          name="category"
          className="adm-select"
          defaultValue={categoryCode ?? ""}
          aria-label="카테고리 필터"
        >
          <option value="">전체 카테고리</option>
          {topLevel.map((parent) => (
            <optgroup key={parent.id} label={parent.name}>
              <option value={parent.code}>{parent.name} 전체</option>
              {categories
                .filter((c) => c.parentId === parent.id)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((child) => (
                  <option key={child.id} value={child.code}>
                    {child.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <select
          name="status"
          className="adm-select"
          defaultValue={status ?? ""}
          aria-label="판매 상태 필터"
        >
          <option value="">전체 상태</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {SALE_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="submit" className="cm-btn cm-btn--secondary cm-btn--sm">
          <span className="cm-btn__label">검색</span>
        </button>
      </form>

      <p className="adm-count">전체 {rows.length}개</p>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>상품명</th>
              <th>카테고리</th>
              <th>상태</th>
              <th className="num">대표가</th>
              <th className="num">재고 합계</th>
              <th className="num">variant</th>
              <th>등록일</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8}>
                  <div className="adm-empty">조건에 맞는 상품이 없습니다.</div>
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.productId}>
                <td>{row.productId}</td>
                <td>
                  <Link href={`/products/${row.productId}`}>{row.name}</Link>{" "}
                  {row.isReturnRestricted && <Badge variant="returnRestricted" hideIcon />}
                </td>
                <td>{row.categoryName}</td>
                <td>
                  <Badge variant={STATUS_BADGE[row.status]}>
                    {SALE_STATUS_LABEL[row.status]}
                  </Badge>
                </td>
                <td className="num">{formatPrice(row.representativePrice)}</td>
                <td className="num">{row.totalStock}</td>
                <td className="num">{row.variantCount}</td>
                <td>{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
