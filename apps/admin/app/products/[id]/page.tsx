/**
 * 상품 상세/수정 (C-6). 관리자는 판매중지 상품도 조회·수정한다.
 * 수정 반영은 in-memory(서버 액션) — Phase 3 후반 Prisma 교체 시 그대로 동작.
 */

import { notFound } from "next/navigation";

import { AXIS_LABELS } from "@common-market/core";

import { getAdminCatalogRepository } from "@/lib/admin-catalog";
import { ProductForm } from "../_components/ProductForm";
import { updateProductAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getAdminCatalogRepository();
  const product = await repo.getProduct(id);
  if (!product) notFound();

  const categories = await repo.listCategories();
  const leaves = categories.filter((c) => c.parentId !== null);
  const attributesByCategory = Object.fromEntries(
    await Promise.all(
      leaves.map(async (c) => [c.id, await repo.listCategoryAttributes(c.id)] as const),
    ),
  );

  const boundAction = updateProductAction.bind(null, id);

  return (
    <>
      <div className="adm-breadcrumb">
        <a href="/products">상품 관리</a> / {product.name}
      </div>
      <div className="adm-page-head">
        <h1>상품 수정 — {product.id}</h1>
      </div>
      <ProductForm
        categories={categories}
        attributesByCategory={attributesByCategory}
        axisLabels={AXIS_LABELS}
        initial={product}
        action={boundAction}
      />
    </>
  );
}
