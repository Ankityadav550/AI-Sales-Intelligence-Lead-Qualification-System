import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";

export default function ThankYouPage() {
  return (
    <PublicShell>
      <section className="py-20 sm:py-28">
        <div className={PUBLIC_CONTAINER}>
          <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 shadow-lg">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Thank you for reaching out!
          </h1>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            We&apos;ve received your business requirements. Our team will review your submission and reach out to you shortly.
          </p>

          <div className="mt-8 rounded-2xl border border-white/[0.08] bg-surface p-6 text-left">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-4 w-4" />
              What Happens Next
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
              <li>
                1. Your inquiry and workflow notes are logged for technical review.
              </li>
              <li>
                2. An automation specialist will review your business context and tools.
              </li>
              <li>
                3. We will contact you by email with proposed next steps for a consultation.
              </li>
            </ul>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Homepage
            </Link>
            <Link
              href="/services"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 bg-surface px-6 text-sm font-medium text-foreground transition hover:bg-elevated"
            >
              Explore Our Services
            </Link>
          </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
