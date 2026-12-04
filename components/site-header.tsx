import Link from "next/link";
import { site } from "@/lib/site";

const NAV = [
  { href: "/", label: "Map" },
  { href: "/jobs", label: "Jobs" },
  { href: "/about", label: "How it works" }
];

/** Floating header used on every page except the full-screen map, which renders its own bar. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div className="floating mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
        <Brand />
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hidden rounded-full px-3 py-1.5 font-medium text-ink-soft no-underline hover:bg-paper hover:text-ink sm:inline-block"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/jobs" className="rounded-full px-3 py-1.5 font-medium text-ink-soft no-underline hover:bg-paper sm:hidden">
            Jobs
          </Link>
          <Link href="/suggest" className="btn ml-1 whitespace-nowrap border border-ink bg-white text-ink hover:bg-ink hover:text-white">
            <span>
              Add<span className="hidden sm:inline"> a business</span>
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Brand() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 no-underline" aria-label={`${site.name} home`}>
      <Logo />
      <span className="whitespace-nowrap text-[15px] font-bold tracking-tight">
        {site.name}
        <span className="text-accent">.</span>
      </span>
    </Link>
  );
}

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <rect width="30" height="30" rx="8" fill="#1F5BFF" />
      <path d="M8 10.5h14M15 10.5V22" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="22.5" cy="21.5" r="3.2" fill="#F5A524" stroke="#1F5BFF" strokeWidth="1.4" />
    </svg>
  );
}
