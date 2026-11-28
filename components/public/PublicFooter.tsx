import Link from "next/link";
import { ArrowUpRight, Zap } from "lucide-react";
import { AGENCY_BRAND, AGENCY_SERVICES } from "@/lib/data/agencyContent";
import { cn } from "@/lib/utils";
import { PUBLIC_CONTAINER } from "./PublicShell";

export function PublicFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#090B10]">
      <div className={cn(PUBLIC_CONTAINER, "py-12 lg:py-14")}>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                <Zap className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold tracking-tight text-foreground">
                {AGENCY_BRAND.name}
              </span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              {AGENCY_BRAND.summary}
            </p>
          </div>

          <div className="space-y-3 md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Navigation
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/" className="transition hover:text-foreground">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/services" className="transition hover:text-foreground">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition hover:text-foreground">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-foreground">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Solutions
            </p>
            <ul className="space-y-2 text-xs text-muted-foreground">
              {AGENCY_SERVICES.map((svc) => (
                <li key={svc.id}>
                  <Link
                    href={`/services#${svc.id}`}
                    className="transition hover:text-foreground"
                  >
                    {svc.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Start a Project
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Share your workflows and goals to schedule an automation consultation with our engineering team.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25"
              >
                Book Consultation
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} {AGENCY_BRAND.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="transition hover:text-foreground">
              Privacy Policy
            </Link>
            <Link href="/contact" className="transition hover:text-foreground">
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
