/**
 * 공용 헤더 — 로고 + 대분류 GNB + 장바구니/로그인 링크.
 *
 * 카테고리 내비게이션은 데이터 기반 렌더링(하드코딩 금지 — product-list.md 3장).
 * 기존 packages/ui로 커버 가능한 최소 레이아웃만 구성한다. 소분류 탭·검색바 등
 * U-3 신규 컴포넌트가 필요한 부분은 C-4에서 조립한다.
 */

import Link from "next/link";

import { getProductRepository } from "@/lib/catalog";

export default async function SiteHeader() {
  const categories = await getProductRepository().listCategories();
  const topLevel = categories
    .filter((c) => c.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <header
      style={{
        borderBottom: "1px solid #e7e5e4",
        position: "sticky",
        top: 0,
        background: "#fff",
        zIndex: 10,
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "12px 20px",
          display: "flex",
          alignItems: "center",
          gap: 24,
        }}
      >
        <Link href="/products" style={{ fontWeight: 800, fontSize: 18, color: "#B14E1C" }}>
          common market
        </Link>
        <nav style={{ display: "flex", gap: 16, flex: 1, flexWrap: "wrap" }}>
          {topLevel.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.code}`}
              style={{ color: "#44403c", fontSize: 14 }}
            >
              {c.name}
            </Link>
          ))}
        </nav>
        <div style={{ display: "flex", gap: 16 }}>
          <Link href="/cart" style={{ color: "#44403c", fontSize: 14 }}>
            장바구니
          </Link>
          <Link href="/login" style={{ color: "#44403c", fontSize: 14 }}>
            로그인
          </Link>
        </div>
      </div>
    </header>
  );
}
