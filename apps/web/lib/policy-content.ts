/**
 * 배송·반품 안내 표시 콘텐츠 — product-detail.md 4장 6항의 "공통 블록".
 *
 * 정책 원본은 `docs/planning/policies/`(배송 제2·3조, 반품 제1·2·4조). 화면은 인용만 한다.
 * 배송비 수치는 core `DEFAULT_SHIPPING_CONFIG` 단일 출처에서 파생하고(하드코딩 금지),
 * 표준 문구는 반품 제4조 4항을 그대로 옮긴다(문구 수정은 정책 개정으로만 — 4장 6항).
 *
 * Phase 3: 이 모듈은 DB PolicySetting/CMS 로더로 교체한다(정책 개정 시 배포 없이 갱신).
 */

import { DEFAULT_SHIPPING_CONFIG } from "@common-market/core";
import { formatPrice } from "@common-market/ui";

const cfg = DEFAULT_SHIPPING_CONFIG;

/** 배송비 표(배송 제3조) — 값은 core 설정에서 파생. SpecTable rows로 소비. */
export const SHIPPING_FEE_ROWS: { label: string; value: string }[] = [
  { label: "기본 배송비", value: `${formatPrice(cfg.baseFee)} (전국 동일)` },
  {
    label: "무료배송",
    value: `${formatPrice(cfg.freeShippingThreshold)} 이상 구매 시 기본 배송비 무료`,
  },
  { label: "제주", value: `기본 배송비 + ${formatPrice(cfg.regionSurcharge.JEJU)}` },
  { label: "도서산간", value: `기본 배송비 + ${formatPrice(cfg.regionSurcharge.ISLAND)}` },
  { label: "배송 기간", value: "결제 완료 후 2~5영업일 (배송 제2조 2항)" },
];

/** 반품 기간·조건 요약(반품 제1·2조). */
export const RETURN_SUMMARY =
  "상품 수령 후 7일 이내 반품 신청이 가능합니다(반품 제1조). 단순 변심 반품 시 왕복 배송비는 고객 부담이며, 아래 위생·미용용품 등은 개봉 시 반품이 제한됩니다(반품 제2조 5항).";

/** 배송비 소급 공제 표준 문구 — 반품 제4조 4항 원문 그대로(product-detail.md 4장 6항). */
export const RETURN_DEDUCTION_NOTICE =
  "무료배송으로 받으신 주문을 단순 변심으로 반품하실 경우, 최초 배송비 3,000원과 회수비 3,000원이 환불금에서 공제됩니다. 일부 상품만 반품하여 남은 주문 금액이 30,000원 미만이 되는 경우에도 기본 배송비 3,000원이 공제됩니다.";

/** 반품 제한 고지(반품 제2조 5항) — returnRestricted 상품에만 노출. */
export const RETURN_RESTRICTED_NOTICE =
  "위생·미용용품은 개봉 시 반품이 제한됩니다.";
