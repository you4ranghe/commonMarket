"use client";

/**
 * InfoTabs — 상품 상세 정보 탭 바 + 패널 (product-detail 시안).
 * 활성 탭 text.primary semibold + 하단 2px action.primary, 비활성 text.secondary. 모바일 가로 스크롤.
 * 리뷰(P1) 등 미노출 탭은 소비 측에서 tabs에 넣지 않는다(자리 예약 불요).
 *
 * 접근성: role="tablist"/"tab"/"tabpanel" 배선, 좌우 화살표 이동(WAI-ARIA 탭 패턴).
 * 활성 탭은 controlled(activeId/onTabChange) 또는 내부 상태(defaultActiveId) 둘 다 지원.
 * 탭 콘텐츠는 content(ReactNode) 슬롯 — 하드코딩 없이 소비 측이 주입.
 */
import type { KeyboardEvent, ReactNode } from "react";
import { useId, useRef, useState } from "react";

export interface InfoTab {
  id: string;
  label: string;
  content: ReactNode;
}

export interface InfoTabsProps {
  tabs: InfoTab[];
  /** controlled 활성 탭 id */
  activeId?: string;
  onTabChange?: (id: string) => void;
  /** uncontrolled 초기 활성 탭(기본: 첫 탭) */
  defaultActiveId?: string;
  /** 탭 목록 접근성 라벨(기본 "상품 정보") */
  ariaLabel?: string;
  className?: string;
}

export function InfoTabs({
  tabs,
  activeId,
  onTabChange,
  defaultActiveId,
  ariaLabel = "상품 정보",
  className,
}: InfoTabsProps) {
  const baseId = useId();
  const [internalId, setInternalId] = useState(defaultActiveId ?? tabs[0]?.id);
  const active = activeId ?? internalId;
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = (id: string) => {
    if (activeId == null) setInternalId(id);
    onTabChange?.(id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    const nextTab = next >= 0 ? tabs[next] : undefined;
    if (nextTab) {
      e.preventDefault();
      select(nextTab.id);
      btnRefs.current[nextTab.id]?.focus();
    }
  };

  const activeTab = tabs.find((t) => t.id === active);
  const cls = className ? `cm-info-tabs ${className}` : "cm-info-tabs";

  return (
    <div className={cls}>
      <div className="cm-info-tabs__bar" role="tablist" aria-label={ariaLabel}>
        {tabs.map((tab, i) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              className={isActive ? "cm-info-tabs__tab cm-info-tabs__tab--active" : "cm-info-tabs__tab"}
              onClick={() => select(tab.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab && (
        <div
          className="cm-info-tabs__panel"
          role="tabpanel"
          id={`${baseId}-panel-${activeTab.id}`}
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
          tabIndex={0}
        >
          {activeTab.content}
        </div>
      )}
    </div>
  );
}
