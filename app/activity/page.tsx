"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  FlaskConical,
  Mail,
  RefreshCw,
  Search,
  Activity as ActivityIcon,
} from "lucide-react";
import { useDataRevision } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DemoBadge, LeadCategoryBadge } from "@/components/ui/lead-badges";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";
import type { ActivityEvent, EmailLog } from "@/types/lead";

export default function ActivityPage() {
  const dataRevision = useDataRevision();
  const [emails, setEmails] = useState<EmailLog[]>([]);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [previewEmail, setPreviewEmail] = useState<EmailLog | null>(null);
  const [activeTab, setActiveTab] = useState<"emails" | "events">("emails");

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/activity?limit=60", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load email & activity logs.");
      const json = (await res.json()) as {
        emails: EmailLog[];
        activities: ActivityEvent[];
      };
      setEmails(json.emails ?? []);
      setActivities(json.activities ?? []);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Error loading activity.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(dataRevision > 0 && (emails.length > 0 || activities.length > 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision, loadData]);

  const filteredEmails = useMemo(() => {
    const q = search.trim().toLowerCase();
    return emails.filter((em) => {
      if (typeFilter !== "ALL" && em.email_type !== typeFilter) return false;
      if (!q) return true;
      return (
        em.recipient.toLowerCase().includes(q) ||
        em.subject.toLowerCase().includes(q) ||
        (em.company_name ?? "").toLowerCase().includes(q) ||
        (em.lead_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [emails, search, typeFilter]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-surface p-10 text-center">
        <AlertCircle className="h-8 w-8 text-danger" />
        <p className="mt-2 text-sm font-medium text-foreground">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={() => void loadData(false)}>
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Automated Email &amp; Workflow Activity
          </h2>
          <p className="text-xs text-muted-foreground">
            Click any email record to inspect its generated subject, body, and delivery verification state.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-surface p-1">
            <button
              type="button"
              onClick={() => setActiveTab("emails")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === "emails"
                  ? "bg-primary text-white shadow-glow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Email Activity ({emails.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("events")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === "events"
                  ? "bg-primary text-white shadow-glow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ActivityIcon className="h-3.5 w-3.5" />
              Event Timeline ({activities.length})
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadData(false)}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {activeTab === "emails" ? (
        <>
          <Card>
            <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12">
              <div className="relative sm:col-span-8">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search recipient, subject, or company..."
                  className="h-9 pl-8 text-xs"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-background/80 px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="ALL">All Email Types</option>
                  <option value="HOT Lead Email">HOT Lead Email</option>
                  <option value="WARM Lead Email">WARM Lead Email</option>
                  <option value="COLD Lead Email">COLD Lead Email</option>
                  <option value="Invalid Lead Email">Invalid Lead Email</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 rounded-xl" />
                  ))}
                </div>
              ) : filteredEmails.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  No email activity recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.07] bg-elevated/45 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <th className="px-5 py-3.5 font-medium">Recipient</th>
                        <th className="px-3 py-3.5 font-medium">Subject</th>
                        <th className="px-3 py-3.5 font-medium">Email Type</th>
                        <th className="px-3 py-3.5 font-medium">Category</th>
                        <th className="px-3 py-3.5 font-medium">Timestamp</th>
                        <th className="px-5 py-3.5 font-medium">Delivery Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {filteredEmails.map((em) => (
                        <tr
                          key={em.id}
                          onClick={() => setPreviewEmail(em)}
                          className="cursor-pointer transition-colors hover:bg-elevated/45"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {em.recipient}
                              </span>
                              <DemoBadge isDemo={em.is_demo} />
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              {em.company_name ?? em.lead_name ?? "—"}
                            </p>
                          </td>
                          <td className="max-w-[260px] px-3 py-3.5">
                            <p className="truncate font-medium text-slate-200">
                              {em.subject}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-slate-300">
                            {em.email_type}
                          </td>
                          <td className="px-3 py-3.5">
                            <LeadCategoryBadge category={em.lead_category} />
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
                            {formatDateTime(em.timestamp)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                em.delivery_status === "Delivered"
                                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                                  : em.delivery_status === "Simulated (Demo)"
                                  ? "border-violet-500/30 bg-violet-500/15 text-violet-300"
                                  : em.delivery_status === "Failed"
                                  ? "border-red-500/35 bg-red-500/15 text-red-300"
                                  : "border-amber-500/30 bg-amber-500/12 text-amber-300"
                              }`}
                            >
                              {em.delivery_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Automation Event Log</CardTitle>
            <CardDescription>
              Chronological audit trail of intake, n8n evaluation, and notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            ) : activities.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                No automation events logged yet.
              </p>
            ) : (
              <div className="space-y-3">
                {activities.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-white/[0.06] bg-elevated/40 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {ev.title}
                        </span>
                        <span className="rounded-md border border-white/10 bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                          {ev.event_type}
                        </span>
                        {ev.category && (
                          <LeadCategoryBadge category={ev.category} />
                        )}
                        <DemoBadge isDemo={ev.is_demo} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {ev.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
                      <span>{formatRelativeTime(ev.created_at)}</span>
                      {ev.lead_id && (
                        <Link
                          href={`/leads/${ev.lead_id}`}
                          className="font-medium text-primary hover:underline"
                        >
                          View Lead
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={previewEmail !== null}
        onOpenChange={(open) => !open && setPreviewEmail(null)}
      >
        <DialogContent>
          {previewEmail && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <LeadCategoryBadge category={previewEmail.lead_category} />
                  <span className="rounded-md border border-white/10 bg-elevated px-2 py-0.5 text-[11px] text-slate-300">
                    {previewEmail.email_type}
                  </span>
                  {previewEmail.is_demo && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300">
                      <FlaskConical className="h-3 w-3" />
                      Demo Email (Not Sent)
                    </span>
                  )}
                </div>
                <DialogTitle className="pt-2">
                  {previewEmail.subject}
                </DialogTitle>
                <DialogDescription>
                  To: {previewEmail.recipient} • Status:{" "}
                  {previewEmail.delivery_status} •{" "}
                  {formatDateTime(previewEmail.timestamp)}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 whitespace-pre-wrap rounded-xl border border-white/10 bg-background/80 p-4 text-xs leading-relaxed text-slate-200">
                {previewEmail.body_preview}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <Link
                  href={`/leads/${previewEmail.lead_id}`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Open Associated Lead Analysis
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewEmail(null)}
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
