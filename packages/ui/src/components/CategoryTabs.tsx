"use client";

/**
 * CategoryTabs — 소분류 탭 (product-list 시안 + design-system 10.1장).
 *
 * 설계 판단(디자이너 위임 사항): FilterChip과 CSS(칩 형태)는 공유하되 별도 컴포넌트로 둔다.
 * 이유 — 소분류 탭은 "카테고리 이동(단일 선택 내비게이션)"이고 FilterChip은 "필터 토글/제거"로
 * 상호작용·시맨틱이 다르다. 탭은 링크(aria-current)로, 칩은 버튼(aria-pressed)으로 표현한다.
 *
 * 라우팅: 각 탭에 href가 있으면 링크로 렌더(linkComponent 주입 가능, 기본 "a").
 * href가 없으면 버튼으로 렌더하고 onSelect(value)로 위임한다.
 * "전체" 탭은 소비 측에서 목록 맨 앞에 배치한다.
 */
import type { ElementType } from "react";

export interface CategoryTabItem {
  value: string;
  label: string;
  /** 링크형일 때 이동 URL */
  href?: string;
}

export interface CategoryTabsProps {
  items: CategoryTabItem[];
  /** 현재 선택된 소분류 value */
  activeValue: string;
  /** 버튼형(href 없음)일 때 선택 위임 */
  onSelect?: (value: string) => void;
  /** 링크형일 때 라우팅 컴포넌트(기본 "a") */
  linkComponent?: ElementType;
  /** 접근성 라벨 — 예: "리빙 소분류" */
  ariaLabel?: string;
  className?: string;
}

export function CategoryTabs({
  items,
  activeValue,
  onSelect,
  linkComponent,
  ariaLabel = "소분류",
  className,
}: CategoryTabsProps) {
  const Link: ElementType = linkComponent ?? "a";
  const cls = className ? `cm-cat-tabs ${className}` : "cm-cat-tabs";

  return (
    <nav className={cls} aria-label={ariaLabel}>
      <ul className="cm-cat-tabs__list">
        {items.map((item) => {
          const active = item.value === activeValue;
          const chipCls = active ? "cm-chip cm-chip--active" : "cm-chip";
          if (item.href !== undefined) {
            return (
              <li key={item.value}>
                <Link
                  className={chipCls}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="cm-chip__label">{item.label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.value}>
              <button
                type="button"
                className={chipCls}
                aria-pressed={active}
                onClick={() => onSelect?.(item.value)}
              >
                <span className="cm-chip__label">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
