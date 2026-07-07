/**
 * 노출용 주문번호 생성 — `docs/planning/specs/order-payment.md` 5.5항.
 * 내부 id와 분리된 추측 불가 형식: `YYMMDD-XXXXXXXX` (암호학적 난수).
 */

import { randomInt } from "node:crypto";

/** 혼동 문자(0/O, 1/I/L)를 제외한 문자셋 — CS 구두 안내 시 오독 방지. */
const CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const RANDOM_LENGTH = 8;

export function generateOrderNo(now: Date = new Date()): string {
  const yy = String(now.getFullYear() % 100).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  let random = "";
  for (let i = 0; i < RANDOM_LENGTH; i += 1) {
    random += CHARSET[randomInt(CHARSET.length)];
  }
  return `${yy}${mm}${dd}-${random}`;
}

export const ORDER_NO_PATTERN = /^\d{6}-[A-HJ-NP-Z2-9]{8}$/;
