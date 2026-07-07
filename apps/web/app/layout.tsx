import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@common-market/ui/styles.css";

export const metadata: Metadata = {
  title: "common market — UI 미리보기",
  description: "packages/ui 공용 컴포넌트 쇼케이스",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
