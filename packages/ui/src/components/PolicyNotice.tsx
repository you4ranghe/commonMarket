/**
 * PolicyNotice — 정책 고지 배너 (product-detail 반품 제한 배너 + 주문서 공용).
 * feedback.{tone}Bg/Text, radius.sm, 패딩 spacing.3 spacing.4, ⚠ 아이콘 + 텍스트 병행.
 * 예: "위생·미용용품은 개봉 시 반품이 제한됩니다" + TextLink "자세히"(반품 정책, 새 탭).
 *
 * 정적 고지(정책 데이터 참조) — role="alert" 아님(동적 경보가 아니라 상시 안내).
 * 배너 문구·링크는 소비 측이 정책 데이터로 주입(하드코딩 금지 — product-detail 요청사항).
 * info 톤은 배송비 소급 공제 표준 문구(반품 제4조 4항) 강조 박스로도 재사용.
 */
import type { ReactNode } from "react";
import { WarningIcon } from "./icons";

export type PolicyNoticeTone = "warning" | "info" | "error";

export interface PolicyNoticeProps {
  tone?: PolicyNoticeTone;
  /** 본문 문구(정책 원문 인용) */
  children: ReactNode;
  /** 우측/하단 링크 등 부가 행동 — 예: <TextLink href=... target="_blank">자세히</TextLink> */
  action?: ReactNode;
  /** 아이콘 숨김(info 강조 박스 등) */
  hideIcon?: boolean;
  className?: string;
}

export function PolicyNotice({
  tone = "warning",
  children,
  action,
  hideIcon = false,
  className,
}: PolicyNoticeProps) {
  const cls = ["cm-policy-notice", `cm-policy-notice--${tone}`];
  if (className) cls.push(className);
  const showIcon = !hideIcon && tone !== "info";

  return (
    <div className={cls.join(" ")}>
      {showIcon && (
        <span className="cm-policy-notice__icon" aria-hidden="true">
          <WarningIcon />
        </span>
      )}
      <div className="cm-policy-notice__body">
        <span className="cm-policy-notice__text">{children}</span>
        {action && <span className="cm-policy-notice__action">{action}</span>}
      </div>
    </div>
  );
}
