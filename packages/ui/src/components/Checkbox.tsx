"use client";

/**
 * Checkbox — design-system.md 4.4장.
 * 20px 박스, 선택 시 action.secondary(신뢰 그린) + 흰 체크.
 * 상태는 controlled: checked + onCheckedChange.
 */
import type { InputHTMLAttributes, ReactNode } from "react";
import { CheckIcon } from "./icons";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** 라벨 (없으면 aria-label 필수) */
  children?: ReactNode;
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  children,
  className,
  ...rest
}: CheckboxProps) {
  const cls = ["cm-check"];
  if (disabled) cls.push("cm-check--disabled");
  if (className) cls.push(className);
  return (
    <label className={cls.join(" ")}>
      <input
        type="checkbox"
        className="cm-check__input"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onCheckedChange?.(e.currentTarget.checked)}
        {...rest}
      />
      <span className="cm-check__box" aria-hidden="true">
        <CheckIcon />
      </span>
      {children}
    </label>
  );
}
