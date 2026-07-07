/** 인라인 스피너 — 버튼 loading·스테퍼 행 로딩·결제 오버레이 공용 (design-system 3.2/4.5/8.4장) */
export interface SpinnerProps {
  /** lg = 32px, 결제 오버레이용 (색: action.secondary) */
  size?: "md" | "lg";
  /** 스크린리더 라벨. 장식용(버튼 loading 등 텍스트 병행 시)은 생략 → aria-hidden */
  label?: string;
}

export function Spinner({ size = "md", label }: SpinnerProps) {
  return (
    <span
      className={`cm-spinner${size === "lg" ? " cm-spinner--lg" : ""}`}
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
