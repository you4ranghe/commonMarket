"use client";

/**
 * ImageGallery — 상품 상세 이미지 영역 (product-detail 시안).
 * 대표 이미지 1:1(radius.md) + 썸네일 캐러셀(64px, radius.sm, 가로 스크롤).
 * 선택 썸네일 2px action.primary 테두리. 로드 실패 시 발자국 플레이스홀더(product-list와 공통).
 *
 * 선택 상태는 순수 뷰 상태(내부 관리). 필요 시 selectedIndex/onSelect로 controlled 사용 가능.
 * 썸네일은 실제 버튼(키보드 포커스·Enter 선택), 대표 이미지에 선택 인덱스 반영.
 */
import type { KeyboardEvent } from "react";
import { useState } from "react";
import { PawIcon } from "./icons";

export interface GalleryImage {
  url: string;
  alt?: string;
}

export interface ImageGalleryProps {
  images: GalleryImage[];
  /** controlled 선택 인덱스(미지정 시 내부 상태) */
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** 상품명 — 대체 텍스트 기본값 생성에 사용 */
  productName?: string;
  className?: string;
}

export function ImageGallery({
  images,
  selectedIndex,
  onSelect,
  productName,
  className,
}: ImageGalleryProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const active = selectedIndex ?? internalIndex;

  const select = (index: number) => {
    if (selectedIndex == null) setInternalIndex(index);
    onSelect?.(index);
  };

  const onThumbKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      select(Math.min(index + 1, images.length - 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      select(Math.max(index - 1, 0));
    }
  };

  const cls = className ? `cm-gallery ${className}` : "cm-gallery";
  const current = images[active];
  const altBase = productName ?? "상품";

  return (
    <div className={cls}>
      <div className="cm-gallery__main">
        {!current || failed[active] ? (
          <span className="cm-thumb-placeholder" aria-hidden="true">
            <PawIcon />
          </span>
        ) : (
          <img
            src={current.url}
            alt={current.alt ?? `${altBase} 이미지 ${active + 1}`}
            onError={() => setFailed((f) => ({ ...f, [active]: true }))}
          />
        )}
      </div>

      {images.length > 1 && (
        <ul className="cm-gallery__thumbs" aria-label={`${altBase} 이미지 목록`}>
          {images.map((img, i) => {
            const thumbCls =
              i === active ? "cm-gallery__thumb cm-gallery__thumb--active" : "cm-gallery__thumb";
            return (
              <li key={i}>
                <button
                  type="button"
                  className={thumbCls}
                  aria-label={`${altBase} 이미지 ${i + 1} 보기`}
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => select(i)}
                  onKeyDown={(e) => onThumbKeyDown(e, i)}
                >
                  {failed[i] ? (
                    <span className="cm-thumb-placeholder" aria-hidden="true">
                      <PawIcon />
                    </span>
                  ) : (
                    <img
                      src={img.url}
                      alt=""
                      loading="lazy"
                      onError={() => setFailed((f) => ({ ...f, [i]: true }))}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
