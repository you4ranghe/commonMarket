/**
 * core 조회 타입 → @common-market/ui 컴포넌트 props 매핑 (프레젠테이션 전용).
 *
 * 도메인 계산(대표가·priceRange·품절·lowStock)은 core가 이미 끝냈고, 여기서는
 * enum 케이스 변환과 표기용 파생값(할인율)만 만든다 — 할인율은 정가/판매가에서
 * 유도되는 순수 표기 수치다(할인 정책 자체는 core가 소유).
 */

import type { ProductListCard, TargetAnimal } from "@common-market/core";
import type { ProductCardAnimal } from "@common-market/ui";

/** core 대상 동물 enum(DOG/CAT/ALL) → 뱃지 variant(dog/cat/all). */
export function animalBadge(animal: TargetAnimal): ProductCardAnimal {
  switch (animal) {
    case "DOG":
      return "dog";
    case "CAT":
      return "cat";
    default:
      return "all";
  }
}

/** 정가 대비 할인율(%) — 정가가 판매가보다 클 때만. 표기 전용. */
export function discountRate(price: number, originalPrice: number | null): number | undefined {
  if (originalPrice == null || originalPrice <= price) return undefined;
  return Math.round((1 - price / originalPrice) * 100);
}

/** ProductListCard → ProductCard props (linkComponent/href는 소비 측에서 주입). */
export function toCardProps(card: ProductListCard) {
  return {
    href: `/products/${card.productId}`,
    thumbnailUrl: card.thumbnailUrl || undefined,
    name: card.name,
    animal: animalBadge(card.targetAnimal),
    price: card.price,
    priceRange: card.priceRange,
    originalPrice: card.originalPrice ?? undefined,
    discountRate: discountRate(card.price, card.originalPrice),
    soldOut: card.soldOut,
  };
}
