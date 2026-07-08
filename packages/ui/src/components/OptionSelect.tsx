"use client";

/**
 * OptionSelect — 옵션(variant) 선택 드롭다운 (product-detail 시안 + design-system 10.3장).
 * 트리거는 입력 필드 형태(4.2장), 패널은 드롭다운 규칙(10.3장).
 *
 * 품절 값 표기: option.soldOut=true → 값 텍스트 text.disabled + [품절] 뱃지, 선택 불가(aria-disabled).
 * 목록에서 숨기지 않는다(존재를 보여줘 다른 옵션 선택 유도). 2축 조합 갱신·딥링크 초기화는 개발 소관 —
 * UI는 받은 options/soldOut을 표기만 한다.
 *
 * error: 옵션 미선택 클릭 시 인라인 안내("옵션을 선택해 주세요") 문자열 — caption text.error.
 * 열림/닫힘은 순수 뷰 상태(내부 관리). 선택 값은 value/onChange로 위임(controlled).
 */
import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "./Badge";
import { ChevronDownIcon } from "./icons";

export interface ProductOption {
  value: string;
  label: string;
  soldOut?: boolean;
}

export interface OptionSelectProps {
  /** 축 이름 라벨 — 예: "사이즈", "색상" */
  label: string;
  options: ProductOption[];
  /** 선택된 value(controlled). 미선택이면 undefined */
  value?: string;
  onChange?: (value: string) => void;
  /** 미선택 시 트리거 안내문(기본 "선택") */
  placeholder?: string;
  /** 인라인 에러 문구(옵션 미선택 등) */
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function OptionSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "선택",
  error,
  disabled = false,
  className,
}: OptionSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const choose = (opt: ProductOption) => {
    if (opt.soldOut) return;
    onChange?.(opt.value);
    setOpen(false);
  };

  const cls = ["cm-optionselect"];
  if (error) cls.push("cm-optionselect--error");
  if (className) cls.push(className);

  return (
    <div className={cls.join(" ")} ref={rootRef}>
      <span className="cm-optionselect__label" id={labelId}>
        {label}
      </span>
      <button
        type="button"
        className="cm-optionselect__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${baseId}-value`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span
          className={selected ? "cm-optionselect__value" : "cm-optionselect__value cm-optionselect__value--placeholder"}
          id={`${baseId}-value`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <span className="cm-optionselect__chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
      </button>

      {open && (
        <ul className="cm-menu cm-optionselect__panel" role="listbox" aria-labelledby={labelId}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            const optCls = ["cm-menu__option"];
            if (isSelected) optCls.push("cm-menu__option--selected");
            if (opt.soldOut) optCls.push("cm-menu__option--disabled");
            return (
              <li
                key={opt.value}
                className={optCls.join(" ")}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.soldOut || undefined}
                tabIndex={opt.soldOut ? undefined : -1}
                onClick={() => choose(opt)}
              >
                <span className="cm-menu__option-label">{opt.label}</span>
                {opt.soldOut && <Badge variant="soldout" />}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <span className="cm-optionselect__error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
