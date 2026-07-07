"use client";

/**
 * SelectableCard — 배송지 라디오 카드·결제수단 타일 (order-payment 시안 ②③, 요청사항).
 * 선택 상태: border.focus 1.5px + bg.secondarySubtle + 좌측 체크 아이콘.
 * 라디오 시맨틱: 같은 name의 그룹으로 묶으면 방향키 이동이 기본 지원된다.
 * 그룹 컨테이너에 role="radiogroup" + aria-label을 소비 측에서 부여할 것.
 */
import type { ReactNode } from "react";
import { CheckIcon } from "./icons";

export interface SelectableCardProps {
  /** 라디오 그룹명 (예: "shipping-address", "payment-method") */
  name: string;
  value: string;
  selected: boolean;
  onSelect: (value: string) => void;
  disabled?: boolean;
  /** 제목 행 — 예: "집", "카드" (우측에 badge 병기 가능) */
  title: ReactNode;
  /** 제목 옆 뱃지 — 예: <Badge variant="neutral">기본 배송지</Badge> */
  badge?: ReactNode;
  /** 부가 설명 — 예: 수령인/연락처/주소 */
  description?: ReactNode;
  className?: string;
}

export function SelectableCard({
  name,
  value,
  selected,
  onSelect,
  disabled,
  title,
  badge,
  description,
  className,
}: SelectableCardProps) {
  const cls = ["cm-selectable-card"];
  if (selected) cls.push("cm-selectable-card--selected");
  if (disabled) cls.push("cm-selectable-card--disabled");
  if (className) cls.push(className);

  return (
    <label className={cls.join(" ")}>
      <input
        type="radio"
        className="cm-selectable-card__input"
        name={name}
        value={value}
        checked={selected}
        disabled={disabled}
        onChange={() => onSelect(value)}
      />
      <span className="cm-selectable-card__check" aria-hidden="true">
        <CheckIcon />
      </span>
      <span className="cm-selectable-card__content">
        <span className="cm-selectable-card__title">
          {title}
          {badge}
        </span>
        {description && <span className="cm-selectable-card__desc">{description}</span>}
      </span>
    </label>
  );
}
