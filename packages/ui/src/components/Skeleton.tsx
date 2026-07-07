/**
 * Skeleton — design-system.md 8.3장. bg.skeleton + 1.2s 펄스.
 * 페이지 로딩 스피너 금지 — 실제 레이아웃과 동일 골격을 구성해 사용한다.
 */
import type { CSSProperties } from "react";

export interface SkeletonProps {
  variant?: "rect" | "text" | "circle";
  /** CSS 길이 (예: "5rem", "100%"). rect/circle에서 사용 */
  width?: string;
  height?: string;
  className?: string;
}

export function Skeleton({ variant = "rect", width, height, className }: SkeletonProps) {
  const cls = ["cm-skeleton"];
  if (variant === "circle") cls.push("cm-skeleton--circle");
  if (variant === "text") cls.push("cm-skeleton--text");
  if (className) cls.push(className);
  const style: CSSProperties = {};
  if (width) style.width = width;
  if (height) style.height = height;
  return <span className={cls.join(" ")} style={style} aria-hidden="true" />;
}

export interface SkeletonTextProps {
  /** 줄 수 (기본 2) — 마지막 줄은 60% 폭 */
  lines?: number;
  className?: string;
}

export function SkeletonText({ lines = 2, className }: SkeletonTextProps) {
  return (
    <span
      className={className ? `cm-skeleton-text ${className}` : "cm-skeleton-text"}
      aria-hidden="true"
    >
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" />
      ))}
    </span>
  );
}
