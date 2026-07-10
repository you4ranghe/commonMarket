/**
 * 상품 상세 (product-detail.md). 서버 컴포넌트에서 repository.getDetail()로 목 데이터를 페칭한다.
 * 없는/판매중지 상품은 notFound()(5장 5항). 조립(C-4): 이미지 갤러리·핵심 정보·구매 패널·정보 탭.
 *
 * 옵션-가격-재고 연동과 담기(상호작용)는 PurchasePanel(클라이언트)로 분리한다(5장 1~3항).
 * 배송·반품 안내 공통 블록(4장 6항)은 정책 콘텐츠(lib/policy-content) 참조 렌더링 — 하드코딩 금지.
 */

import { notFound } from "next/navigation";
import { DEFAULT_SHIPPING_CONFIG } from "@common-market/core";
import {
  Badge,
  formatPrice,
  ImageGallery,
  InfoTabs,
  PolicyNotice,
  SpecTable,
  TextLink,
  type InfoTab,
} from "@common-market/ui";

import { getProductRepository } from "@/lib/catalog";
import {
  RETURN_DEDUCTION_NOTICE,
  RETURN_RESTRICTED_NOTICE,
  RETURN_SUMMARY,
  SHIPPING_FEE_ROWS,
} from "@/lib/policy-content";
import { animalBadge } from "@/lib/view-helpers";
import { PurchasePanel } from "./_components/PurchasePanel";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProductRepository().getDetail(id);
  if (!detail) notFound();

  const freeShipping = formatPrice(DEFAULT_SHIPPING_CONFIG.freeShippingThreshold);

  const tabs: InfoTab[] = [
    {
      id: "description",
      label: "상세 설명",
      content: <p style={{ lineHeight: 1.7, whiteSpace: "pre-line" }}>{detail.description}</p>,
    },
    {
      id: "specs",
      label: "상품 정보",
      content: (
        <SpecTable
          caption="상품 정보"
          rows={detail.specs.map((row) => ({ label: row.name, value: row.value }))}
        />
      ),
    },
    {
      id: "delivery",
      label: "배송·반품 안내",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <SpecTable caption="배송비 안내" rows={SHIPPING_FEE_ROWS} />
          <p style={{ fontSize: 14, lineHeight: 1.7 }}>{RETURN_SUMMARY}</p>
          <PolicyNotice tone="info" hideIcon>
            {RETURN_DEDUCTION_NOTICE}
          </PolicyNotice>
        </div>
      ),
    },
  ];

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 120px" }}>
      <nav style={{ fontSize: 12, color: "var(--cm-color-text-tertiary, #a8a29e)", marginBottom: 12 }}>
        {detail.categoryPath.map((c) => c.name).join(" › ")}
      </nav>

      <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ width: 360, maxWidth: "100%" }}>
          <ImageGallery
            images={detail.images.map((url) => ({ url }))}
            productName={detail.name}
          />
        </div>

        <div style={{ flex: 1, minWidth: 280 }}>
          <div style={{ marginBottom: 8 }}>
            <Badge variant={animalBadge(detail.targetAnimal)} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>{detail.name}</h1>
          <p style={{ fontSize: 13, color: "var(--cm-color-text-secondary, #78716c)", margin: "0 0 8px" }}>
            {freeShipping} 이상 무료배송
          </p>

          {detail.returnRestricted && (
            <div style={{ marginTop: 12 }}>
              <PolicyNotice
                tone="warning"
                action={
                  <TextLink href="#info" className="cm-textlink">
                    자세히
                  </TextLink>
                }
              >
                {RETURN_RESTRICTED_NOTICE}
              </PolicyNotice>
            </div>
          )}

          <PurchasePanel
            productId={detail.productId}
            name={detail.name}
            representativePrice={detail.representativePrice}
            priceRange={detail.priceRange}
            soldOutAll={detail.saleStatus === "SOLD_OUT"}
            optionAxes={detail.optionAxes}
            variants={detail.variants}
          />
        </div>
      </div>

      <section id="info" style={{ marginTop: 48 }}>
        <InfoTabs tabs={tabs} ariaLabel="상품 상세 정보" />
      </section>
    </main>
  );
}
