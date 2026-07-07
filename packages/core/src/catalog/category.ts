/**
 * 카테고리 — `docs/planning/specs/product-attributes.md` 2장.
 * 대분류 > 소분류 2단계로 시작. 트리는 관리자 데이터로 관리한다(코드 하드코딩 금지).
 * 사료·간식 진출(E9-4) 시 데이터 추가만으로 대응한다.
 */

export interface Category {
  id: string;
  /** 안정 식별자 (예: "toys", "living") — URL·속성 바인딩에 사용 */
  code: string;
  name: string;
  /** null이면 대분류 */
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
}

/** 상품은 소분류(리프) 1개에 소속된다 (2장). */
export function canAssignProduct(category: Category, hasChildren: boolean): boolean {
  return category.isActive && !hasChildren;
}
