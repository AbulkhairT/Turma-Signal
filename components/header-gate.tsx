"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";

/** The map page draws its own floating bar with search, so the shared header is skipped there. */
export function HeaderGate() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <SiteHeader />;
}
