/**
 * 장바구니 (cart.md) — 스캐폴드.
 *
 * ⚠️ TODO(C-4): CartItemRow(기존 U-1 컴포넌트 존재) + 합계/배송비 요약 + StickyActionBar로
 *    조립. 장바구니 상태는 비회원 localStorage(core README 요청사항 회신: localStorage 권장)
 *    기반 클라이언트 상태로 관리. 수량 보정·품절 처리는 core cart 도메인(mergeCarts/보정) 사용.
 */

export default function CartPage() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 120px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>장바구니</h1>
      <p style={{ color: "#78716c", fontSize: 14 }}>
        스캐폴드 — 화면 조립은 C-4 (CartItemRow·합계·StickyActionBar).
      </p>
    </main>
  );
}
