/**
 * 환불 금액 산정 — `docs/planning/policies/refund.md` 환불 제4조,
 * `docs/planning/policies/return-exchange.md` 반품 제4조.
 *
 * 핵심 규칙 — 공제 여부는 **귀책 구분(faultParty)** 이 결정한다:
 * - 고객 귀책(단순 변심) 반품: 고객 부담 배송비를 환불금에서 공제 (별도 입금 요구 없음).
 *   · 회수비(편도) 공제 + 도서산간 추가비 가산 공제 (제4조 2항)
 *   · 무료배송이 적용됐던 주문은, 반품 후 잔여 상품 금액이 무료배송 기준 미만이면
 *     기본 배송비를 추가 공제 (무료배송 혜택의 소급 정산 — 제4조 3항).
 *     전체 반품이면 잔여 0원 < 기준이므로 자연히 "최초 배송비 + 회수비 = 6,000원"이 된다(제4조 2항과 일치).
 * - 판매자 귀책(파손·불량·오배송·공급 불가)·발송 전 취소·결제 이상:
 *   · 환불 대상 상품 금액을 공제 없이 전액 환불. 회수비는 판매자 부담 (제4조 1·4항).
 *   · 최초 배송비는 주문 **전체**가 환불되는 경우에만 전액 환급 — 부분 반품이면
 *     잔여 주문의 배송 용역이 이행되었으므로 미환급 (제4조 4항, 2026-07-08 신설).
 *   · 잔여 금액이 무료배송 기준 미만으로 내려가도 소급 공제를 적용하지 않으며,
 *     소급 공제 1회 플래그도 소모하지 않는다 — 이후 고객 변심 부분 반품에서 정상 적용 (제4조 4항).
 * - 공제액은 설정값 기반 (정책 요청사항).
 */

import { DEFAULT_SHIPPING_CONFIG, type ShippingConfig } from "../shipping/fee";
import type { ShippingRegion } from "../shipping/region";

export type RefundReason =
  /** 발송 전 주문 취소 (환불 제1조 1호) */
  | "ORDER_CANCEL"
  /** 판매자 귀책 — 품절·오배송·불량 (환불 제1조 3호) */
  | "SELLER_FAULT"
  /** 결제 이상 — 중복 결제, 승인 후 주문 생성 실패 (환불 제1조 4호) */
  | "PAYMENT_ISSUE"
  /** 단순 변심 반품 (환불 제1조 2호 + 반품 제4조 고객 귀책) */
  | "CHANGE_OF_MIND";

/**
 * 반품 귀책 구분 — 반품 제4조 표 / 환불 제4조 2·4항.
 * - CUSTOMER: 단순 변심·주문 착오 → 회수비·소급 공제 적용 (제4조 2·3항)
 * - SELLER: 파손·불량·오배송·공급 불가 → 공제 없음, 부분 반품 시 소급 미적용 (제4조 4항)
 */
export type RefundFaultParty = "CUSTOMER" | "SELLER";

/**
 * 사유에서 귀책을 유도한다 — 호출자가 명시(faultParty)하지 않을 때의 기본값.
 * CHANGE_OF_MIND만 고객 귀책이고, 그 외(판매자 사유·발송 전 취소·결제 이상)는 SELLER 취급.
 */
export function deriveFaultParty(reason: RefundReason): RefundFaultParty {
  return reason === "CHANGE_OF_MIND" ? "CUSTOMER" : "SELLER";
}

export interface RefundConfig {
  shipping: ShippingConfig;
  /** 반품(회수) 편도 배송비 — 반품 제4조 1항 (원) */
  returnPickupFee: number;
  /** 교환 왕복 배송비 — 반품 제4조 1항 (원, Phase 3 교환 처리에서 사용) */
  exchangeRoundTripFee: number;
}

/** 2026-07-07 확정값. 운영에서는 DB PolicySetting에서 로드해 주입한다. */
export const DEFAULT_REFUND_CONFIG: RefundConfig = {
  shipping: DEFAULT_SHIPPING_CONFIG,
  returnPickupFee: 3_000,
  exchangeRoundTripFee: 6_000,
};

/** 환불 산정에 필요한 주문 스냅샷. */
export interface RefundOrderSnapshot {
  /** 주문 전체 상품 합계 (원) */
  itemsSubtotal: number;
  /** 고객이 실제 지불한 배송비 총액 — 지역 추가비 포함 (원) */
  shippingFeePaid: number;
  /** 주문 시점 무료배송(기본 배송비 면제) 적용 여부 */
  isFreeShippingApplied: boolean;
  /** 배송지 지역 (도서산간 가산 공제 판단) */
  region: ShippingRegion;
}

export interface RefundRequest {
  reason: RefundReason;
  /**
   * 귀책 구분 (환불 제4조 2·4항). 생략 시 reason에서 유도(deriveFaultParty).
   * 명시 케이스: 같은 CHANGE_OF_MIND 사유라도 검수 결과 판매자 귀책(파손 확인)으로
   * 재분류되는 경우 SELLER를 직접 지정해 공제를 면제할 수 있다.
   */
  faultParty?: RefundFaultParty;
  order: RefundOrderSnapshot;
  /** 이번 환불 대상 상품 금액 (원) — 전체 환불이면 잔여 전액 */
  refundItemsTotal: number;
  /** 같은 주문에서 이전에 이미 환불된 상품 금액 누계 (원, 부분 반품 반복 대비) */
  previouslyRefundedItemsTotal?: number;
  /** 무료배송 소급 정산 공제가 이전 환불에서 이미 적용되었는지 (중복 공제 방지) */
  retroactiveFeeAlreadyApplied?: boolean;
}

