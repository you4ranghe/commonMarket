"use client";

/**
 * SortDropdown — 정렬 드롭다운 (product-list 시안 + design-system 10.3장).
 * 트리거: Tertiary 스타일 + 현재 정렬명 + ▾ (예: "신상품순 ▾"), 목록 우측 상단.
 * 패널: bg.surface / radius.md / shadow.md / zIndex.dropdown, 선택 항목 secondarySubtle + 체크.
 *
 * 열림/닫힘은 순수 뷰 상태(내부 관리). 정렬 값·목록 갱신은 value/onChange로 위임(controlled).
 * 인기순 등 미노출 항목은 소비 측에서 options에 넣지 않는다(자리 예약 불요).
 */
import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "./icons";

export interface SortOption {
  value: string;
  label: string;
}

export interface SortDropdownProps {
  options: SortOption[];
  value: string;
  onChange?: (value: string) => void;
  /** 접근성 라벨(기본 "정렬 기준") */
  ariaLabel?: string;
  className?: string;
}

export function SortDropdown({
  options,
  value,
  onChange,
  ariaLabel = "정렬 기준",
  className,
}: SortDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const choose = (opt: SortOption) => {
    onChange?.(opt.value);
    setOpen(false);
  };

  const cls = className ? `cm-sort ${className}` : "cm-sort";

  return (
    <div className={cls} ref={rootRef}>
      <button
        type="button"
        className="cm-sort__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="cm-sort__value">{selected?.label ?? "정렬"}</span>
        <span className="cm-sort__chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
      </button>

      {open && (
        <ul className="cm-menu cm-sort__panel" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            const optCls = isSelected
              ? "cm-menu__option cm-menu__option--selected"
              : "cm-menu__option";
            return (
              <li
                key={opt.value}
                className={optCls}
                role="option"
                aria-selected={isSelected}
                tabIndex={-1}
                onClick={() => choose(opt)}
              >
                <span className="cm-menu__option-label">{opt.label}</span>
                {isSelected && (
                  <span className="cm-menu__check" aria-hidden="true">
                    <CheckIcon />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
