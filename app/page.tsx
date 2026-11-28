import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { HeroWorkflowVisual } from "@/components/public/HeroWorkflowVisual";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";
import { ServiceIcon } from "@/components/public/ServiceIcon";
import { cn } from "@/lib/utils";
import {
  AGENCY_BENEFITS,
  AGENCY_INDUSTRIES,
  AGENCY_SERVICES,
  PROCESS_STEPS,
} from "@/lib/data/agencyContent";

const BENEFIT_ICONS = [
  Layers,
  Clock3,
  TrendingUp,
  Compass,
  ShieldCheck,
  Sparkles,
] as const;

export default function PublicHomePage() {
  return (
    <PublicShell>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <div className={cn(PUBLIC_CONTAINER, "py-14 sm:py-20 lg:py-24 xl:py-28")}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-16">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Production AI Agents &amp; Workflow Engineering
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl xl:text-[3.35rem] xl:leading-[1.1]">
                Transform Your Business With Intelligent AI Automation.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg xl:text-xl xl:leading-relaxed">
                We design AI-powered systems that eliminate repetitive work,
                streamline operations, and help businesses scale faster.
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Link
                  href="/services"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-surface px-6 text-sm font-medium text-foreground transition hover:border-white/25 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Explore Our Solutions
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Get an AI Consultation
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroWorkflowVisual />
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="border-b border-white/[0.07] py-16 sm:py-20 lg:py-24">
        <div className={PUBLIC_CONTAINER}>
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Our Capabilities
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              Practical AI Systems Built for Real Operations
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              From autonomous agents to full CRM orchestration, every solution is engineered for reliability, clear visibility, and measurable time savings.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {AGENCY_SERVICES.map((svc) => (
              <Link
                key={svc.id}
                href={`/services#${svc.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-surface/90 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:bg-elevated/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:p-7"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 transition-colors group-hover:bg-indigo-500/25">
                    <ServiceIcon name={svc.iconName} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {svc.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {svc.shortDescription}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 transition group-hover:text-indigo-200">
                  Learn more
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How We Work Section */}
      <section className="border-b border-white/[0.07] bg-[#0E121B]/70 py-16 sm:py-20 lg:py-24">
        <div className={PUBLIC_CONTAINER}>
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              How We Work
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              From Workflow Audit to Production Automation
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              A structured 4-step delivery framework that keeps your systems maintainable and aligned with business priorities.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/[0.08] bg-surface p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/15 font-mono text-xs font-bold text-indigo-300">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits & Industries */}
      <section className="border-b border-white/[0.07] py-16 sm:py-20 lg:py-24">
        <div className={PUBLIC_CONTAINER}>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 xl:gap-16">
            {/* Benefits */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                  Operational Impact
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Why Teams Automate With Us
                </h2>
                <p className="text-sm text-muted-foreground">
                  Focused operational improvements designed around your actual team workflows.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {AGENCY_BENEFITS.map((benefit, idx) => {
                  const Icon = BENEFIT_ICONS[idx % BENEFIT_ICONS.length];
                  return (
                    <div
                      key={benefit.title}
                      className="rounded-xl border border-white/[0.07] bg-surface/80 p-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-indigo-400" />
                        <h3 className="text-sm font-semibold text-foreground">
                          {benefit.title}
                        </h3>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {benefit.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Industries */}
            <div className="space-y-6 lg:col-span-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                  Industries Served
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Adaptable Across Sectors
                </h2>
                <p className="text-sm text-muted-foreground">
                  Tailored agent and workflow systems built for modern service and product organizations.
                </p>
              </div>

              <div className="space-y-3">
                {AGENCY_INDUSTRIES.map((industry) => (
                  <div
                    key={industry.name}
                    className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-surface/80 p-3.5"
                  >
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {industry.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {industry.focus}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className={PUBLIC_CONTAINER}>
          <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#14192A] via-surface to-[#1B1530] p-8 sm:p-12 lg:p-14">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl space-y-3">
                <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Ready to automate your business?
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  Let&apos;s identify the workflows that are slowing your business down and discover where AI can create real impact.
                </p>
                <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Custom architecture review
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Practical rollout roadmap
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  href="/contact"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-7 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
