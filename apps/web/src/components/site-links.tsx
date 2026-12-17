"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { isActive, SITE_NAV } from "@/lib/nav";

export function SiteLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <ul className="order-last flex w-full gap-6 pb-2 sm:order-none sm:w-auto sm:pb-0">
      {SITE_NAV.map((item) => {
        const active = isActive(item, pathname);
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={active ? "page" : undefined} className={`text-sm hover:text-ink ${active ? "font-medium" : "text-muted"}`}>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActiveSiteLinks() {
  return <SiteLinks pathname={usePathname()} />;
}
