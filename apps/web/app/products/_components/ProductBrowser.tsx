"use client";

/**
 * 상품 목록 조립 (product-list.md) — U-3 컴포넌트를 목 데이터에 연결한다.
 *
 * 서버가 준 초기 페이지·카테고리·질의를 받아: 소분류 탭(CategoryTabs) / 대상 동물
 * 필터(FilterChip) / 정렬(SortDropdown) / 카드 그리드(ProductCard) / 더보기(LoadMoreButton)를
 * 조립한다. 필터·정렬·카테고리 전환은 URL 질의로 표현하고(5장 6항), 더보기는 서버 액션으로
 * 다음 페이지를 누적한다(무한 스크롤 아님 — 3장). 컴포넌트는 프레젠테이션 전용이라
 * 상태·네비게이션·페칭은 모두 여기서 처리한다. 레이아웃(그리드/툴바)만 인라인 스타일로 둔다.
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  Category,
  ProductListCard,
  ProductListPage,
  ProductListQuery,
  TargetAnimal,
} from "@common-market/core";
import {
  Button,
  CategoryTabs,
  FilterChip,
  LoadMoreButton,
  ProductCard,
  SortDropdown,
  StatusPanel,
  type CategoryTabItem,
  type SortOption,
} from "@common-market/ui";

import { hasActiveFilter, listHref } from "@/lib/list-query";
import { toCardProps } from "@/lib/view-helpers";
import { loadMoreProducts } from "../actions";

const SORT_OPTIONS: SortOption[] = [
  { value: "NEWEST", label: "신상품순" },
  { value: "PRICE_ASC", label: "낮은 가격순" },
  { value: "PRICE_DESC", label: "높은 가격순" },
];

const ANIMAL_FILTERS: { value: TargetAnimal; label: string }[] = [
  { value: "DOG", label: "강아지" },
  { value: "CAT", label: "고양이" },
  { value: "ALL", label: "공용" },
];

export interface ProductBrowserProps {
  initialPage: ProductListPage;
  categories: Category[];
  query: ProductListQuery;
}

/** 카테고리 전환 시 대상 동물·가격·정렬 필터는 유지, 커서만 초기화한다. */
function withCategory(query: ProductListQuery, categoryCode?: string): Partial<ProductListQuery> {
  return {
    categoryCode,
    targetAnimal: query.targetAnimal,
    sort: query.sort,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
  };
}

export function ProductBrowser({ initialPage, categories, query }: ProductBrowserProps) {
  const router = useRouter();
  const [items, setItems] = useState<ProductListCard[]>(initialPage.items);
  const [cursor, setCursor] = useState<string | null>(initialPage.nextCursor);
  const [loadingMore, setLoadingMore] = useState(false);

  const current = query.categoryCode
    ? categories.find((c) => c.code === query.categoryCode)
    : undefined;
  const top = current
    ? current.parentId
      ? categories.find((c) => c.id === current.parentId)
      : current
    : undefined;

  // 소분류 탭 — 대분류가 선택됐을 때만. "전체"는 대분류 자신으로 이동.
  const subTabs: CategoryTabItem[] = top
    ? [
        { value: top.code, label: "전체", href: listHref(withCategory(query, top.code)) },
        ...categories
          .filter((c) => c.parentId === top.id)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((c) => ({
            value: c.code,
            label: c.name,
            href: listHref(withCategory(query, c.code)),
          })),
      ]
    : [];

  const activeTabValue = current?.code ?? "";
  const filterActive = hasActiveFilter(query);

  const toggleAnimal = (animal: TargetAnimal) => {
    const next = query.targetAnimal === animal ? undefined : animal;
    router.push(listHref({ ...query, cursor: undefined, targetAnimal: next }));
  };

  const changeSort = (value: string) => {
    router.push(listHref({ ...query, cursor: undefined, sort: value as ProductListQuery["sort"] }));
  };

  const clearFilters = () => {
    router.push(listHref(withCategory(query, query.categoryCode)));
  };

  const onLoadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const next = await loadMoreProducts({ ...query, cursor });
      setItems((prev) => [...prev, ...next.items]);
      setCursor(next.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div>
      {subTabs.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <CategoryTabs
            items={subTabs}
            activeValue={activeTabValue}
            linkComponent={Link}
            ariaLabel={`${top?.name ?? ""} 소분류`}
          />
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8 }} role="group" aria-label="대상 동물 필터">
          {ANIMAL_FILTERS.map((f) => (
            <FilterChip
              key={f.value}
              variant="select"
              selected={query.targetAnimal === f.value}
              onClick={() => toggleAnimal(f.value)}
            >
              {f.label}
            </FilterChip>
          ))}
        </div>
        <SortDropdown options={SORT_OPTIONS} value={query.sort ?? "NEWEST"} onChange={changeSort} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <span className="cm-num" style={{ fontSize: 14, color: "var(--cm-color-text-secondary, #78716c)" }}>
          {filterActive ? "필터 결과 " : "전체 "}
          {initialPage.total}개
        </span>
        {query.targetAnimal && (
          <FilterChip variant="remove" onRemove={() => toggleAnimal(query.targetAnimal!)}>
            {ANIMAL_FILTERS.find((f) => f.value === query.targetAnimal)?.label ?? ""}
          </FilterChip>
        )}
        {filterActive && (
          <Button variant="tertiary" size="sm" onClick={clearFilters}>
            필터 초기화
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState query={query} filterActive={filterActive} onClear={clearFilters} />
      ) : (
        <ul
          style={{
            listStyle: "none",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: 16,
            padding: 0,
            margin: 0,
          }}
        >
          {items.map((card) => (
            <li key={card.productId}>
              <ProductCard {...toCardProps(card)} linkComponent={Link} />
            </li>
          ))}
        </ul>
      )}

      {cursor && (
        <div style={{ marginTop: 24 }}>
          <LoadMoreButton
            loadedCount={items.length}
            totalCount={initialPage.total}
            loading={loadingMore}
            onClick={onLoadMore}
          />
        </div>
      )}
    </div>
  );
}

function EmptyState({
  query,
  filterActive,
  onClear,
}: {
  query: ProductListQuery;
  filterActive: boolean;
  onClear: () => void;
}) {
  if (filterActive) {
    return (
      <StatusPanel
        tone="warning"
        title="조건에 맞는 상품이 없습니다"
        description="다른 조건으로 다시 찾아보세요."
        actions={
          <Button variant="secondary" onClick={onClear}>
            필터 초기화
          </Button>
        }
      />
    );
  }
  if (query.categoryCode) {
    return (
      <StatusPanel
        tone="neutral"
        title="아직 준비 중인 카테고리예요"
        description="다른 카테고리를 둘러보세요."
        actions={
          <Link className="cm-btn cm-btn--secondary" href="/products">
            전체 상품 보기
          </Link>
        }
      />
    );
  }
  return <StatusPanel tone="neutral" title="상품이 없습니다" />;
}
