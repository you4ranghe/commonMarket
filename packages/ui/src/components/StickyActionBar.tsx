/**
 * StickyActionBar — 모바일 하단 고정 바 (cart·order-payment 시안 공용, cart 요청사항).
 * 좌측 요약(총액 등) + 우측 행동 버튼. z-index sticky, safe-area 대응.
 * 노출 조건(모바일에서만 등)은 소비 측 레이아웃/미디어쿼리로 제어한다.
 */
import type { ReactNode } from "react";

export interface StickyActionBarProps {
  /** 좌측 요약 — 예: label "총 결제 예정 금액", value "30,800원" */
  summary?: {
    label: ReactNode;
    value: ReactNode;
  };
  /** 행동 버튼 (남은 폭을 채움) */
  children: ReactNode;
  className?: string;
}

export function StickyActionBar({ summary, children, className }: StickyActionBarProps) {
  return (
    <div className={className ? `cm-sticky-bar ${className}` : "cm-sticky-bar"}>
      {summary && (
        <div className="cm-sticky-bar__summary">
          <span className="cm-sticky-bar__summary-label">{summary.label}</span>
          <span className="cm-sticky-bar__summary-value cm-text-price cm-num">
            {summary.value}
          </span>
        </div>
      )}
      <div className="cm-sticky-bar__actions">{children}</div>
    </div>
  );
}
