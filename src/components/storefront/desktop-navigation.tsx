"use client";
import { useLocalStore } from "@/components/local/local-store";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Feather shuttles", "/categories/feather-shuttlecocks"],
  ["Nylon shuttles", "/categories/nylon-shuttlecocks"],
  ["Overgrips", "/categories/overgrips"],
  ["Replacement grips", "/categories/replacement-grips"],
  ["Shop all", "/products"],
  ["Contact", "/contact"],
] as const;

export function DesktopNavigation() {
  const {state}=useLocalStore();
  const visibleLinks=links.filter(([,href])=>!href.startsWith("/categories/")||!state.categories||state.categories.some(c=>href===`/categories/${c.id}`));
  const pathname = usePathname();
  return (
    <nav className="desktop-navigation" aria-label="Main navigation">
      {visibleLinks.map(([label, href]) => (
        <Link
          key={href}
          href={href}
          aria-current={
            pathname === href || pathname.startsWith(`${href}/`)
              ? "page"
              : undefined
          }
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
