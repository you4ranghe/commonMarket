/**
 * 상품 상세 (product-detail.md). 서버 컴포넌트에서 repository.getDetail()로 목 데이터를
 * 페칭한다. 없는/판매중지 상품은 notFound()(5장 5항).
 *
 * ⚠️ TODO(C-4): 이미지 갤러리·옵션 선택·정보 탭·행동 바 마크업은 임시 플레이스홀더다.
 *    U-3 신규 컴포넌트(ImageGallery, OptionSelect, InfoTabs/SpecTable/PolicyNotice,
 *    StickyActionBar 확장)와 옵션 선택-가격-재고 연동(클라이언트 상태)을 여기서 조립한다.
 *    데이터 계약(ProductDetailView)은 core 포트에 고정 — 마크업/상호작용만 얹으면 된다.
 *    배송·반품 안내 블록(4장 6항)은 정책 데이터 참조 렌더링으로 C-4에서 연결.
 */

import { notFound } from "next/navigation";
import { formatPrice } from "@common-market/ui";

import { getProductRepository } from "@/lib/catalog";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getProductRepository().getDetail(id);
  if (!detail) notFound();

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 120px" }}>
      <nav style={{ fontSize: 12, color: "#a8a29e", marginBottom: 12 }}>
        {detail.categoryPath.map((c) => c.name).join(" › ")}
      </nav>

      <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
        {/* TODO(C-4): <ImageGallery images={detail.images} /> (U-3) */}
        <div
          style={{
            width: 320,
            aspectRatio: "1 / 1",
            background: "#f5f5f4",
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#a8a29e",
          }}
        >
          이미지 {detail.images.length}장 (C-4)
        </div>

        <div style={{ flex: 1, minWidth: 260 }}>
          <div style={{ fontSize: 12, color: "#78716c" }}>{detail.targetAnimal}</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "4px 0 12px" }}>
            {detail.name}
          </h1>
          <div style={{ fontSize: 20, fontWeight: 700 }}>
            {formatPrice(detail.representativePrice)}
            {detail.priceRange ? "~" : ""}
          </div>
          {detail.lowStock ? (
            <div style={{ color: "#B14E1C", fontSize: 13, marginTop: 4 }}>품절 임박</div>
          ) : null}
          {detail.saleStatus === "SOLD_OUT" ? (
            <div style={{ color: "#a8a29e", fontSize: 13, marginTop: 4 }}>품절</div>
          ) : null}

          {detail.returnRestricted ? (
            <p
              style={{
                marginTop: 12,
                padding: 10,
                background: "#fef3f2",
                borderRadius: 8,
                fontSize: 13,
                color: "#b42318",
              }}
            >
              ⚠ 위생·미용용품은 개봉 시 반품이 제한됩니다.
              {/* TODO(C-4): PolicyNotice로 교체 + 반품 제2조 5항 링크 (정책 참조 렌더링) */}
            </p>
          ) : null}

          {/* TODO(C-4): OptionSelect(optionAxes/variants) + QuantityStepper +
              선택 요약 + StickyActionBar(장바구니 담기/바로 구매). 옵션-가격-재고 연동은
              클라이언트 컴포넌트로 분리 (product-detail.md 5장 1~3항). */}
          <div style={{ marginTop: 16, fontSize: 13, color: "#78716c" }}>
            옵션 {detail.optionAxes.map((a) => a.name).join(" / ") || "단일"} · variant{" "}
            {detail.variants.length}종 — 선택 UI는 C-4
          </div>
        </div>
      </div>

      {/* TODO(C-4): InfoTabs — 상세 설명 / 상품 정보(SpecTable) / 배송·반품 안내(공통) */}
      <section style={{ marginTop: 40 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>상품 정보</h2>
        <table style={{ fontSize: 14, borderCollapse: "collapse" }}>
          <tbody>
            {detail.specs.map((row) => (
              <tr key={row.code}>
                <th
                  style={{
                    textAlign: "left",
                    padding: "6px 24px 6px 0",
                    color: "#78716c",
                    fontWeight: 500,
                  }}
                >
                  {row.name}
                </th>
                <td style={{ padding: "6px 0" }}>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
