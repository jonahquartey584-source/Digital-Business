"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function WebsiteTabs({ siteId }: { siteId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/website/${siteId}`;
  const tabs = [
    { href: base, label: "Details", exact: true },
    { href: `${base}/products`, label: "Products" },
    { href: `${base}/enquiries`, label: "Enquiries" },
    { href: `${base}/media`, label: "Images" },
    { href: `${base}/connect`, label: "Connect" },
  ];
  return (
    <div className="mb-6 flex flex-wrap gap-2 border-b border-ink-border">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`nav-link rounded-t-lg border-b-2 px-3 py-2 ${
              active ? "border-gold-400 text-gold-300" : "border-transparent hover:bg-white/5"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
