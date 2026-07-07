"use client";

/**
 * FormField / Input — design-system.md 4.1~4.3장 (폼 공통 패턴)
 *
 * FormField가 Context로 id·aria 연결을 내려주므로, 내부의 Input은 별도 배선 없이
 * label(htmlFor)·에러 메시지(aria-describedby)·aria-invalid가 자동 연결된다.
 * 검증 "시점"(blur 1차/제출 전체)은 개발이 error props 제어로 구현한다 — 여기엔 로직 없음.
 */
import {
  createContext,
  useContext,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { EyeIcon, EyeOffIcon, WarningIcon } from "./icons";

interface FieldContextValue {
  fieldId: string;
  messageId: string;
  invalid: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export interface FormFieldProps {
  /** 라벨 텍스트 */
  label: ReactNode;
  /** 필수 표시 * (text.error) */
  required?: boolean;
  /** 에러 메시지 — 있으면 헬프 텍스트를 "대체"하고 필드는 error 스타일 */
  error?: ReactNode;
  /** 헬프 텍스트 (caption) */
  help?: ReactNode;
  /** 필드 id를 직접 지정할 때 (기본: 자동 생성) */
  fieldId?: string;
  /** Input(또는 커스텀 필드) */
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  required,
  error,
  help,
  fieldId: fieldIdProp,
  children,
  className,
}: FormFieldProps) {
  const autoId = useId();
  const fieldId = fieldIdProp ?? `cm-field-${autoId}`;
  const messageId = `${fieldId}-message`;
  const invalid = error != null && error !== false && error !== "";

  return (
    <div className={className ? `cm-field ${className}` : "cm-field"}>
      <label className="cm-field__label" htmlFor={fieldId}>
        {label}
        {required && (
          <span className="cm-field__required" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>
      <FieldContext.Provider value={{ fieldId, messageId, invalid }}>
        {children}
      </FieldContext.Provider>
      <p
        id={messageId}
        className={invalid ? "cm-field__message cm-field__message--error" : "cm-field__message"}
      >
        {invalid ? (
          <>
            <span className="cm-badge__icon" aria-hidden="true">
              <WarningIcon />
            </span>
            {error}
          </>
        ) : (
          help
        )}
      </p>
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 에러 스타일 강제 — FormField error가 있으면 자동 적용되므로 보통 불필요 */
  invalid?: boolean;
  /** 필드 우측 내부 슬롯(아이콘 버튼 등, 44px 타깃) */
  trailing?: ReactNode;
}

export function Input({ invalid, trailing, className, id, ...rest }: InputProps) {
  const field = useContext(FieldContext);
  const isInvalid = invalid ?? field?.invalid ?? false;

  const cls = ["cm-input"];
  if (isInvalid) cls.push("cm-input--error");
  if (trailing) cls.push("cm-input--has-trailing");
  if (className) cls.push(className);

  const input = (
    <input
      id={id ?? field?.fieldId}
      className={cls.join(" ")}
      aria-invalid={isInvalid || undefined}
      aria-describedby={field?.messageId}
      {...rest}
    />
  );

  if (!trailing) return input;
  return (
    <div className="cm-input-wrap">
      {input}
      {trailing}
    </div>
  );
}

/**
 * PasswordInput — 마스킹 + 보기/숨기기 토글 (4.2장).
 * 표시 여부는 순수 뷰 상태이므로 내부 관리(비즈니스 로직 아님).
 */
export type PasswordInputProps = Omit<InputProps, "type" | "trailing">;

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          className="cm-input-wrap__trailing"
          aria-label={visible ? "비밀번호 숨기기" : "비밀번호 표시"}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}

/**
 * FormBanner — 폼 상단 서버/네트워크 에러 배너 (4.3장). role="alert".
 * 배너 위치로의 스크롤 이동은 개발이 ref로 처리.
 */
export interface FormBannerProps {
  tone?: "error" | "warning" | "info" | "success";
  children: ReactNode;
  /** 재시도 버튼 등 행동 영역 (Secondary sm 권장) */
  action?: ReactNode;
  className?: string;
}

export function FormBanner({ tone = "error", children, action, className }: FormBannerProps) {
  const cls = ["cm-form-banner", `cm-form-banner--${tone}`];
  if (className) cls.push(className);
  return (
    <div className={cls.join(" ")} role="alert">
      <span className="cm-badge__icon" aria-hidden="true">
        <WarningIcon />
      </span>
      <div className="cm-form-banner__body">
        {children}
        {action && <div className="cm-form-banner__action">{action}</div>}
      </div>
    </div>
  );
}
