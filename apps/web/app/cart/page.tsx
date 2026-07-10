/**
 * 장바구니 (cart.md). 비회원 localStorage 장바구니이므로 표시는 클라이언트(CartView)에서
 * 처리하고, 재검증(현재가·재고·상태)은 CartView가 호출하는 서버 액션(resolveCartLines)이 담당한다.
 */

import { CartView } from "./_components/CartView";

export default function CartPage() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 120px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>장바구니</h1>
      <CartView />
    </main>
  );
}
