"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { practiceSections } from "@/lib/config";

function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  if (href === "/practice") return practiceSections.some(section => pathname === section || pathname.startsWith(`${section}/`));
  // Keep the parent section highlighted on detail pages.
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLink({
  href,
  className = "",
  activeClassName = "",
  onClick,
  children,
}: {
  href: string;
  className?: string;
  activeClassName?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const normalized = pathname?.replace(/\/$/, "") || "/";
  const active = isActivePath(normalized, href);
  const current = normalized === href ? "page" : active ? "location" : undefined;

  if (href === "/practice" || href === "/labs" || href === "/companion") return (
    // A full navigation prevents the marketing analytics runtime from following learners into a no-tracking workspace.
    <a href={href} onClick={onClick} aria-current={current} className={className + " " + (active ? activeClassName : "")}>{children}</a>
  );

  return (
    <Link
      href={href}
      prefetch={false}
      onClick={onClick}
      aria-current={current}
      className={`${className} ${active ? activeClassName : ""}`}
    >
      {children}
    </Link>
  );
}
