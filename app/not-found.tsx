import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="text-4xl font-semibold">We couldn&apos;t find that page</h1>
      <p className="text-ink-soft">The listing may have moved or been removed after review.</p>
      <div className="flex justify-center gap-3">
        <Link href="/" className="btn-primary">Back to the directory</Link>
        <Link href="/suggest" className="btn-secondary">Suggest a business</Link>
      </div>
    </div>
  );
}