export type RefundDeductionType =
  /** 반품 회수비 (편도) */
  | "RETURN_PICKUP_FEE"
  /** 도서산간 추가 배송비 가산 */
  | "REGION_SURCHARGE"
  /** 무료배송 소급 정산 — 기본 배송비 */
  | "RETROACTIVE_BASE_SHIPPING_FEE";

export interface RefundDeduction {
  type: RefundDeductionType;
  amount: number;
  /** 환불 통지에 명시할 공제 내역 (환불 제4조 3항) */
  description: string;
}

export interface RefundCalculation {
  /** 적용된 귀책 구분 (감사·통지용) */
  faultParty: RefundFaultParty;
  /** 상품 금액 환불분 (원) */
  itemsRefund: number;
  /** 배송비 환불분 — 전액 환불 사유에서만 발생 (원) */
  shippingRefund: number;
  deductions: RefundDeduction[];
  deductionTotal: number;
  /** 실제 환불 금액 = max(0, 상품 + 배송비 − 공제) (원) */
  totalRefund: number;
  /** 이번 환불로 주문 전체 상품 금액이 모두 환불되는지 */
  isFullOrderRefund: boolean;
  /** 이번 계산에서 무료배송 소급 정산 공제가 적용되었는지 (주문에 기록해 중복 방지) */
  retroactiveFeeApplied: boolean;
}

export function calculateRefund(
  req: RefundRequest,
  config: RefundConfig = DEFAULT_REFUND_CONFIG,
): RefundCalculation {
  const prev = req.previouslyRefundedItemsTotal ?? 0;
  const { order, refundItemsTotal } = req;

  assertAmount("주문 상품 합계", order.itemsSubtotal);
  assertAmount("지불 배송비", order.shippingFeePaid);
  assertAmount("환불 대상 상품 금액", refundItemsTotal);
  assertAmount("기환불 상품 금액", prev);
  if (prev + refundItemsTotal > order.itemsSubtotal) {
    throw new RangeError("환불 대상 금액이 주문 상품 합계를 초과합니다");
  }

  const remainingSubtotal = order.itemsSubtotal - prev - refundItemsTotal;
  const isFullOrderRefund = remainingSubtotal === 0;

  const faultParty = req.faultParty ?? deriveFaultParty(req.reason);
  const deductions: RefundDeduction[] = [];
  let shippingRefund = 0;
  let retroactiveFeeApplied = false;

  if (faultParty === "CUSTOMER") {
    // 반품 회수비 (반품 제4조 1항) — 환불금 공제 방식 (환불 제4조 2항)
    deductions.push({
      type: "RETURN_PICKUP_FEE",
      amount: config.returnPickupFee,
      description: `반품 회수 배송비 ${format(config.returnPickupFee)}원 공제`,
    });

    // 도서산간 추가비 가산 공제 (환불 제4조 2항)
    if (order.region !== "STANDARD") {
      const surcharge = config.shipping.regionSurcharge[order.region];
      deductions.push({
        type: "REGION_SURCHARGE",
        amount: surcharge,
        description: `제주/도서산간 추가 배송비 ${format(surcharge)}원 가산 공제`,
      });
    }

    // 무료배송 소급 정산 (환불 제4조 3항): 무료배송 주문의 잔여 금액이 기준 미만으로
    // 내려가면 기본 배송비를 1회 공제. 전체 반품(잔여 0원)도 이 규칙에 포함된다(제4조 2항).
    if (
      order.isFreeShippingApplied &&
      remainingSubtotal < config.shipping.freeShippingThreshold &&
      !req.retroactiveFeeAlreadyApplied
    ) {
      deductions.push({
        type: "RETROACTIVE_BASE_SHIPPING_FEE",
        amount: config.shipping.baseFee,
        description: `무료배송 기준(${format(config.shipping.freeShippingThreshold)}원) 미달로 최초 배송비 ${format(config.shipping.baseFee)}원 공제`,
      });
      retroactiveFeeApplied = true;
    }
  } else {
    // 판매자 귀책·발송 전 취소·결제 이상 (환불 제4조 1·4항): 공제 없음.
    // - 회수비·도서산간 가산·소급 공제 모두 미적용.
    // - retroactiveFeeApplied 플래그를 소모하지 않는다 → 이후 고객 변심 부분 반품에서 정상 적용 (제4조 4항).
    // - 최초 배송비는 주문 전체가 환불되는 최초 환불에서만 전액 환급 (부분이면 미환급 — 제4조 4항).
    if (isFullOrderRefund && prev === 0) {
      shippingRefund = order.shippingFeePaid;
    }
  }

  const deductionTotal = deductions.reduce((sum, d) => sum + d.amount, 0);
  const totalRefund = Math.max(0, refundItemsTotal + shippingRefund - deductionTotal);

  return {
    faultParty,
    itemsRefund: refundItemsTotal,
    shippingRefund,
    deductions,
    deductionTotal,
    totalRefund,
    isFullOrderRefund,
    retroactiveFeeApplied,
  };
}

function assertAmount(label: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label}이(가) 올바르지 않습니다: ${value}`);
  }
}

function format(n: number): string {
  return n.toLocaleString("ko-KR");
}
