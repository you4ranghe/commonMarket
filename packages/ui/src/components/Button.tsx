"use client";

/**
 * Button — design-system.md 3장 (위계·상태)
 * 프레젠테이션 전용: onClick 등 이벤트는 표준 button props로 위임.
 */
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 위계 — Primary는 화면당 1개 원칙 (3.1장) */
  variant?: ButtonVariant;
  /** 높이 sm 36 / md 44 / lg 52 (주요 CTA는 lg) */
  size?: ButtonSize;
  /** 전체 폭 */
  fullWidth?: boolean;
  /**
   * 로딩: 텍스트를 스피너로 교체 + disabled 동작(중복 제출 방지, 3.2장).
   * 버튼 너비는 유지된다(레이아웃 점프 금지).
   */
  loading?: boolean;
  /** 아이콘 전용 버튼(44px 정사각) — aria-label 필수 */
  iconOnly?: boolean;
  children: ReactNode;
}

function buttonClassName(opts: {
  variant: ButtonVariant;
  size: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  iconOnly?: boolean;
  className?: string;
}): string {
  const cls = ["cm-btn", `cm-btn--${opts.variant}`];
  if (opts.size !== "md") cls.push(`cm-btn--${opts.size}`);
  if (opts.fullWidth) cls.push("cm-btn--full");
  if (opts.loading) cls.push("cm-btn--loading");
  if (opts.iconOnly) cls.push("cm-btn--icon");
  if (opts.className) cls.push(opts.className);
  return cls.join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  loading = false,
  iconOnly,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, loading, iconOnly, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className="cm-btn__label">{children}</span>
      {loading && (
        <span className="cm-btn__spinner">
          <Spinner />
        </span>
      )}
    </button>
  );
}

/**
 * TextLink — 문장 내 이동 (3.1장). href가 있으면 <a>, 없으면 링크 모양 <button>.
 * 라우팅 Link 컴포넌트가 필요하면 className="cm-textlink"를 직접 부여해도 된다.
 */
export interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode;
}

export function TextLink({ href, children, className, onClick, ...rest }: TextLinkProps) {
  const cls = className ? `cm-textlink ${className}` : "cm-textlink";
  if (href !== undefined) {
    return (
      <a href={href} className={cls} onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick as never}>
      {children}
    </button>
  );
}
