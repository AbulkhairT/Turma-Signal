import Link from "next/link";
import { site } from "@/lib/site";

const NAV = [
  { href: "/", label: "Explore" },
  { href: "/jobs", label: "Jobs" },
  { href: "/about", label: "How it works" }
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 no-underline" aria-label={`${site.name} home`}>
          <Logo />
          <span className="whitespace-nowrap font-display text-lg font-semibold tracking-tight">{site.name}</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm sm:gap-2">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hidden rounded-full px-3 py-1.5 text-ink-soft no-underline hover:bg-paper-deep hover:text-ink sm:inline-block"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/jobs" className="rounded-full px-3 py-1.5 text-ink-soft no-underline hover:bg-paper-deep sm:hidden">
            Jobs
          </Link>
          <Link href="/suggest" className="btn-primary ml-1 whitespace-nowrap">
            <span>Suggest<span className="hidden sm:inline"> a business</span></span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="13" fill="#1D1B19" />
      <circle cx="9" cy="16" r="3" fill="#4F46E5" />
      <circle cx="15" cy="10" r="3" fill="#0F8A7A" />
      <circle cx="19.5" cy="17.5" r="3" fill="#D06A14" />
    </svg>
  );
}
