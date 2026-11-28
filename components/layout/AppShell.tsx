"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { WorkflowConnectionInfo } from "@/types/workflow";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

interface AdminLiveContextValue {
  connectionInfo: WorkflowConnectionInfo | null;
  dataRevision: number;
  triggerRefresh: () => void;
}

const AdminLiveContext = createContext<AdminLiveContextValue>({
  connectionInfo: null,
  dataRevision: 0,
  triggerRefresh: () => {},
});

export function useWorkflowConnection(): WorkflowConnectionInfo | null {
  return useContext(AdminLiveContext).connectionInfo;
}

export function useDataRevision(): number {
  return useContext(AdminLiveContext).dataRevision;
}

export function useTriggerDashboardRefresh(): () => void {
  return useContext(AdminLiveContext).triggerRefresh;
}

const ADMIN_ROUTE_PREFIXES = [
  "/dashboard",
  "/leads",
  "/analyze",
  "/workflow",
  "/analytics",
  "/activity",
  "/settings",
];

function isAdminRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return false;
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return true;
  }
  return ADMIN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showAdminChrome = isAdminRoute(pathname);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connectionInfo, setConnectionInfo] =
    useState<WorkflowConnectionInfo | null>(null);
  const [dataRevision, setDataRevision] = useState(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerRefresh = useCallback(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      setDataRevision((prev) => prev + 1);
    }, 120);
  }, []);

  const loadConnectionInfo = useCallback(async () => {
    try {
      const res = await fetch("/api/workflows/status", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as WorkflowConnectionInfo;
        setConnectionInfo(data);
      }
    } catch {
      // Ignore transient status error
    }
  }, []);

  useEffect(() => {
    if (!showAdminChrome) return;
    void loadConnectionInfo();
  }, [showAdminChrome, dataRevision, loadConnectionInfo]);

  // Single shared SSE subscription + focus/visibility sync across all admin widgets
  useEffect(() => {
    if (!showAdminChrome || typeof window === "undefined") return;

    let es: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      es = new EventSource("/api/dashboard/stream");
      es.addEventListener("update", () => {
        triggerRefresh();
      });
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      if (es) es.close();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [showAdminChrome, triggerRefresh]);

  if (!showAdminChrome) {
    return <>{children}</>;
  }

  return (
    <AdminLiveContext.Provider
      value={{ connectionInfo, dataRevision, triggerRefresh }}
    >
      <div className="flex min-h-screen w-full">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          connectionInfo={connectionInfo}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            onOpenMobileMenu={() => setMobileOpen(true)}
            connectionInfo={connectionInfo}
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-7">
            <div className="mx-auto max-w-[1440px]">{children}</div>
          </main>
        </div>
      </div>
    </AdminLiveContext.Provider>
  );
}
