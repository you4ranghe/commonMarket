"use client";

/**
 * FilterChip — 필터 칩 (product-list 시안 + design-system 10.2장).
 *
 * variant:
 * - "select": 토글형(선택 시 체크 아이콘 + secondarySubtle). aria-pressed로 선택 상태 전달.
 * - "remove": 적용된 필터(제거형). 칩 전체가 제거 버튼, 우측 × 아이콘. aria-label "필터 제거: {라벨}".
 *
 * 색만으로 선택을 전달하지 않는다 — 체크 아이콘 병행(2.4 접근성 원칙).
 * 데이터/상태는 소비 측 소유. 클릭은 onClick(select)/onRemove(remove)로 위임.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CheckIcon, CloseIcon } from "./icons";

export type FilterChipVariant = "select" | "remove";

export interface FilterChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant?: FilterChipVariant;
  /** select 변형에서 선택 상태 */
  selected?: boolean;
  /** remove 변형에서 제거 핸들러(onClick과 동일 취급) */
  onRemove?: () => void;
  children: ReactNode;
}

export function FilterChip({
  variant = "select",
  selected = false,
  onRemove,
  onClick,
  children,
  className,
  ...rest
}: FilterChipProps) {
  const isRemove = variant === "remove";
  const cls = ["cm-chip"];
  if (isRemove || selected) cls.push("cm-chip--active");
  if (isRemove) cls.push("cm-chip--remove");
  if (className) cls.push(className);

  return (
    <button
      type="button"
      className={cls.join(" ")}
      aria-pressed={isRemove ? undefined : selected}
      aria-label={isRemove ? `필터 제거: ${typeof children === "string" ? children : ""}` : undefined}
      onClick={isRemove ? onRemove : onClick}
      {...rest}
    >
      {!isRemove && selected && (
        <span className="cm-chip__icon" aria-hidden="true">
          <CheckIcon />
        </span>
      )}
      <span className="cm-chip__label">{children}</span>
      {isRemove && (
        <span className="cm-chip__icon cm-chip__icon--remove" aria-hidden="true">
          <CloseIcon />
        </span>
      )}
    </button>
  );
}
