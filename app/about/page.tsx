import Link from "next/link";
import { ArrowRight, Code2, Cpu, ShieldCheck, Workflow } from "lucide-react";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";
import { AGENCY_BRAND, PROCESS_STEPS } from "@/lib/data/agencyContent";
import { cn } from "@/lib/utils";

const PRINCIPLES = [
  {
    icon: Workflow,
    title: "Built Around Real Operations",
    description:
      "We start with the operational bottleneck rather than forcing tools into places where simple software suffices.",
  },
  {
    icon: ShieldCheck,
    title: "Security & Data Isolation",
    description:
      "Secrets, webhook tokens, and internal evaluation criteria remain strictly server-side with validated schemas at every boundary.",
  },
  {
    icon: Code2,
    title: "Transparent Execution",
    description:
      "Every automated run is structured for observability—so teams can inspect logs, statuses, and outputs clearly.",
  },
  {
    icon: Cpu,
    title: "Maintainable Engineering",
    description:
      "Modular Next.js interfaces, typed API contracts, and clean n8n orchestrations your technical team can own long-term.",
  },
] as const;

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="border-b border-white/[0.07] py-14 sm:py-20">
        <div className={PUBLIC_CONTAINER}>
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              About {AGENCY_BRAND.name}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Engineering Dependable AI Automation Systems for Growing Teams
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {AGENCY_BRAND.name} helps organizations replace fragmented manual processes with intelligent AI agents, integrated APIs, and observable workflow automation.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-white/[0.07] py-14 sm:py-18">
        <div className={PUBLIC_CONTAINER}>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Engineering Principles
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/[0.08] bg-surface p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-white/[0.07] bg-[#0E121B]/70 py-14 sm:py-18">
        <div className={PUBLIC_CONTAINER}>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Our Delivery Methodology
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl border border-white/[0.08] bg-surface p-5"
              >
                <span className="font-mono text-xs font-bold text-indigo-400">
                  STEP {step.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div
          className={cn(
            PUBLIC_CONTAINER,
            "flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center"
          )}
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Explore what automation looks like for your team
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Share your workflows through our consultation form and we will follow up directly.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
