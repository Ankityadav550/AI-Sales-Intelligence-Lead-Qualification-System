"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  FlaskConical,
  KeyRound,
  Mail,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  Shield,
  Webhook,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import {
  useDataRevision,
  useWorkflowConnection,
} from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/utils";
import type { WorkflowConnectionInfo } from "@/types/workflow";

export default function SettingsPage() {
  const sharedConnection = useWorkflowConnection();
  const dataRevision = useDataRevision();
  const [info, setInfo] = useState<WorkflowConnectionInfo | null>(
    sharedConnection
  );
  const [loading, setLoading] = useState(!sharedConnection);
  const [testing, setTesting] = useState(false);

  const loadStatus = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/workflows/status", { cache: "no-store" });
      if (res.ok) {
        setInfo((await res.json()) as WorkflowConnectionInfo);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sharedConnection && !info) {
      setInfo(sharedConnection);
      setLoading(false);
    }
  }, [sharedConnection, info]);

  useEffect(() => {
    void loadStatus(Boolean(sharedConnection) || dataRevision > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataRevision]);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/workflows/status", { method: "POST" });
      if (!res.ok) throw new Error("Connection test failed.");
      const data = (await res.json()) as WorkflowConnectionInfo;
      setInfo(data);
      if (data.status === "connected") toast.success(data.message);
      else if (data.status === "demo") toast.info(data.message);
      else toast.error(data.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed.");
    } finally {
      setTesting(false);
    }
  };

  if (loading || !info) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* n8n & Webhook Status */}
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Webhook className="h-4.5 w-4.5 text-primary" />
              n8n Connection &amp; Webhook Status
            </CardTitle>
            <CardDescription>
              All webhook URLs, secrets, and API keys remain strictly server-side.
            </CardDescription>
          </div>
          <Button
            onClick={handleTestConnection}
            disabled={testing}
            variant="secondary"
            size="sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${testing ? "animate-spin" : ""}`} />
            {testing ? "Testing..." : "Test Connection"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4">
              <p className="text-[11px] text-muted-foreground">n8n Status</p>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
                {info.status === "connected" ? (
                  <>
                    <Wifi className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">Connected</span>
                  </>
                ) : info.status === "disconnected" ? (
                  <>
                    <WifiOff className="h-4 w-4 text-red-400" />
                    <span className="text-red-300">Disconnected</span>
                  </>
                ) : (
                  <>
                    <FlaskConical className="h-4 w-4 text-violet-400" />
                    <span className="text-violet-300">Demo Mode</span>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4">
              <p className="text-[11px] text-muted-foreground">Webhook URL</p>
              <p className="mt-1.5 text-sm font-semibold text-foreground">
                {info.n8nConfigured ? "Configured" : "Unset"}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4">
              <p className="text-[11px] text-muted-foreground">
                Webhook / Callback Secret
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                {info.webhookSecretConfigured || info.callbackSecretConfigured
                  ? "Enabled"
                  : "Unset"}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4">
              <p className="text-[11px] text-muted-foreground">
                n8n Execution API
              </p>
              <p className="mt-1.5 text-sm font-semibold text-foreground">
                {info.n8nApiConfigured ? "Configured" : "Webhook Only"}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4">
              <p className="text-[11px] text-muted-foreground">
                Last Successful Run
              </p>
              <p className="mt-1.5 text-xs font-semibold text-foreground">
                {info.lastSuccessfulExecution
                  ? formatDateTime(info.lastSuccessfulExecution)
                  : "None yet"}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-background/70 p-4 text-xs text-slate-300">
            <p className="font-semibold text-foreground">Connection Diagnostic</p>
            <p className="mt-1">{info.message}</p>
          </div>
        </CardContent>
      </Card>

      {/* Database & Notifications */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4.5 w-4.5 text-indigo-400" />
              Database Connection Status
            </CardTitle>
            <CardDescription>
              Supabase PostgreSQL with local persistence fallback
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-elevated/45 p-3.5">
              <span className="text-muted-foreground">Active Engine</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {info.databaseMode === "supabase"
                  ? "Supabase PostgreSQL"
                  : "Local Store (.data/db.json)"}
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {info.databaseMode === "supabase"
                ? "Connected using server-side SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
                : "Using persistent local storage because SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="h-4.5 w-4.5 text-sky-400" />
              Email &amp; Telegram Integration Status
            </CardTitle>
            <CardDescription>
              Executed downstream by your existing n8n workflow nodes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-elevated/45 p-3">
              <span className="flex items-center gap-2 text-slate-200">
                <Mail className="h-3.5 w-3.5 text-amber-400" />
                Gmail Outreach Integration
              </span>
              <span className="font-medium text-muted-foreground">
                {info.emailIntegrationConfigured
                  ? "Active in n8n"
                  : "Simulated in Demo Mode"}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-elevated/45 p-3">
              <span className="flex items-center gap-2 text-slate-200">
                <Send className="h-3.5 w-3.5 text-sky-400" />
                Telegram Admin Notification
              </span>
              <span className="font-medium text-muted-foreground">
                {info.telegramIntegrationConfigured
                  ? "Active in n8n"
                  : "Simulated in Demo Mode"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security & Importable Workflow Guide */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <SettingsIcon className="h-4.5 w-4.5 text-purple-400" />
            Webhook Workflow File &amp; Security Guarantees
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4 space-y-1.5">
            <p className="font-semibold text-foreground">
              Webhook-Connected Workflow Export
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Import{" "}
              <code className="rounded bg-background px-1.5 py-0.5 text-primary">
                n8n/AI Sales Intelligence &amp; Lead Qualification System (Webhook Connected).json
              </code>{" "}
              into n8n. It preserves your Form Trigger and connects a POST Webhook Trigger into the exact same AI research, scoring, Sheets, Gmail, and Telegram flow without duplicating AI nodes.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-elevated/45 p-4 space-y-1.5">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Strict Mode &amp; Secret Isolation
            </p>
            <ul className="space-y-1 text-muted-foreground">
              <li>• Demo leads are never mixed into Real n8n Mode.</li>
              <li>• Missing n8n fields always render &ldquo;Not provided&rdquo;.</li>
              <li>• Zero secrets exposed via NEXT_PUBLIC_ variables.</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
