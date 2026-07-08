/**
 * 내부 아이콘 (인라인 SVG, currentColor) — 소유: publisher
 * 뱃지 아이콘 12px, 상태 전달은 항상 텍스트 병행(design-system 6장) — 모두 aria-hidden.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps): IconProps {
  return {
    width: "1em",
    height: "1em",
    viewBox: "0 0 16 16",
    fill: "none",
    "aria-hidden": true,
    focusable: false,
    ...props,
  };
}

/** 발자국 — 강아지/고양이 뱃지 (design-system 6장: 이모지 대체 가능) */
export function PawIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="4.2" cy="6" r="1.7" fill="currentColor" />
      <circle cx="11.8" cy="6" r="1.7" fill="currentColor" />
      <circle cx="6.6" cy="3.6" r="1.7" fill="currentColor" />
      <circle cx="9.4" cy="3.6" r="1.7" fill="currentColor" />
      <path
        d="M8 7.2c-2.3 0-4.2 1.9-4.2 3.8 0 1.2.9 2 2.1 2 .8 0 1.4-.4 2.1-.4s1.3.4 2.1.4c1.2 0 2.1-.8 2.1-2 0-1.9-1.9-3.8-4.2-3.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** 주의 삼각형 — 가격 변동·반품 제한 뱃지, 경고 배너 */
export function WarningIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M8 1.8 15 13.6H1L8 1.8Z"
        fill="currentColor"
        opacity="0.15"
      />
      <path
        d="M8 1.8 15 13.6H1L8 1.8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8 6v3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11.6" r="0.9" fill="currentColor" />
    </svg>
  );
}

/** 체크 — 체크박스·SelectableCard·성공 상태 */
export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M3.2 8.4 6.6 11.8 12.8 4.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 닫기(×) — 모달·장바구니 행 삭제 */
export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M4 4l8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** 눈(보기) — 비밀번호 표시 토글 */
export function EyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M1.8 8S4.2 3.8 8 3.8 14.2 8 14.2 8 11.8 12.2 8 12.2 1.8 8 1.8 8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** 아래 화살표(▾) — 드롭다운(정렬·옵션 선택) 트리거 */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 눈 가림(숨기기) — 비밀번호 숨김 토글 */
export function EyeOffIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M1.8 8S4.2 3.8 8 3.8 14.2 8 14.2 8 11.8 12.2 8 12.2 1.8 8 1.8 8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M2.5 13.5 13.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
