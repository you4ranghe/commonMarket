"use client";

/**
 * QuantityStepper — design-system.md 4.5장.
 * 완전 controlled: 값 검증·범위 보정·재고 반영은 개발이 핸들러에서 처리.
 * - onDecrement/onIncrement: −/+ 클릭
 * - onInputChange: 직접 입력(raw 문자열 그대로 전달 — 빈 값 포함)
 * - onInputBlur: blur 시 범위 보정 트리거용
 * loading이면 스테퍼 전체 disabled + 값 자리 인라인 스피너 (행 단위 로딩, cart 4장).
 */
export interface QuantityStepperProps {
  value: number;
  /** 기본 1 */
  min?: number;
  /** 기본 99 (또는 재고) */
  max?: number;
  disabled?: boolean;
  /** 변경 처리 중 (행 단위 로딩) */
  loading?: boolean;
  /** 그룹 aria-label — 기본 "수량 선택" */
  label?: string;
  onDecrement?: () => void;
  onIncrement?: () => void;
  onInputChange?: (raw: string) => void;
  onInputBlur?: (raw: string) => void;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  disabled = false,
  loading = false,
  label = "수량 선택",
  onDecrement,
  onIncrement,
  onInputChange,
  onInputBlur,
}: QuantityStepperProps) {
  const allDisabled = disabled || loading;
  return (
    <div className="cm-stepper" role="group" aria-label={label} aria-busy={loading || undefined}>
      <button
        type="button"
        className="cm-stepper__btn"
        aria-label="수량 줄이기"
        disabled={allDisabled || value <= min}
        onClick={onDecrement}
      >
        −
      </button>
      {loading ? (
        <span className="cm-stepper__loading">
          <span className="cm-spinner" aria-hidden="true" />
          <span className="cm-visually-hidden">수량 변경 중</span>
        </span>
      ) : (
        <input
          className="cm-stepper__input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          aria-label="수량"
          disabled={allDisabled}
          onChange={(e) => onInputChange?.(e.currentTarget.value)}
          onBlur={(e) => onInputBlur?.(e.currentTarget.value)}
        />
      )}
      <button
        type="button"
        className="cm-stepper__btn"
        aria-label="수량 늘리기"
        disabled={allDisabled || value >= max}
        onClick={onIncrement}
      >
        +
      </button>
    </div>
  );
}
