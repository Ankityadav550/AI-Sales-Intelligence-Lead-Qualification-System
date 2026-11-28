"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PUBLIC_CONTAINER, PublicShell } from "@/components/public/PublicShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BUDGET_RANGE_OPTIONS,
  INDUSTRY_OPTIONS,
  isSafeExternalUrl,
  TIMELINE_OPTIONS,
} from "@/lib/validation/lead";

const publicContactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  companyName: z.string().trim().min(2, "Please enter your company name."),
  email: z.string().trim().email("Please enter a valid work email address."),
  contactNumber: z
    .string()
    .trim()
    .min(6, "Please enter a valid contact number.")
    .max(30, "Contact number cannot exceed 30 characters."),
  website: z
    .string()
    .trim()
    .url("Include https:// or http:// in your company website URL.")
    .refine(isSafeExternalUrl, {
      message: "Please provide a valid public website URL.",
    }),
  industry: z.string().trim().min(1, "Please select your industry."),
  budget: z.string().trim().min(1, "Please select a budget range."),
  timeline: z.string().trim().min(1, "Please select a project timeline."),
  requirement: z
    .string()
    .trim()
    .min(10, "Please describe what workflows you want to automate (at least 10 characters).")
    .max(2500, "Description cannot exceed 2500 characters."),
  website_hp: z.string().max(0).optional(),
});

type ContactFormValues = z.infer<typeof publicContactSchema>;

const SELECT_CLS =
  "flex h-10 w-full rounded-lg border border-white/10 bg-background/80 px-3 text-sm text-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

export default function PublicContactPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(publicContactSchema),
    defaultValues: {
      name: "",
      companyName: "",
      email: "",
      contactNumber: "",
      website: "",
      industry: "",
      budget: "",
      timeline: "",
      requirement: "",
      website_hp: "",
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/submit-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          companyName: values.companyName,
          email: values.email,
          contactNumber: values.contactNumber,
          website: values.website,
          industry: values.industry,
          budget: values.budget,
          timeline: values.timeline,
          requirement: values.requirement,
          website_hp: values.website_hp ?? "",
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setSubmitError(
          data.error ??
            "We could not process your submission right now. Please try again."
        );
        return;
      }

      router.push("/thank-you");
    } catch {
      setSubmitError(
        "Unable to reach the server right now. Please check your connection and retry."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <section className="py-12 sm:py-16 lg:py-20">
        <div className={PUBLIC_CONTAINER}>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 xl:gap-16">
            {/* Left Context Column */}
            <div className="space-y-6 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                AI Automation Consultation
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Tell Us What You Want to Automate
              </h1>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Share your goals, current tools, and timeline. Our engineering team reviews every submission to map out the highest-impact automation opportunities for your business.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-surface p-4">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Tailored Technical Assessment
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      We examine your operational bottlenecks and website touchpoints before suggesting an architecture.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-surface p-4">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Focused Discovery Call
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Clear discussion around workflow scope, integration feasibility, and expected implementation phases.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-surface p-4">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Confidential Inquiry Handling
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Your project specifications remain private and are reviewed solely by our internal engineering team.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Consultation Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-white/[0.09] bg-surface p-6 shadow-2xl sm:p-8">
                <h2 className="text-lg font-semibold text-foreground">
                  Request an AI Consultation
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Complete the details below and we will follow up promptly.
                </p>

                {submitError && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  {/* Honeypot field for bot filtering */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                    {...register("website_hp")}
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Full Name *
                      </label>
                      <Input
                        id="contact-name"
                        placeholder="Aarav Mehta"
                        aria-invalid={Boolean(errors.name)}
                        disabled={submitting}
                        {...register("name")}
                      />
                      {errors.name && (
                        <p className="text-[11px] text-red-400">
                          {errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-company"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Company Name *
                      </label>
                      <Input
                        id="contact-company"
                        placeholder="Acme Systems Pvt Ltd"
                        aria-invalid={Boolean(errors.companyName)}
                        disabled={submitting}
                        {...register("companyName")}
                      />
                      {errors.companyName && (
                        <p className="text-[11px] text-red-400">
                          {errors.companyName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Email Address *
                      </label>
                      <Input
                        id="contact-email"
                        type="email"
                        placeholder="you@company.com"
                        aria-invalid={Boolean(errors.email)}
                        disabled={submitting}
                        {...register("email")}
                      />
                      {errors.email && (
                        <p className="text-[11px] text-red-400">
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Contact Number *
                      </label>
                      <Input
                        id="contact-phone"
                        type="tel"
                        placeholder="+91 98200 12345"
                        aria-invalid={Boolean(errors.contactNumber)}
                        disabled={submitting}
                        {...register("contactNumber")}
                      />
                      {errors.contactNumber && (
                        <p className="text-[11px] text-red-400">
                          {errors.contactNumber.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-website"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Company Website *
                      </label>
                      <Input
                        id="contact-website"
                        type="url"
                        placeholder="https://yourcompany.com"
                        aria-invalid={Boolean(errors.website)}
                        disabled={submitting}
                        {...register("website")}
                      />
                      {errors.website && (
                        <p className="text-[11px] text-red-400">
                          {errors.website.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-industry"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Industry *
                      </label>
                      <select
                        id="contact-industry"
                        aria-invalid={Boolean(errors.industry)}
                        disabled={submitting}
                        className={SELECT_CLS}
                        {...register("industry")}
                      >
                        <option value="">Select industry</option>
                        {INDUSTRY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {errors.industry && (
                        <p className="text-[11px] text-red-400">
                          {errors.industry.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-budget"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Budget Range *
                      </label>
                      <select
                        id="contact-budget"
                        aria-invalid={Boolean(errors.budget)}
                        disabled={submitting}
                        className={SELECT_CLS}
                        {...register("budget")}
                      >
                        <option value="">Select budget range</option>
                        {BUDGET_RANGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {errors.budget && (
                        <p className="text-[11px] text-red-400">
                          {errors.budget.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-timeline"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Project Timeline *
                      </label>
                      <select
                        id="contact-timeline"
                        aria-invalid={Boolean(errors.timeline)}
                        disabled={submitting}
                        className={SELECT_CLS}
                        {...register("timeline")}
                      >
                        <option value="">Select timeline</option>
                        {TIMELINE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {errors.timeline && (
                        <p className="text-[11px] text-red-400">
                          {errors.timeline.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-requirement"
                      className="block text-xs font-medium text-slate-200"
                    >
                      Requirements / What do you want to automate? *
                    </label>
                    <textarea
                      id="contact-requirement"
                      rows={4}
                      disabled={submitting}
                      aria-invalid={Boolean(errors.requirement)}
                      placeholder="Describe the manual workflows, CRM processes, customer support flows, or AI agents you want to implement..."
                      className="flex w-full rounded-lg border border-white/10 bg-background/80 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
                      {...register("requirement")}
                    />
                    {errors.requirement && (
                      <p className="text-[11px] text-red-400">
                        {errors.requirement.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting Request...
                      </>
                    ) : (
                      <>
                        Submit Consultation Request
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
