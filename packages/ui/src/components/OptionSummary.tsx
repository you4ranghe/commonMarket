"use client";

/**
 * OptionSummary — 선택 요약 박스 (product-detail 시안: 옵션 상품만).
 * bg.surfaceAlt + radius.sm + 패딩 spacing.4: 선택 옵션명 / 수량 스테퍼(4.5장) / 행 합계(price).
 * 재고 10개 미만이면 [품절 임박] 뱃지(lowStock) — 정확 수량 미표기(정의서 5장 3항).
 *
 * 프레젠테이션 전용: 수량·합계·재고 값은 props, 계산·범위 보정은 개발/core 소관.
 * 단일 variant 상품은 이 박스 없이 가격 아래 스테퍼만 노출(소비 측 조립) — 이 컴포넌트는 옵션 상품용.
 */
import { Badge } from "./Badge";
import { QuantityStepper } from "./QuantityStepper";
import { formatPrice } from "../utils/format";

export interface OptionSummaryProps {
  /** 선택 옵션 표기 — 예: "M / 그레이" */
  optionText: string;
  quantity: number;
  minQuantity?: number;
  /** 재고 상한(기본 99) */
  maxQuantity?: number;
  /** 행 합계(선택가 × 수량 — core 계산) */
  lineTotal: number;
  /** 선택 variant 재고 10개 미만 → [품절 임박] 뱃지 */
  lowStock?: boolean;
  /** 수량 변경 처리 중 */
  loading?: boolean;
  onDecrement?: () => void;
  onIncrement?: () => void;
  onQuantityInputChange?: (raw: string) => void;
  onQuantityInputBlur?: (raw: string) => void;
  className?: string;
}

export function OptionSummary({
  optionText,
  quantity,
  minQuantity = 1,
  maxQuantity = 99,
  lineTotal,
  lowStock = false,
  loading = false,
  onDecrement,
  onIncrement,
  onQuantityInputChange,
  onQuantityInputBlur,
  className,
}: OptionSummaryProps) {
  return (
    <div className={className ? `cm-option-summary ${className}` : "cm-option-summary"}>
      <div className="cm-option-summary__head">
        <span className="cm-option-summary__name">{optionText}</span>
        {lowStock && <Badge variant="lowStock" />}
      </div>
      <div className="cm-option-summary__controls">
        <QuantityStepper
          value={quantity}
          min={minQuantity}
          max={maxQuantity}
          loading={loading}
          label={`${optionText} 수량 선택`}
          onDecrement={onDecrement}
          onIncrement={onIncrement}
          onInputChange={onQuantityInputChange}
          onInputBlur={onQuantityInputBlur}
        />
        <span className="cm-option-summary__total cm-text-price cm-num">
          {formatPrice(lineTotal)}
        </span>
      </div>
    </div>
  );
}
