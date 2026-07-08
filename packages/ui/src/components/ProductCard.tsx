"use client";

/**
 * ProductCard — 상품 목록 카드 (product-list 시안 + design-system 5장).
 * 표기 우선순위: ① 대상 동물 뱃지 ② 상품명(2줄 말줄임) ③ 판매가 ④ 정가·할인율.
 *
 * 프레젠테이션 전용: 데이터는 props, 이동은 href/linkComponent로 위임.
 * - 품절(soldOut): 썸네일 위 오버레이 + [품절] 라벨, 텍스트 강등. **클릭은 계속 가능**(상세 진입 허용).
 * - priceRange=true: 최저가 기준 "12,900원~" 물결 표기(대표 variant 최저가, 5장 규칙).
 * - 썸네일 로드 실패: bg.surfaceAlt + 발자국 아이콘 플레이스홀더(product-detail와 공통).
 *
 * 라우팅: 기본 <a href>. Next.js <Link>를 쓰려면 linkComponent에 Link를 주입한다
 * (예: <ProductCard linkComponent={Link} href={`/products/${id}`} ... />).
 */
import type { AnchorHTMLAttributes, ElementType } from "react";
import { useState } from "react";
import { Badge } from "./Badge";
import { PawIcon } from "./icons";
import { formatPrice } from "../utils/format";

export type ProductCardAnimal = "dog" | "cat" | "all";

export interface ProductCardProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
  /** 상세 이동 URL */
  href?: string;
  /** 라우팅 컴포넌트 주입(기본 "a") — Next.js Link 등 */
  linkComponent?: ElementType;
  thumbnailUrl?: string;
  /** 썸네일 대체 텍스트(기본: 상품명) */
  thumbnailAlt?: string;
  name: string;
  /** 대상 동물 뱃지 */
  animal?: ProductCardAnimal;
  /** 판매가(대표 variant 기준) */
  price: number;
  /** variant별 가격 상이 → "12,900원~" 물결 표기 */
  priceRange?: boolean;
  /** 정가(할인 존재 시) — 취소선 표기 */
  originalPrice?: number;
  /** 할인율(%) — 정가 존재 시 표기. 미지정 시 price/originalPrice로 계산하지 않음(표기 전용) */
  discountRate?: number;
  /** 품절 — 오버레이 + 텍스트 강등, 클릭은 유지 */
  soldOut?: boolean;
  className?: string;
}

export function ProductCard({
  href,
  linkComponent,
  thumbnailUrl,
  thumbnailAlt,
  name,
  animal,
  price,
  priceRange = false,
  originalPrice,
  discountRate,
  soldOut = false,
  className,
  ...rest
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const Root: ElementType = linkComponent ?? "a";
  const showPlaceholder = !thumbnailUrl || imgError;

  const cls = ["cm-product-card"];
  if (soldOut) cls.push("cm-product-card--soldout");
  if (className) cls.push(className);

  return (
    <Root className={cls.join(" ")} href={href} {...rest}>
      <div className="cm-product-card__thumb">
        {showPlaceholder ? (
          <span className="cm-thumb-placeholder" aria-hidden="true">
            <PawIcon />
          </span>
        ) : (
          <img
            src={thumbnailUrl}
            alt={thumbnailAlt ?? name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
        {soldOut && (
          <span className="cm-product-card__overlay">
            <span className="cm-badge cm-badge--soldout">품절</span>
          </span>
        )}
      </div>

      <div className="cm-product-card__body">
        {animal && (
          <div className="cm-product-card__badges">
            <Badge variant={animal} />
          </div>
        )}
        <p className="cm-product-card__name">{name}</p>
        <div className="cm-product-card__price-row">
          <span className="cm-product-card__price cm-text-price cm-num">
            {formatPrice(price)}
            {priceRange && <span aria-hidden="true">~</span>}
            {priceRange && <span className="cm-visually-hidden">부터</span>}
          </span>
        </div>
        {originalPrice != null && (
          <div className="cm-product-card__discount cm-num">
            <span className="cm-price-original">{formatPrice(originalPrice)}</span>
            {discountRate != null && (
              <span className="cm-product-card__rate">{discountRate}%</span>
            )}
          </div>
        )}
      </div>
    </Root>
  );
}
