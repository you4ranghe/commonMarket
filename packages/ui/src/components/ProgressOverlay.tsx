"use client";

/**
 * ProgressOverlay — 결제 진행/확인 오버레이 (design-system.md 8.4장, order-payment 시안).
 * 전체 화면 차단: ESC·클릭 모두 무시. role="dialog" + aria-busy.
 * 문구 교체로 "결제 진행 중" / "결제 확인 중" 상태를 표현한다.
 * 히스토리 뒤로가기 차단은 라우터 의존 — 개발이 앱 레벨에서 처리 (README 연결 규약).
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Spinner } from "./Spinner";

export interface ProgressOverlayProps {
  open: boolean;
  /** 예: "결제 진행 중입니다" / "결제 결과를 확인하고 있습니다" */
  title: ReactNode;
  /** 예: "창을 닫지 말고 잠시만 기다려 주세요" */
  description?: ReactNode;
}

export function ProgressOverlay({ open, title, description }: ProgressOverlayProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // 포커스를 카드에 고정 (Tab 이탈 차단), ESC 무시, 배경 스크롤 잠금
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cardRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key === "Tab") {
        e.preventDefault();
        cardRef.current?.focus();
      }
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="cm-progress-overlay">
      <div
        ref={cardRef}
        className="cm-progress-overlay__card"
        role="dialog"
        aria-modal="true"
        aria-busy="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <Spinner size="lg" />
        <h2 id={titleId} className="cm-progress-overlay__title">
          {title}
        </h2>
        {description && <p className="cm-progress-overlay__desc">{description}</p>}
      </div>
    </div>
  );
}
