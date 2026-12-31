'use client';

import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-gradient-to-b from-abby-cream via-abby-soft to-abby-cream">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_10%_-10%,rgba(0,180,216,0.18),transparent_55%),radial-gradient(ellipse_60%_40%_at_90%_10%,rgba(255,107,74,0.16),transparent_50%),radial-gradient(ellipse_50%_60%_at_50%_100%,rgba(0,201,167,0.08),transparent_60%)]"
      />

      <div className="relative mx-auto flex min-h-[100svh] max-w-4xl flex-col items-center justify-center px-5 py-16 text-center">
        <p className="font-display text-[clamp(2.75rem,8vw,4.75rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-abby-ink">
          abcGEO
        </p>

        <p className="mt-4 max-w-md text-[1.05rem] leading-snug text-abby-muted">
          Generative Engine Optimization tools, frameworks, and guides.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/artie"
            className="inline-flex w-fit items-center rounded-full border border-abby-ink/10 bg-white/80 px-5 py-2.5 text-sm font-semibold text-abby-ink shadow-sm transition-colors hover:border-abby-coral/40 hover:text-abby-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abby-coral"
          >
            Read the Artie comic
          </Link>

          <a
            href="/templates/topical-authority-map.html"
            className="inline-flex w-fit text-sm font-semibold text-abby-sky-ink underline decoration-abby-sky/40 underline-offset-4 transition-colors hover:text-abby-coral"
          >
            Open the topical authority map
          </a>
        </div>
      </div>
    </main>
  );
}
