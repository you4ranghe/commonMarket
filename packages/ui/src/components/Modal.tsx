"use client";

/**
 * Modal — design-system.md 8.2장 + order-payment 시안 요청사항.
 * - role="dialog" + aria-modal, 포커스 트랩, 열릴 때 패널로 포커스 이동, 닫히면 원위치 복원
 * - dismissible=true(기본): ESC·배경 클릭으로 onClose 호출
 * - dismissible=false: ESC·배경 클릭 무시 (차단형 — 결제류). 히스토리 뒤로가기 차단은
 *   라우터 의존이므로 개발이 앱 레벨에서 처리한다(README 연결 규약 참조).
 * - 버튼 순서 규칙(8.2장): footer에 [Tertiary 취소][Primary/Danger 확정] 우측 정렬로 전달.
 */
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  open: boolean;
  /** 닫기 요청 (ESC·배경 클릭·취소 버튼). dismissible=false면 ESC·배경에서 호출되지 않음 */
  onClose?: () => void;
  /** 제목 — aria-labelledby로 연결 */
  title: ReactNode;
  children?: ReactNode;
  /** 버튼 영역 — 우측 정렬 */
  footer?: ReactNode;
  /** false면 ESC·배경 클릭 차단 (기본 true) */
  dismissible?: boolean;
  /** 열릴 때 포커스할 요소 (기본: 패널 자체 — "안전한 행동이 기본 포커스" 필요 시 지정) */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  dismissible = true,
  initialFocusRef,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // 포커스 이동/복원 + 배경 스크롤 잠금
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const target = initialFocusRef?.current ?? panelRef.current;
    target?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, [open, initialFocusRef]);

  // ESC + Tab 포커스 트랩
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (dismissible) onClose?.();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  return (
    <div
      className="cm-modal-overlay"
      onMouseDown={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        className="cm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <h2 id={titleId} className="cm-modal__title">
          {title}
        </h2>
        {children && <div className="cm-modal__body">{children}</div>}
        {footer && <div className="cm-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}
