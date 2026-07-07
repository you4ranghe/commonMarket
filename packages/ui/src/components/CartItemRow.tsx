"use client";

/**
 * CartItemRow — 장바구니 상품 행 (cart 시안 + 요청사항: 상태 props 분기 단일 컴포넌트).
 *
 * status 분기 (cart 시안 상태 표 기준):
 * - normal:       기본
 * - soldout:      행 텍스트 text.disabled 강등 + 썸네일 40% 흐림 + [품절] 라벨(중립 회색)
 *                 + 체크박스 disabled + 스테퍼 비노출(삭제만 가능)
 * - stopped:      soldout과 동일 처리, 라벨 "판매 중지"
 * - priceChanged: [⚠ 가격 변경] 라벨(warning) + "이전가(취소선) → 현재가" 표기.
 *                 행 합계는 현재가 기준 값을 lineTotal로 전달할 것.
 * loading=true: 스테퍼 자리 인라인 스피너 + disabled (행 단위 로딩 — 다른 행은 조작 가능)
 */
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { CloseIcon } from "./icons";
import { QuantityStepper } from "./QuantityStepper";
import { formatPrice } from "../utils/format";

export type CartItemStatus = "normal" | "soldout" | "stopped" | "priceChanged";
export type CartItemAnimal = "dog" | "cat" | "all";

export interface CartItemRowProps {
  status?: CartItemStatus;
  /** 수량 변경 처리 중 (행 단위 로딩) */
  loading?: boolean;

  /* --- 데이터 --- */
  thumbnailUrl?: string;
  /** 썸네일 대체 텍스트 (기본: 상품명) */
  thumbnailAlt?: string;
  name: string;
  /** 옵션 표기 — 예: "사이즈 M / 그레이" */
  optionText?: string;
  /** 대상 동물 뱃지 (product-attributes 6장) */
  animal?: CartItemAnimal;
  /** 현재 단가 */
  unitPrice: number;
  /** 변경 전 단가 — status="priceChanged"일 때 취소선 표기 */
  previousUnitPrice?: number;
  quantity: number;
  minQuantity?: number;
  /** 재고 상한 (기본 99) */
  maxQuantity?: number;
  /** 행 합계 (현재가 기준 — 계산은 개발/core 소관) */
  lineTotal: number;

  /* --- 선택/행동 핸들러 --- */
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onRemove?: () => void;
  onDecrement?: () => void;
  onIncrement?: () => void;
  onQuantityInputChange?: (raw: string) => void;
  onQuantityInputBlur?: (raw: string) => void;
}

export function CartItemRow({
  status = "normal",
  loading = false,
  thumbnailUrl,
  thumbnailAlt,
  name,
  optionText,
  animal,
  unitPrice,
  previousUnitPrice,
  quantity,
  minQuantity = 1,
  maxQuantity = 99,
  lineTotal,
  checked,
  onCheckedChange,
  onRemove,
  onDecrement,
  onIncrement,
  onQuantityInputChange,
  onQuantityInputBlur,
}: CartItemRowProps) {
  const unavailable = status === "soldout" || status === "stopped";
  const rowCls = ["cm-cart-row"];
  if (unavailable) rowCls.push("cm-cart-row--unavailable");

  return (
    <div className={rowCls.join(" ")}>
      <Checkbox
        checked={checked}
        disabled={unavailable}
        onCheckedChange={onCheckedChange}
        aria-label={`${name} 선택`}
      />

      <div className="cm-cart-row__thumb">
        {thumbnailUrl && <img src={thumbnailUrl} alt={thumbnailAlt ?? name} />}
      </div>

      <div className="cm-cart-row__main">
        <div className="cm-cart-row__badges">
          {animal && <Badge variant={animal} />}
          {status === "soldout" && <Badge variant="soldout" />}
          {status === "stopped" && <Badge variant="stopped" />}
          {status === "priceChanged" && <Badge variant="priceChanged" />}
        </div>

        <div className="cm-cart-row__head">
          <p className="cm-cart-row__name">{name}</p>
          <span className="cm-cart-row__remove-slot">
            <Button
              variant="tertiary"
              iconOnly
              aria-label={`${name} 삭제`}
              onClick={onRemove}
            >
              <CloseIcon />
            </Button>
          </span>
        </div>

        {optionText && <span className="cm-cart-row__option">{optionText}</span>}

        <span className="cm-cart-row__price cm-num">{formatPrice(unitPrice)}</span>

        {status === "priceChanged" && previousUnitPrice != null && (
          <span className="cm-cart-row__price-change cm-num">
            <span className="cm-price-original">{formatPrice(previousUnitPrice)}</span>
            <span aria-hidden="true">→</span>
            <span className="cm-visually-hidden">에서</span>
            {formatPrice(unitPrice)}
            <span className="cm-visually-hidden">으로 변경됨</span>
          </span>
        )}

        <div className="cm-cart-row__controls">
          {!unavailable && (
            <QuantityStepper
              value={quantity}
              min={minQuantity}
              max={maxQuantity}
              loading={loading}
              label={`${name} 수량 선택`}
              onDecrement={onDecrement}
              onIncrement={onIncrement}
              onInputChange={onQuantityInputChange}
              onInputBlur={onQuantityInputBlur}
            />
          )}
          <span className="cm-cart-row__total cm-text-price cm-num">
            {formatPrice(lineTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
