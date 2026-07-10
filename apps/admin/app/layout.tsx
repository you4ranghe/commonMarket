/**
 * 관리자 루트 레이아웃 — 사이드바 GNB(대시보드/상품/주문) + 콘텐츠 영역 (C-6).
 *
 * 스타일은 @common-market/ui 토큰 CSS(--cm-* 변수)를 1회 로드하고,
 * admin 전용 레이아웃/표 스타일(admin.css)은 그 변수만 사용한다(임의 값 금지).
 *
 * TODO(별도 트랙): 관리자 인증·접근제어 — 인증 도입 시 이 레이아웃에서
 * 세션 검증 후 미인증이면 로그인으로 리다이렉트한다. 이번 범위(C-6) 아님.
 */

import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@common-market/ui/styles.css";
import "./admin.css";

import { AdminNav } from "./_components/AdminNav";

export const metadata: Metadata = {
  title: "common market 관리자",
  description: "반려동물 용품 쇼핑몰 관리자",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="adm-shell">
          <aside className="adm-sidebar">
            <div className="adm-logo">
              common market
              <span className="adm-logo__sub">관리자</span>
            </div>
            <AdminNav />
          </aside>
          <main className="adm-main">{children}</main>
        </div>
      </body>
    </html>
  );
}
