import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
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
          <ThemeToggle />
          <Link href="/suggest" className="btn ml-1 whitespace-nowrap border border-ink bg-surface text-ink hover:bg-ink hover:text-on-ink">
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
      <span className="flex flex-col leading-tight">
        <span className="whitespace-nowrap text-[15px] font-bold tracking-tight">
          {site.name}
          <span className="bg-aurora bg-clip-text text-transparent">.</span>
        </span>
        <span className="whitespace-nowrap text-[11px] font-medium text-ink-muted">Powered by {site.partner.name}</span>
      </span>
    </Link>
  );
}

/** A map pin sending out signal rings, on the brand gradient. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="turma-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="0.6" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#turma-logo)" />
      <path d="M16 24.5s-5.5-5.2-5.5-9.2a5.5 5.5 0 0 1 11 0c0 4-5.5 9.2-5.5 9.2Z" fill="#fff" />
      <circle cx="16" cy="15.2" r="2" fill="#7C5CF5" />
      <path d="M22.8 8.6a8.6 8.6 0 0 1 2 4.2M24.9 6.4a11.6 11.6 0 0 1 2.7 5.7" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
