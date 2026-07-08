"use client";

/**
 * LoadMoreButton — 더보기 페이지네이션 (product-list 시안 + design-system 10.4장).
 * Secondary md, 폭 240px. 무한 스크롤 금지(푸터 접근성).
 *
 * - loadedCount / totalCount 병기 → "상품 더보기 (24/57)".
 *   단 전체 수(totalCount) 표기는 P-6 결정으로 P1이므로 선택적 — 없으면 "상품 더보기".
 * - loading: 스피너 + disabled(Button 3.2장 공통 규칙). 전부 로드되면 소비 측에서 버튼 자체를 제거.
 */
import { Button } from "./Button";

export interface LoadMoreButtonProps {
  /** 현재까지 로드된 개수 */
  loadedCount?: number;
  /** 전체 개수(선택 — P1). 있으면 "(로드/전체)" 병기 */
  totalCount?: number;
  loading?: boolean;
  onClick?: () => void;
  /** 라벨 텍스트(기본 "상품 더보기") */
  label?: string;
  className?: string;
}

export function LoadMoreButton({
  loadedCount,
  totalCount,
  loading = false,
  onClick,
  label = "상품 더보기",
  className,
}: LoadMoreButtonProps) {
  const showCount = loadedCount != null && totalCount != null;
  return (
    <div className={className ? `cm-load-more ${className}` : "cm-load-more"}>
      <Button
        variant="secondary"
        size="md"
        loading={loading}
        onClick={onClick}
        className="cm-load-more__btn"
      >
        {label}
        {showCount && (
          <span className="cm-load-more__count cm-num">
            {" "}
            ({loadedCount}/{totalCount})
          </span>
        )}
      </Button>
    </div>
  );
}
