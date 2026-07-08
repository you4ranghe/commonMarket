/**
 * Badge — design-system.md 6장 (배지/태그/상태 라벨).
 * 색 단독 전달 금지: 텍스트 병행 필수. 기본 라벨은 variant별 제공, children으로 교체 가능.
 */
import type { ReactNode } from "react";
import { PawIcon, WarningIcon } from "./icons";

export type BadgeVariant =
  | "dog"
  | "cat"
  | "all"
  | "soldout"
  | "stopped"
  | "priceChanged"
  | "freeShipping"
  | "returnRestricted"
  | "lowStock"
  | "neutral";

const DEFAULT_LABEL: Record<BadgeVariant, string> = {
  dog: "강아지",
  cat: "고양이",
  all: "공용",
  soldout: "품절",
  stopped: "판매 중지",
  priceChanged: "가격 변경",
  freeShipping: "무료배송",
  returnRestricted: "반품 제한",
  lowStock: "품절 임박",
  neutral: "",
};

/** variant별 아이콘 (6장 표: 강아지/고양이=발자국, 가격 변동·반품 제한=⚠) */
const ICON: Partial<Record<BadgeVariant, ReactNode>> = {
  dog: <PawIcon />,
  cat: <PawIcon />,
  priceChanged: <WarningIcon />,
  returnRestricted: <WarningIcon />,
};

const CLASS: Record<BadgeVariant, string> = {
  dog: "cm-badge--dog",
  cat: "cm-badge--cat",
  all: "cm-badge--all",
  soldout: "cm-badge--soldout",
  stopped: "cm-badge--stopped",
  priceChanged: "cm-badge--price-changed",
  freeShipping: "cm-badge--free-shipping",
  returnRestricted: "cm-badge--return-restricted",
  lowStock: "cm-badge--low-stock",
  neutral: "cm-badge--neutral",
};

export interface BadgeProps {
  variant: BadgeVariant;
  /** 라벨 텍스트 교체 (기본: variant별 한국어 라벨) */
  children?: ReactNode;
  /** 아이콘 숨김 */
  hideIcon?: boolean;
  className?: string;
}

export function Badge({ variant, children, hideIcon, className }: BadgeProps) {
  const icon = hideIcon ? undefined : ICON[variant];
  const cls = ["cm-badge", CLASS[variant]];
  if (className) cls.push(className);
  return (
    <span className={cls.join(" ")}>
      {icon && (
        <span className="cm-badge__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children ?? DEFAULT_LABEL[variant]}
    </span>
  );
}
