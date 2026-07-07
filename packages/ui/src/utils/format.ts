/**
 * 금액 표기 — design-system.md 7장: "12,900원" 형식(₩ 미사용), 천 단위 콤마.
 * 프레젠테이션 유틸이므로 ui 패키지에 둔다. 금액 계산은 개발(core) 소관.
 */
export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat("ko-KR").format(amount)}원`;
}
