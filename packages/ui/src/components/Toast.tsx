"use client";

/**
 * Toast — design-system.md 8.1장.
 * 자동 소멸 타이밍(3초, undo 포함 5초)·큐 관리는 개발이 마운트/언마운트로 제어.
 * ToastRegion 안에 Toast를 렌더하면 모바일 하단 중앙/데스크톱 우하단에 배치된다.
 */
import type { ReactNode } from "react";

export interface ToastRegionProps {
  children: ReactNode;
}

/** 토스트 배치 컨테이너 — 앱 루트에 1개 두고 그 안에 Toast를 렌더 */
export function ToastRegion({ children }: ToastRegionProps) {
  return (
    <div className="cm-toast-region" aria-live="polite" aria-atomic="false">
      {children}
    </div>
  );
}

export interface ToastProps {
  /** 메시지 본문 */
  children: ReactNode;
  /** 행동 링크 라벨 (예: "장바구니 보기", "실행 취소") */
  actionLabel?: string;
  onAction?: () => void;
}

export function Toast({ children, actionLabel, onAction }: ToastProps) {
  return (
    <div className="cm-toast" role="status">
      <span>{children}</span>
      {actionLabel && (
        <button type="button" className="cm-toast__action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
