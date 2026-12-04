"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-20 text-center" role="alert">
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p className="text-ink-soft">The page couldn&apos;t load. Please try again.</p>
      <button type="button" onClick={reset} className="btn-primary">Try again</button>
    </div>
  );
}
