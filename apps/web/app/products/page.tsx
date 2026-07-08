/**
 * 상품 목록 (product-list.md). 서버 컴포넌트에서 repository.list()를 호출해
 * 목 데이터를 페칭한다. 데이터 페칭·URL 쿼리 연동까지는 여기서 처리하고,
 *
 * ⚠️ TODO(C-4): 아래 카드/필터/정렬/더보기 마크업은 임시 플레이스홀더다.
 *    U-3 신규 컴포넌트(ProductCard, FilterChip, SortDropdown, CategoryTabs,
 *    LoadMoreButton)가 확정되면 이 자리에 조립한다. 데이터 계약(ProductListCard)은
 *    이미 core 포트에 고정되어 있으므로 마크업만 교체하면 된다.
 */

import Link from "next/link";
import { formatPrice } from "@common-market/ui";

import { getProductRepository } from "@/lib/catalog";
import { parseListQuery } from "@/lib/list-query";

export default async function ProductListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = parseListQuery(params);
  const repo = getProductRepository();
  const [page, categories] = await Promise.all([
    repo.list(query),
    repo.listCategories(),
  ]);

  const currentCategory = query.categoryCode
    ? categories.find((c) => c.code === query.categoryCode)
    : undefined;

  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 20px 80px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
        {currentCategory ? currentCategory.name : "전체 상품"}
      </h1>
      <p style={{ color: "#78716c", fontSize: 14, marginBottom: 20 }}>
        전체 {page.total}개
      </p>

      {/* TODO(C-4): CategoryTabs(소분류) + FilterChip(대상 동물/가격) + SortDropdown */}

      {page.items.length === 0 ? (
        <div style={{ padding: "64px 0", textAlign: "center", color: "#78716c" }}>
          조건에 맞는 상품이 없습니다.
          {/* TODO(C-4): StatusPanel + 필터 초기화 버튼 (product-list.md 4장 빈 상태) */}
        </div>
      ) : (
        <ul
          style={{
            listStyle: "none",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: 16,
            padding: 0,
          }}
        >
          {page.items.map((item) => (
            // TODO(C-4): <ProductCard {...item} /> 로 교체 (U-3)
            <li
              key={item.productId}
              style={{
                border: "1px solid #e7e5e4",
                borderRadius: 12,
                padding: 12,
                opacity: item.soldOut ? 0.6 : 1,
              }}
            >
              <Link href={`/products/${item.productId}`} style={{ color: "inherit" }}>
                <div
                  style={{
                    aspectRatio: "1 / 1",
                    background: "#f5f5f4",
                    borderRadius: 8,
                    marginBottom: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#a8a29e",
                    fontSize: 12,
                  }}
                >
                  {item.soldOut ? "품절" : "이미지"}
                </div>
                <div style={{ fontSize: 12, color: "#78716c" }}>{item.targetAnimal}</div>
                <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>
                  {item.name}
                </div>
                <div style={{ marginTop: 4, fontWeight: 700 }}>
                  {formatPrice(item.price)}
                  {item.priceRange ? "~" : ""}
                  {item.originalPrice ? (
                    <span
                      style={{
                        marginLeft: 6,
                        color: "#a8a29e",
                        textDecoration: "line-through",
                        fontWeight: 400,
                        fontSize: 12,
                      }}
                    >
                      {formatPrice(item.originalPrice)}
                    </span>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* TODO(C-4): LoadMoreButton — nextCursor로 다음 페이지 요청 (product-list.md 3장 더보기) */}
      {page.nextCursor ? (
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Link
            href={{ query: { ...params, cursor: page.nextCursor } }}
            style={{ color: "#1F6E5C", fontSize: 14 }}
          >
            더보기 (임시 링크 — C-4에서 LoadMoreButton)
          </Link>
        </div>
      ) : null}
    </main>
  );
}
