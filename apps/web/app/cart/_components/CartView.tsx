"use client";

/**
 * 장바구니 조립 (cart.md) — 비회원 localStorage 장바구니를 서버 재검증 후 표시한다.
 *
 * 저장소에는 식별자·수량만 있으므로(6장) 마운트 시 resolveCartLines로 현재가·재고·상태를
 * 채운다(5장: 현재가 표시·재고 재검증). 수량 변경·선택·삭제는 즉시 금액을 재계산하고(3장)
 * localStorage에 반영한다. 배송비·무료배송 잔여액은 core(calculateShippingFee/amountToFreeShipping)로
 * 계산한다 — 도메인 규칙은 core 소유. 품절/판매중지는 선택 불가·삭제만(5장).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
// 값 함수는 client-safe 서브패스에서(배럴은 node:crypto 등 서버 전용 모듈을 끌어옴).
import { amountToFreeShipping, calculateShippingFee } from "@common-market/core/shipping";
import {
  Button,
  CartItemRow,
  Checkbox,
  formatPrice,
  StatusPanel,
  StickyActionBar,
  Toast,
  ToastRegion,
} from "@common-market/ui";

import {
  getCartLines,
  removeCartLine,
  setSelected as persistSelected,
  updateQuantity,
} from "@/lib/cart-storage";
import { resolveCartLines, type CartRowView } from "../actions";

type LoadState = "loading" | "ready";

export function CartView() {
  const router = useRouter();
  const [rows, setRows] = useState<CartRowView[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const lines = getCartLines();
    if (lines.length === 0) {
      setState("ready");
      return;
    }
    resolveCartLines(lines).then((resolved) => {
      if (!active) return;
      // 재고 보정으로 수량이 바뀐 경우 저장소에 반영한다.
      for (const r of resolved) {
        const original = lines.find((l) => l.variantId === r.variantId);
        if (original && original.quantity !== r.quantity) updateQuantity(r.variantId, r.quantity);
      }
      setRows(resolved);
      setState("ready");
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const changeQty = useCallback((variantId: string, next: number) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.variantId !== variantId) return r;
        const quantity = Math.max(1, Math.min(r.maxQuantity, next));
        updateQuantity(variantId, quantity);
        return { ...r, quantity, lineTotal: r.unitPrice * quantity };
      }),
    );
  }, []);

  const toggleSelect = useCallback((variantId: string, selected: boolean) => {
    persistSelected(variantId, selected);
    setRows((prev) => prev.map((r) => (r.variantId === variantId ? { ...r, selected } : r)));
  }, []);

  const remove = useCallback((variantId: string) => {
    removeCartLine(variantId);
    setRows((prev) => prev.filter((r) => r.variantId !== variantId));
  }, []);

  const availableRows = rows.filter((r) => r.available);
  const unavailableRows = rows.filter((r) => !r.available);
  const allSelected = availableRows.length > 0 && availableRows.every((r) => r.selected);

  const toggleAll = (checked: boolean) => {
    for (const r of availableRows) {
      persistSelected(r.variantId, checked);
    }
    setRows((prev) => prev.map((r) => (r.available ? { ...r, selected: checked } : r)));
  };

  const removeUnavailable = () => {
    for (const r of unavailableRows) removeCartLine(r.variantId);
    setRows((prev) => prev.filter((r) => r.available));
  };

  const summary = useMemo(() => {
    const subtotal = rows
      .filter((r) => r.available && r.selected)
      .reduce((sum, r) => sum + r.lineTotal, 0);
    const fee = calculateShippingFee(subtotal, "STANDARD");
    const remaining = amountToFreeShipping(subtotal);
    return { subtotal, fee, remaining, total: subtotal + fee.total };
  }, [rows]);

  const selectedCount = rows.filter((r) => r.available && r.selected).length;

  const onOrder = () => {
    if (selectedCount === 0) return;
    // 주문서 진입(cart.md 2장 4항) — 선택 항목은 주문서가 localStorage에서 다시 읽어 재검증한다.
    router.push("/checkout");
  };

  if (state === "loading") {
    return <p style={{ color: "var(--cm-color-text-secondary, #78716c)" }}>장바구니를 불러오는 중…</p>;
  }

  if (rows.length === 0) {
    return (
      <StatusPanel
        tone="neutral"
        title="장바구니가 비어 있습니다"
        description="마음에 드는 상품을 담아보세요."
        actions={
          <Button variant="primary" onClick={() => router.push("/products")}>
            쇼핑 계속하기
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          paddingBottom: 12,
          borderBottom: "1px solid var(--cm-color-border-default, #e7e5e4)",
        }}
      >
        <Checkbox checked={allSelected} onCheckedChange={toggleAll}>
          전체 선택
        </Checkbox>
        {unavailableRows.length > 0 && (
          <Button variant="tertiary" size="sm" onClick={removeUnavailable}>
            품절·판매중지 삭제
          </Button>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {rows.map((r) => (
          <CartItemRow
            key={r.variantId}
            status={r.status}
            thumbnailUrl={r.thumbnailUrl}
            name={r.name}
            optionText={r.optionText}
            animal={r.animal}
            unitPrice={r.unitPrice}
            quantity={r.quantity}
            maxQuantity={r.maxQuantity}
            lineTotal={r.lineTotal}
            checked={r.selected}
            onCheckedChange={(c) => toggleSelect(r.variantId, c)}
            onRemove={() => remove(r.variantId)}
            onIncrement={() => changeQty(r.variantId, r.quantity + 1)}
            onDecrement={() => changeQty(r.variantId, r.quantity - 1)}
            onQuantityInputChange={(raw) => {
              const n = parseInt(raw, 10);
              if (!Number.isNaN(n)) changeQty(r.variantId, n);
            }}
            onQuantityInputBlur={(raw) => changeQty(r.variantId, parseInt(raw, 10) || 1)}
          />
        ))}
      </div>

      <div
        style={{
          marginTop: 24,
          padding: 20,
          borderRadius: 12,
          background: "var(--cm-color-bg-surface-alt, #f5f5f4)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <SummaryRow label="상품 금액 합계" value={formatPrice(summary.subtotal)} />
        <SummaryRow
          label="배송비"
          value={summary.fee.isFreeShipping ? "무료" : formatPrice(summary.fee.total)}
        />
        {summary.remaining > 0 && (
          <p style={{ fontSize: 13, color: "var(--cm-color-text-brand, #B14E1C)", margin: 0 }}>
            {formatPrice(summary.remaining)} 더 담으면 무료배송
          </p>
        )}
        <div style={{ borderTop: "1px solid var(--cm-color-border-default, #e7e5e4)", margin: "4px 0" }} />
        <SummaryRow label="총 결제 예정 금액" value={formatPrice(summary.total)} strong />
        <p style={{ fontSize: 12, color: "var(--cm-color-text-tertiary, #a8a29e)", margin: "4px 0 0" }}>
          제주 +{formatPrice(3000)} · 도서산간 +{formatPrice(5000)}은 배송지 입력 시 반영됩니다.
        </p>
      </div>

      <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
        <div style={{ width: 240 }}>
          <Button variant="primary" size="lg" fullWidth disabled={selectedCount === 0} onClick={onOrder}>
            주문하기 ({selectedCount})
          </Button>
        </div>
      </div>

      <StickyActionBar summary={{ label: "총 결제 예정 금액", value: formatPrice(summary.total) }}>
        <Button variant="primary" size="lg" fullWidth disabled={selectedCount === 0} onClick={onOrder}>
          주문하기 ({selectedCount})
        </Button>
      </StickyActionBar>

      <ToastRegion>{toast && <Toast>{toast}</Toast>}</ToastRegion>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontSize: strong ? 15 : 14, fontWeight: strong ? 700 : 400 }}>{label}</span>
      <span
        className="cm-num"
        style={{ fontSize: strong ? 18 : 14, fontWeight: strong ? 800 : 500 }}
      >
        {value}
      </span>
    </div>
  );
}
