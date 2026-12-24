"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Özet" },
  { href: "/musteriler", label: "Müşteriler" },
  { href: "/teklifler", label: "Teklifler" },
  { href: "/faturalar", label: "Faturalar" },
  { href: "/plan", label: "Plan" },
];

function isActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Ana menü">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className={isActive(pathname, link.href) ? "active" : ""}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Mobil menü">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className={isActive(pathname, link.href) ? "active" : ""}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
