/**
 * 상품 신규 등록 (C-6). 카테고리 트리·속성 정의를 서버에서 조회해 폼에 주입한다.
 * 카테고리 변경 시 속성 필드를 클라이언트에서 재구성할 수 있도록 전체 맵을 내려준다.
 */

import { AXIS_LABELS } from "@common-market/core";

import { getAdminCatalogRepository } from "@/lib/admin-catalog";
import { ProductForm } from "../_components/ProductForm";
import { createProductAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const repo = getAdminCatalogRepository();
  const categories = await repo.listCategories();

  const leaves = categories.filter((c) => c.parentId !== null);
  const attributesByCategory = Object.fromEntries(
    await Promise.all(
      leaves.map(async (c) => [c.id, await repo.listCategoryAttributes(c.id)] as const),
    ),
  );

  return (
    <>
      <div className="adm-breadcrumb">
        <a href="/products">상품 관리</a> / 신규 등록
      </div>
      <div className="adm-page-head">
        <h1>상품 등록</h1>
      </div>
      <ProductForm
        categories={categories}
        attributesByCategory={attributesByCategory}
        axisLabels={AXIS_LABELS}
        initial={null}
        action={createProductAction}
      />
    </>
  );
}
