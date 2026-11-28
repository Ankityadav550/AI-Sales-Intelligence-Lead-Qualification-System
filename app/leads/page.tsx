"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  Download,
  Eye,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useDataRevision } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DemoBadge,
  LeadCategoryBadge,
  ProcessingStatusBadge,
} from "@/components/ui/lead-badges";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBudgetDisplay, formatShortDate } from "@/lib/utils";
import type { Lead, LeadStatus } from "@/types/lead";

const SALES_STATUS_OPTIONS: LeadStatus[] = [
  "New",
  "Contacted",
  "Meeting Scheduled",
  "Proposal Sent",
  "Converted",
  "Lost",
];

function LeadsTableContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? "";

  const dataRevision = useDataRevision();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [processingFilter, setProcessingFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"date" | "score">("date");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "10",
        sortBy,
        sortOrder,
        category: categoryFilter,
        processingStatus: processingFilter,
      });
      if (debouncedSearch.trim()) qs.set("search", debouncedSearch.trim());

      const res = await fetch(`/api/leads?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch leads.");
      const json = (await res.json()) as {
        items: Lead[];
        pagination: { page: number; totalPages: number; total: number };
      };
      setLeads(json.items);
      setTotalPages(json.pagination.totalPages);
      setTotalCount(json.pagination.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error loading leads";
      if (!silent) {
        setError(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page, sortBy, sortOrder, categoryFilter, processingFilter, debouncedSearch]);

  useEffect(() => {
    void fetchLeads(leads.length > 0 && dataRevision > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchLeads, dataRevision]);

  const hasProcessing = useMemo(
    () =>
      leads.some(
        (l) =>
          l.processing_status === "Processing" ||
          l.processing_status === "Submitted"
      ),
    [leads]
  );

  // Auto-refresh lead table while any visible lead is still Processing
  useEffect(() => {
    if (!hasProcessing) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void fetchLeads(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasProcessing, fetchLeads]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (leads.length === 0) return;
    const allSelected = leads.every((l) => selectedIds.has(l.id));
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(leads.map((l) => l.id)));
  };

  const handleStatusChange = async (id: string, status: LeadStatus) => {
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_status: status }),
      });
      if (!res.ok) throw new Error("Failed to update status.");
      setLeads((prev) =>
        prev.map((l) => (l.id === id ? { ...l, lead_status: status } : l))
      );
      toast.success(`Sales lifecycle updated to ${status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    }
  };

  const exportCsv = () => {
    const target =
      selectedIds.size > 0
        ? leads.filter((l) => selectedIds.has(l.id))
        : leads;
    if (target.length === 0) {
      toast.error("No leads available to export.");
      return;
    }

    const headers = [
      "Name",
      "Company",
      "Industry",
      "Website",
      "Email",
      "Phone",
      "Score",
      "Category",
      "Budget",
      "Estimated Project Value",
      "Processing Status",
      "Sales Lifecycle Status",
      "Submitted Date",
      "Demo",
    ];

    const escapeCsv = (val: unknown) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = target.map((l) =>
      [
        l.name,
        l.company_name,
        l.industry ?? "",
        l.website,
        l.email,
        l.phone,
        l.score ?? "",
        l.category ?? "",
        l.budget,
        l.estimated_project_value ?? "",
        l.processing_status,
        l.lead_status,
        l.created_at,
        l.is_demo ? "Yes" : "No",
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-sales-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${target.length} leads to CSV`);
  };

  const toggleSort = (field: "date" | "score") => {
    if (sortBy === field) {
      setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Lead Qualification Pipeline
          </h2>
          <p className="text-xs text-muted-foreground">
            {totalCount} lead(s) • workflow
            processing status and sales lifecycle status tracked separately
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
          </Button>
          <Button asChild size="sm">
            <Link href="/analyze">
              <Plus className="h-3.5 w-3.5" />
              Qualify New Lead
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, company, industry, solution..."
                className="h-9 pl-8 text-xs"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-background/80 px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                aria-label="Filter by HOT/WARM/COLD"
              >
                <option value="ALL">All Categories</option>
                <option value="HOT">HOT</option>
                <option value="WARM">WARM</option>
                <option value="COLD">COLD</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={processingFilter}
                onChange={(e) => {
                  setProcessingFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-white/10 bg-background/80 px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                aria-label="Filter by workflow status"
              >
                <option value="ALL">All Processing Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("ALL");
                  setProcessingFilter("ALL");
                  setPage(1);
                }}
              >
                <Filter className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-xl" />
              ))}
            </div>
          ) : error && leads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <AlertCircle className="h-8 w-8 text-danger" />
              <p className="mt-3 text-sm font-medium text-foreground">{error}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => void fetchLeads(false)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : leads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Users className="h-9 w-9 text-muted-foreground/60" />
              <p className="mt-3 text-sm font-medium text-foreground">
                {search.trim() ||
                categoryFilter !== "ALL" ||
                processingFilter !== "ALL"
                  ? "No matching leads found"
                  : "No leads yet — submit your first lead to begin AI qualification."}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {search.trim() ||
                categoryFilter !== "ALL" ||
                processingFilter !== "ALL"
                  ? "Adjust or reset your filters to view persisted leads."
                  : "All new submissions will appear here once queued and analyzed by n8n."}
              </p>
              {!search.trim() &&
                categoryFilter === "ALL" &&
                processingFilter === "ALL" && (
                  <Button asChild size="sm" className="mt-4">
                    <Link href="/analyze">
                      <Plus className="h-3.5 w-3.5" />
                      Submit First Lead
                    </Link>
                  </Button>
                )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-elevated/45 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <th className="w-10 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={
                          leads.length > 0 &&
                          leads.every((l) => selectedIds.has(l.id))
                        }
                        onChange={toggleSelectAll}
                        aria-label="Select all leads"
                        className="rounded border-white/20 bg-background accent-primary"
                      />
                    </th>
                    <th className="px-3 py-3.5 font-medium">Name</th>
                    <th className="px-3 py-3.5 font-medium">Company</th>
                    <th className="px-3 py-3.5 font-medium">Industry</th>
                    <th className="px-3 py-3.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("score")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Score
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3.5 font-medium">Category</th>
                    <th className="px-3 py-3.5 font-medium">Budget</th>
                    <th className="px-3 py-3.5 font-medium">Est. Project Value</th>
                    <th className="px-3 py-3.5 font-medium">Processing</th>
                    <th className="px-3 py-3.5 font-medium">Lifecycle</th>
                    <th className="px-3 py-3.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("date")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Submitted
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right font-medium">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {leads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="transition-colors hover:bg-elevated/40"
                      >
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(lead.id)}
                            onChange={() => toggleSelect(lead.id)}
                            aria-label={`Select ${lead.name}`}
                            className="rounded border-white/20 bg-background accent-primary"
                          />
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/leads/${lead.id}`}
                              className="font-semibold text-foreground hover:text-primary"
                            >
                              {lead.name}
                            </Link>
                            <DemoBadge isDemo={lead.is_demo} />
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {lead.email}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 font-medium text-slate-200">
                          {lead.company_name}
                        </td>
                        <td className="px-3 py-3.5 text-muted-foreground">
                          {lead.industry ?? "Not provided"}
                        </td>
                        <td className="px-3 py-3.5 font-mono font-bold text-foreground">
                          {lead.processing_status === "Processing" ||
                          lead.processing_status === "Submitted"
                            ? "Pending"
                            : lead.score !== null
                            ? `${lead.score}/10`
                            : "—"}
                        </td>
                        <td className="px-3 py-3.5">
                          <LeadCategoryBadge category={lead.category} />
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap font-medium text-slate-200">
                          {formatBudgetDisplay(lead.budget)}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-emerald-300/90">
                          {lead.estimated_project_value ?? "Not provided"}
                        </td>
                        <td className="px-3 py-3.5">
                          <ProcessingStatusBadge status={lead.processing_status} />
                        </td>
                        <td className="px-3 py-3.5">
                          <select
                            value={lead.lead_status}
                            onChange={(e) =>
                              void handleStatusChange(
                                lead.id,
                                e.target.value as LeadStatus
                              )
                            }
                            aria-label={`Lifecycle status for ${lead.name}`}
                            className="h-7 rounded-lg border border-white/10 bg-background px-2 text-[11px] text-foreground focus:border-primary focus:outline-none"
                          >
                            {SALES_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-muted-foreground">
                          {formatShortDate(lead.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/leads/${lead.id}`)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Analysis
                          </Button>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 text-xs text-muted-foreground">
              <span>
                Page {page} of {totalPages} ({totalCount} leads)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      }
    >
      <LeadsTableContent />
    </Suspense>
  );
}
