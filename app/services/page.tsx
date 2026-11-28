import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";
import { ServiceIcon } from "@/components/public/ServiceIcon";
import { AGENCY_SERVICES } from "@/lib/data/agencyContent";
import { cn } from "@/lib/utils";

export default function ServicesPage() {
  return (
    <PublicShell>
      {/* Header */}
      <section className="border-b border-white/[0.07] py-14 sm:py-20">
        <div className={PUBLIC_CONTAINER}>
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
              <Layers className="h-3.5 w-3.5 text-indigo-400" />
              AI Automation Solutions
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              End-to-End AI &amp; Workflow Engineering Services
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              We build reliable AI agents, connected application pipelines, and custom software systems tailored to your operational workflows.
            </p>
          </div>
        </div>
      </section>

      {/* Service Detail Grid */}
      <section className="py-14 sm:py-18">
        <div className={cn(PUBLIC_CONTAINER, "space-y-6")}>
          {AGENCY_SERVICES.map((svc) => (
            <article
              key={svc.id}
              id={svc.id}
              className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-surface p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                    <ServiceIcon name={svc.iconName} className="h-5 w-5" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground">
                    {svc.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {svc.fullDescription}
                  </p>
                  <div className="pt-2">
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 transition hover:text-indigo-200"
                    >
                      Discuss this solution
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
                  <div className="rounded-xl border border-white/[0.06] bg-background/50 p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Core Capabilities
                    </p>
                    <ul className="mt-3 space-y-2.5 text-xs text-muted-foreground">
                      {svc.capabilities.map((cap) => (
                        <li key={cap} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-background/50 p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Typical Deliverables
                    </p>
                    <ul className="mt-3 space-y-2.5 text-xs text-muted-foreground">
                      {svc.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="border-t border-white/[0.07] py-14">
        <div
          className={cn(
            PUBLIC_CONTAINER,
            "flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center"
          )}
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Need a tailored automation scope?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tell us which tools and bottlenecks you want to streamline first.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
          >
            Get an AI Consultation
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
