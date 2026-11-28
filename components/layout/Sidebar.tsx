"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  LayoutDashboard,
  Mail,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkflowConnectionInfo } from "@/types/workflow";

export const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: Users },
  { label: "AI Analysis", href: "/analyze", icon: Sparkles },
  { label: "Workflow Monitor", href: "/workflow", icon: GitBranch },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Email Activity", href: "/activity", icon: Mail },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  connectionInfo: WorkflowConnectionInfo | null;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  connectionInfo,
}: SidebarProps) {
  const pathname = usePathname();
  const status = connectionInfo?.status ?? "demo";

  const statusConfig =
    status === "connected"
      ? {
          label: "n8n Connected",
          dotClass: "bg-success shadow-[0_0_8px_#22C55E]",
          pillClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
        }
      : status === "disconnected"
      ? {
          label: "Disconnected",
          dotClass: "bg-danger shadow-[0_0_8px_#EF4444]",
          pillClass: "border-red-500/30 bg-red-500/10 text-red-300",
        }
      : {
          label: "Demo Mode",
          dotClass: "bg-violet-400 shadow-[0_0_8px_#8B5CF6]",
          pillClass: "border-violet-500/30 bg-violet-500/10 text-violet-300",
        };

  const renderContent = (isMobile = false) => {
    const isCollapsed = isMobile ? false : collapsed;
    return (
      <div className="flex h-full flex-col justify-between border-r border-white/[0.07] bg-surface/95 backdrop-blur-md">
        <div>
          {/* Logo Header */}
          <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-4">
            <Link
              href="/dashboard"
              onClick={isMobile ? onCloseMobile : undefined}
              className="flex items-center gap-3 overflow-hidden"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-glow">
                <Zap className="h-4.5 w-4.5" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                    AI Sales Intelligence
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    Lead Qualification OS
                  </p>
                </div>
              )}
            </Link>
            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-elevated hover:text-foreground"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground lg:inline-flex"
                aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Primary Action CTA */}
          <div className="p-3">
            <Link
              href="/analyze"
              onClick={isMobile ? onCloseMobile : undefined}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent py-2.5 text-xs font-semibold text-white shadow-glow transition-all hover:brightness-110",
                isCollapsed ? "px-2" : "px-3.5"
              )}
              title="Qualify a New Lead"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>Qualify New Lead</span>}
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 px-3 py-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href === "/leads" && pathname.startsWith("/leads/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={isMobile ? onCloseMobile : undefined}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                    isCollapsed && "justify-center px-2",
                    isActive
                      ? "bg-primary/15 text-foreground shadow-[inset_0_0_0_1px_rgba(99,102,241,0.3)]"
                      : "text-muted-foreground hover:bg-elevated/70 hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-gradient-to-b from-primary to-accent" />
                  )}
                  <Icon
                    className={cn(
                      "h-4.5 w-4.5 shrink-0 transition-colors",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground"
                    )}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status & Profile */}
        <div className="space-y-3 border-t border-white/[0.07] p-3">
          {!isCollapsed ? (
            <Link
              href="/settings"
              onClick={isMobile ? onCloseMobile : undefined}
              className={cn(
                "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors hover:brightness-110",
                statusConfig.pillClass
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <span
                  className={cn("h-2 w-2 rounded-full", statusConfig.dotClass)}
                />
                {statusConfig.label}
              </span>
              <span className="text-[10px] opacity-75">
                {connectionInfo?.databaseMode === "supabase" ? "PG" : "Local"}
              </span>
            </Link>
          ) : (
            <Link
              href="/settings"
              title={statusConfig.label}
              className="flex justify-center py-1"
            >
              <span
                className={cn("h-2.5 w-2.5 rounded-full", statusConfig.dotClass)}
              />
            </Link>
          )}

          <div
            className={cn(
              "flex items-center gap-3 rounded-xl bg-elevated/50 p-2.5",
              isCollapsed && "justify-center p-2"
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/30 to-purple-500/30 text-xs font-bold text-indigo-200 ring-1 ring-white/10">
              AA
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  AI Agency Ops
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  Sales Intelligence Admin
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 transition-all duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-68 max-w-[82vw]">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
