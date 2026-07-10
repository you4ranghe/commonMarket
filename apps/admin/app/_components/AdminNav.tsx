"use client";

/**
 * 사이드바 GNB — 현재 경로 표시(aria-current)만을 위한 클라이언트 컴포넌트.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "대시보드", exact: true },
  { href: "/products", label: "상품 관리", exact: false },
  { href: "/orders", label: "주문 관리", exact: false },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="관리자 메뉴">
      <ul className="adm-nav">
        {ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={active ? "adm-nav__link adm-nav__link--active" : "adm-nav__link"}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
