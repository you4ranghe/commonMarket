/**
 * 상품 목록 (product-list.md). 서버 컴포넌트에서 repository.list()로 목 데이터를 페칭하고,
 * 조립·상호작용은 ProductBrowser(클라이언트)에 위임한다(C-4). 데이터 계약은 core 포트에
 * 고정되어 있으므로 Phase 3에서 lib/catalog 어댑터만 교체하면 그대로 동작한다.
 */

import { getProductRepository } from "@/lib/catalog";
import { parseListQuery } from "@/lib/list-query";
import { ProductBrowser } from "./_components/ProductBrowser";

export default async function ProductListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = parseListQuery(params);
  const repo = getProductRepository();
  const [page, categories] = await Promise.all([repo.list(query), repo.listCategories()]);

  const currentCategory = query.categoryCode
    ? categories.find((c) => c.code === query.categoryCode)
    : undefined;

  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 20px 80px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>
        {currentCategory ? currentCategory.name : "전체 상품"}
      </h1>
      <ProductBrowser initialPage={page} categories={categories} query={query} />
    </main>
  );
}
