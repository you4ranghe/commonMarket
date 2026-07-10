/**
 * 비회원 장바구니 저장소 — `localStorage` (cart.md 5장 확정: localStorage 채택).
 *
 * 저장 항목은 식별자·수량·선택 여부·담은 시각만 둔다. 단가·상품명은 저장하지 않고
 * 조회 시점 현재가를 참조한다(cart.md 6장). 30일 만료는 `addedAt` 기반으로 읽을 때 정리한다.
 * 재고 초과·수량 보정은 core `clampQuantity`가, 병합은 `mergeCarts`가 담당(도메인 규칙은 core).
 *
 * 클라이언트 전용 모듈 — 서버에서 import 금지(window 접근).
 */

const STORAGE_KEY = "cm.cart.v1";
const GUEST_RETENTION_DAYS = 30;

/** localStorage에 저장되는 장바구니 라인(직렬화 형태 — addedAt은 ISO 문자열). */
export interface StoredCartLine {
  productId: string;
  variantId: string;
  quantity: number;
  selected: boolean;
  addedAt: string;
}

function read(): StoredCartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCartLine[];
    if (!Array.isArray(parsed)) return [];
    // 30일 경과분 정리(cart.md 5장). 서버는 비회원 장바구니를 알지 못한다.
    const cutoff = Date.now() - GUEST_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    return parsed.filter((l) => Date.parse(l.addedAt) >= cutoff);
  } catch {
    return [];
  }
}

function write(lines: StoredCartLine[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  // 다른 화면(헤더 등)이 반응할 수 있도록 알림.
  window.dispatchEvent(new Event("cm-cart-change"));
}

export function getCartLines(): StoredCartLine[] {
  return read();
}

/**
 * 담기 — 동일 variant는 새 행 대신 수량 합산(cart.md 7장).
 * 재고 상한 절사는 호출부에서 clampQuantity로 처리한 quantity를 넘긴다.
 */
export function addCartLine(
  productId: string,
  variantId: string,
  quantity: number,
  cap = 99,
): void {
  const lines = read();
  const existing = lines.find((l) => l.variantId === variantId);
  if (existing) {
    existing.quantity = Math.min(cap, existing.quantity + quantity);
    existing.selected = true;
  } else {
    lines.push({
      productId,
      variantId,
      quantity: Math.min(cap, quantity),
      selected: true,
      addedAt: new Date().toISOString(),
    });
  }
  write(lines);
}

export function updateQuantity(variantId: string, quantity: number): void {
  const lines = read();
  const line = lines.find((l) => l.variantId === variantId);
  if (line) {
    line.quantity = quantity;
    write(lines);
  }
}

export function setSelected(variantId: string, selected: boolean): void {
  const lines = read();
  const line = lines.find((l) => l.variantId === variantId);
  if (line) {
    line.selected = selected;
    write(lines);
  }
}

export function removeCartLine(variantId: string): void {
  write(read().filter((l) => l.variantId !== variantId));
}

/** 담긴 총 수량(헤더 뱃지용). */
export function getCartCount(): number {
  return read().reduce((sum, l) => sum + l.quantity, 0);
}
