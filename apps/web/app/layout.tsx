import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@common-market/ui/styles.css";

import SiteHeader from "./_components/SiteHeader";

export const metadata: Metadata = {
  title: "common market",
  description: "반려동물 용품 쇼핑몰",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
