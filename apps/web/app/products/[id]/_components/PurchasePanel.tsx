"use client";

/**
 * 상품 상세 구매 패널 (product-detail.md 5장) — 옵션(variant) 선택·수량·담기 조립.
 *
 * 옵션-가격-재고 연동(5장 1~3항)은 클라이언트 상태로 처리한다:
 * - 표시가는 선택 variant 기준 즉시 갱신, 미선택 시 대표가(+priceRange "~").
 * - 품절 variant는 선택지에 [품절] + 선택 불가(2축은 앞선 축 선택 기준으로 판정).
 * - 재고 10개 미만이면 OptionSummary가 [품절 임박] 표기(정확 수량 미노출 — C-3 lowStock).
 * - 옵션 미선택 담기 → 진행 차단 + 옵션 영역 스크롤/안내(5장 1항).
 * 재고 보정은 core clampQuantity, 저장은 localStorage(비회원). 전체 품절은 버튼을 품절 disabled로 교체(4장).
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
// 값 함수는 client-safe 서브패스에서(배럴은 node:crypto 등 서버 전용 모듈을 끌어옴).
import { clampQuantity } from "@common-market/core/cart";
import type { ProductDetailVariant, ProductOptionAxis } from "@common-market/core";
import {
  Button,
  formatPrice,
  OptionSelect,
  OptionSummary,
  QuantityStepper,
  StickyActionBar,
  Toast,
  ToastRegion,
  type ProductOption,
} from "@common-market/ui";

import { addCartLine } from "@/lib/cart-storage";

export interface PurchasePanelProps {
  productId: string;
  name: string;
  representativePrice: number;
  priceRange: boolean;
  soldOutAll: boolean;
  optionAxes: ProductOptionAxis[];
  variants: ProductDetailVariant[];
}

export function PurchasePanel({
  productId,
  name,
  representativePrice,
  priceRange,
  soldOutAll,
  optionAxes,
  variants,
}: PurchasePanelProps) {
  const router = useRouter();
  const hasOptions = optionAxes.length > 0;
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [showError, setShowError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  // 단일 variant 상품은 활성 variant를 바로 사용한다.
  const singleVariant = useMemo(
    () => (hasOptions ? undefined : variants.find((v) => v.isActive) ?? variants[0]),
    [hasOptions, variants],
  );

  // 옵션 상품: 모든 축이 선택되면 해당 조합 variant를 찾는다.
  const optionVariant = useMemo(() => {
    if (!hasOptions) return undefined;
    if (!optionAxes.every((axis) => selected[axis.code])) return undefined;
    return variants.find((v) => optionAxes.every((axis) => v.options[axis.code] === selected[axis.code]));
  }, [hasOptions, optionAxes, selected, variants]);

  const activeVariant = hasOptions ? optionVariant : singleVariant;
  const stock = activeVariant?.stock ?? 99;

  // variant가 바뀌면 수량을 재고 이내로 보정한다.
  useEffect(() => {
    if (activeVariant) {
      setQuantity((q) => clampQuantity(q, activeVariant.stock).quantity || 1);
    }
  }, [activeVariant]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const setQty = (raw: number) => {
    setQuantity(clampQuantity(raw, stock).quantity || 1);
  };

  const displayPrice = activeVariant ? activeVariant.price : representativePrice;
  const lineTotal = (activeVariant?.price ?? representativePrice) * quantity;

  /** 축 index별 선택지 — 앞선 축 선택을 기준으로 품절을 판정한다. */
  const optionsFor = (axis: ProductOptionAxis, index: number): ProductOption[] =>
    axis.values.map((value) => {
      const matching = variants.filter(
        (v) =>
          v.options[axis.code] === value &&
          optionAxes.slice(0, index).every((prev) => {
            const chosen = selected[prev.code];
            return !chosen || v.options[prev.code] === chosen;
          }),
      );
      const soldOut = matching.length > 0 && matching.every((m) => m.soldOut);
      return { value, label: value, soldOut };
    });

  const firstUnselectedAxis = optionAxes.find((axis) => !selected[axis.code]);

  const commitToCart = (): boolean => {
    if (soldOutAll) return false;
    if (hasOptions && !optionVariant) {
      setShowError(true);
      optionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    const variant = activeVariant;
    if (!variant || variant.soldOut) return false;
    const qty = clampQuantity(quantity, variant.stock).quantity;
    addCartLine(productId, variant.id, qty, Math.min(99, variant.stock));
    return true;
  };

  const onAddToCart = () => {
    if (commitToCart()) setToast("장바구니에 담았습니다");
  };

  const onBuyNow = () => {
    // 바로 구매 — 장바구니 미경유 주문서 직행(order-payment.md 2장 1항, C-4 임시 흐름 해소).
    if (soldOutAll) return;
    if (hasOptions && !optionVariant) {
      setShowError(true);
      optionsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const variant = activeVariant;
    if (!variant || variant.soldOut) return;
    const qty = clampQuantity(quantity, variant.stock).quantity;
    router.push(
      `/checkout?productId=${encodeURIComponent(productId)}&variantId=${encodeURIComponent(variant.id)}&quantity=${qty}`,
    );
  };

  if (soldOutAll) {
    return (
      <div style={{ marginTop: 16 }}>
        <PriceLine price={representativePrice} priceRange={priceRange} />
        <Button variant="secondary" size="lg" fullWidth disabled style={{ marginTop: 16 }}>
          품절
        </Button>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 16 }}>
      <PriceLine
        price={displayPrice}
        priceRange={priceRange && !activeVariant}
      />

      {hasOptions && (
        <div
          ref={optionsRef}
          style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 16 }}
        >
          {optionAxes.map((axis, index) => (
            <OptionSelect
              key={axis.code}
              label={axis.name}
              options={optionsFor(axis, index)}
              value={selected[axis.code]}
              onChange={(value) => {
                setSelected((prev) => ({ ...prev, [axis.code]: value }));
                setShowError(false);
              }}
              error={
                showError && firstUnselectedAxis?.code === axis.code
                  ? "옵션을 선택해 주세요"
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {hasOptions && optionVariant && (
        <div style={{ marginTop: 16 }}>
          <OptionSummary
            optionText={optionAxes.map((a) => selected[a.code]).join(" / ")}
            quantity={quantity}
            maxQuantity={Math.min(99, stock)}
            lineTotal={lineTotal}
            lowStock={optionVariant.lowStock}
            onDecrement={() => setQty(quantity - 1)}
            onIncrement={() => setQty(quantity + 1)}
            onQuantityInputChange={(raw) => {
              const n = parseInt(raw, 10);
              if (!Number.isNaN(n)) setQuantity(n);
            }}
            onQuantityInputBlur={(raw) => setQty(parseInt(raw, 10) || 1)}
          />
        </div>
      )}

      {!hasOptions && singleVariant && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginTop: 16,
          }}
        >
          <QuantityStepper
            value={quantity}
            max={Math.min(99, stock)}
            label={`${name} 수량 선택`}
            onDecrement={() => setQty(quantity - 1)}
            onIncrement={() => setQty(quantity + 1)}
            onInputChange={(raw) => {
              const n = parseInt(raw, 10);
              if (!Number.isNaN(n)) setQuantity(n);
            }}
            onInputBlur={(raw) => setQty(parseInt(raw, 10) || 1)}
          />
          <span className="cm-text-price cm-num" style={{ fontWeight: 700 }}>
            {formatPrice(lineTotal)}
          </span>
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <Button variant="secondary" size="lg" fullWidth onClick={onAddToCart}>
          장바구니 담기
        </Button>
        <Button variant="primary" size="lg" fullWidth onClick={onBuyNow}>
          바로 구매
        </Button>
      </div>

      <ToastRegion>
        {toast && (
          <Toast actionLabel="장바구니 보기" onAction={() => router.push("/cart")}>
            {toast}
          </Toast>
        )}
      </ToastRegion>
    </div>
  );
}

function PriceLine({ price, priceRange }: { price: number; priceRange: boolean }) {
  return (
    <div className="cm-num" style={{ fontSize: 22, fontWeight: 800 }}>
      {formatPrice(price)}
      {priceRange ? "~" : ""}
    </div>
  );
}
