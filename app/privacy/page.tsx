import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";
import { AGENCY_BRAND } from "@/lib/data/agencyContent";
import { cn } from "@/lib/utils";

export default function PrivacyPage() {
  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className={cn(PUBLIC_CONTAINER)}>
          <div className="mx-auto max-w-3xl space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
              <Shield className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Privacy Policy
            </h1>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-surface p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
            <p>
              {AGENCY_BRAND.name} collects consultation inquiry information solely to evaluate project requirements and respond to prospective client requests.
            </p>
            <p>
              Information submitted via our contact form—including contact details, website URLs, budget preferences, and automation goals—is handled strictly through server-side workflows and private internal systems.
            </p>
            <p>
              We do not expose visitor submissions publicly, sell contact data, or share internal review records with third parties outside the tools required to communicate with you regarding your request.
            </p>
          </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
