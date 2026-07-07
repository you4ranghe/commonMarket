/**
 * StatusPanel — "아이콘 + 제목 + 설명 + 행동" 중앙 정렬 안내 패턴.
 * signup-login 시안 요청사항: 인증 안내/링크 만료/재설정 완료/빈 장바구니/조회 실패/
 * 주문 완료 상단부에서 변형 재사용.
 * 원형 아이콘 64px — tone별 배경/아이콘 색 (design-system 8.5장·cart 상태 표).
 */
import type { JSX, ReactNode } from "react";
import { CheckIcon, WarningIcon } from "./icons";

export type StatusPanelTone = "neutral" | "info" | "success" | "warning" | "error";

const DEFAULT_ICON: Partial<Record<StatusPanelTone, ReactNode>> = {
  success: <CheckIcon />,
  warning: <WarningIcon />,
  error: <WarningIcon />,
};

export interface StatusPanelProps {
  tone?: StatusPanelTone;
  /** 원형 안 아이콘 (기본: success=체크, warning/error=⚠, 그 외 없음) */
  icon?: ReactNode;
  title: ReactNode;
  /** 제목 헤딩 레벨 — 문서 구조에 맞게 지정 (기본 h2, 주문 완료는 1) */
  headingLevel?: 1 | 2 | 3;
  description?: ReactNode;
  /** 제목·설명 사이/아래 임의 콘텐츠 (예: 발송 대상 이메일, 주문번호 행) */
  children?: ReactNode;
  /** 버튼 영역 — 모바일 세로 스택, 768px~ 가로 */
  actions?: ReactNode;
  className?: string;
}

export function StatusPanel({
  tone = "neutral",
  icon,
  title,
  headingLevel = 2,
  description,
  children,
  actions,
  className,
}: StatusPanelProps) {
  const Heading = `h${headingLevel}` as keyof JSX.IntrinsicElements;
  const headingClass =
    headingLevel === 1 ? "cm-text-h1" : headingLevel === 3 ? "cm-text-h3" : "cm-text-h2";
  const resolvedIcon = icon ?? DEFAULT_ICON[tone];

  return (
    <section className={className ? `cm-status-panel ${className}` : "cm-status-panel"}>
      {resolvedIcon && (
        <span className={`cm-status-panel__icon cm-status-panel__icon--${tone}`} aria-hidden="true">
          {resolvedIcon}
        </span>
      )}
      <Heading className={`cm-status-panel__title ${headingClass}`}>{title}</Heading>
      {description && <p className="cm-status-panel__desc">{description}</p>}
      {children}
      {actions && <div className="cm-status-panel__actions">{actions}</div>}
    </section>
  );
}
