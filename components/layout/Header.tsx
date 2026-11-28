"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  Sparkles,
  User,
  Wifi,
  WifiOff,
  FlaskConical,
  Settings,
  GitBranch,
} from "lucide-react";
import { useDataRevision } from "@/components/layout/AppShell";
import { formatRelativeTime } from "@/lib/utils";
import type { ActivityEvent } from "@/types/lead";
import type { WorkflowConnectionInfo } from "@/types/workflow";

function getRouteMeta(pathname: string): { title: string; breadcrumb: string[] } {
  if (pathname.startsWith("/dashboard")) {
    return { title: "Executive Overview", breadcrumb: ["Platform", "Overview"] };
  }
  if (pathname === "/leads") {
    return { title: "Lead Pipeline", breadcrumb: ["Platform", "Leads"] };
  }
  if (pathname.startsWith("/leads/")) {
    return {
      title: "AI Lead Intelligence",
      breadcrumb: ["Platform", "Leads", "Analysis"],
    };
  }
  if (pathname.startsWith("/analyze")) {
    return {
      title: "Qualify a New Lead",
      breadcrumb: ["Platform", "AI Analysis"],
    };
  }
  if (pathname.startsWith("/workflow")) {
    return {
      title: "n8n Workflow Monitor",
      breadcrumb: ["Platform", "Workflow Monitor"],
    };
  }
  if (pathname.startsWith("/analytics")) {
    return {
      title: "Revenue & AI Analytics",
      breadcrumb: ["Platform", "Analytics"],
    };
  }
  if (pathname.startsWith("/activity")) {
    return {
      title: "Email & Automation Activity",
      breadcrumb: ["Platform", "Email Activity"],
    };
  }
  if (pathname.startsWith("/settings")) {
    return {
      title: "Platform Settings",
      breadcrumb: ["Platform", "Settings"],
    };
  }
  return { title: "AI Sales Intelligence", breadcrumb: ["Platform"] };
}

interface HeaderProps {
  onOpenMobileMenu: () => void;
  connectionInfo: WorkflowConnectionInfo | null;
}

export function Header({ onOpenMobileMenu, connectionInfo }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dataRevision = useDataRevision();
  const { title, breadcrumb } = getRouteMeta(pathname);

  const [searchTerm, setSearchTerm] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentEvents, setRecentEvents] = useState<ActivityEvent[]>([]);
  const [lastSeenEventId, setLastSeenEventId] = useState<string | null>(null);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/activity?limit=6", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { activities?: ActivityEvent[] };
        setRecentEvents(data.activities ?? []);
      }
    } catch {
      // Ignore transient notification fetch error
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [dataRevision, loadNotifications]);

  const hasUnseenNotifs =
    recentEvents.length > 0 && recentEvents[0].id !== lastSeenEventId;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/leads?search=${encodeURIComponent(q)}` : "/leads");
  };

  const connStatus = connectionInfo?.status ?? "demo";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex rounded-lg p-2 text-muted-foreground hover:bg-elevated hover:text-foreground lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
            {breadcrumb.map((part, idx) => (
              <span key={part} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                <span
                  className={
                    idx === breadcrumb.length - 1 ? "text-slate-300" : ""
                  }
                >
                  {part}
                </span>
              </span>
            ))}
          </div>
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      {/* Right Header Controls */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Global Search */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search leads, companies..."
            className="h-9 w-56 rounded-lg border border-white/10 bg-surface/90 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 lg:w-64"
          />
        </form>

        {/* Connection Status Pill */}
        <Link
          href="/settings"
          title={connectionInfo?.message ?? "Workflow connection status"}
          className={
            connStatus === "connected"
              ? "hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 sm:inline-flex"
              : connStatus === "disconnected"
              ? "hidden items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 sm:inline-flex"
              : "hidden items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20 sm:inline-flex"
          }
        >
          {connStatus === "connected" ? (
            <>
              <Wifi className="h-3.5 w-3.5" />
              <span>Connected</span>
            </>
          ) : connStatus === "disconnected" ? (
            <>
              <WifiOff className="h-3.5 w-3.5" />
              <span>Disconnected</span>
            </>
          ) : (
            <>
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Demo Mode</span>
            </>
          )}
        </Link>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) {
                if (recentEvents[0]?.id) {
                  setLastSeenEventId(recentEvents[0].id);
                }
                void loadNotifications();
              }
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {hasUnseenNotifs && (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/12 bg-surface p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-foreground">
                  Automation Notifications
                </span>
                <Link
                  href="/activity"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-72 space-y-1.5 overflow-y-auto">
                {recentEvents.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No recent workflow events.
                  </p>
                ) : (
                  recentEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      href={ev.lead_id ? `/leads/${ev.lead_id}` : "/activity"}
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-xl border border-white/[0.05] bg-elevated/50 p-2.5 transition-colors hover:bg-elevated"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-foreground">
                          {ev.title}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {formatRelativeTime(ev.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                        {ev.description}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-elevated"
            aria-label="Profile menu"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/20 text-primary">
              <User className="h-3.5 w-3.5" />
            </span>
            <span className="hidden sm:inline">Agency Admin</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-white/12 bg-surface p-2 shadow-2xl">
              <div className="border-b border-white/[0.07] px-2.5 py-2">
                <p className="text-xs font-semibold text-foreground">
                  AI Sales Intelligence
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Intelligent Lead Qualification
                </p>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  href="/analyze"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-elevated"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Qualify New Lead
                </Link>
                <Link
                  href="/workflow"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-elevated"
                >
                  <GitBranch className="h-3.5 w-3.5 text-accent" />
                  Workflow Monitor
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-elevated"
                >
                  <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                  Integrations & Settings
                </Link>
                <Link
                  href="/"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-elevated"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  Public Agency Site
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setProfileOpen(false);
                    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(
                      () => {}
                    );
                    router.replace("/admin/login");
                    router.refresh();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-red-300 hover:bg-red-500/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
