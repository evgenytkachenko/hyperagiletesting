"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  // Sub-pages (e.g. /in-practice/<architecture>) keep their section active.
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
  const active = isActivePath(pathname, href);

  if (href === "/labs" || href === "/companion") return (
    // A full navigation prevents the marketing analytics runtime from following learners into a no-tracking workspace.
    <a href={href} onClick={onClick} aria-current={active ? "page" : undefined} className={className + " " + (active ? activeClassName : "")}>{children}</a>
  );

  return (
    <Link
      href={href}
      prefetch={false}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`${className} ${active ? activeClassName : ""}`}
    >
      {children}
    </Link>
  );
}
