import { redirect } from "next/navigation";

/**
 * 홈 — Phase 2에서는 상품 목록으로 리다이렉트한다.
 * TODO(추후): 기획 홈 화면 정의서가 나오면 별도 랜딩으로 대체 (현재 명세 없음).
 */
export default function HomePage() {
  redirect("/products");
}
