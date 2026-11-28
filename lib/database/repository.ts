import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { SeedDataset } from "@/lib/demo/seed";
import { isN8nConfigured } from "@/lib/n8n/client";
import { emitDataChange } from "@/lib/realtime/dataBus";
import type { ActivityEvent, EmailLog, Lead, LeadStatus } from "@/types/lead";
import type { WorkflowExecution, WorkflowLog } from "@/types/workflow";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function getSupabaseUrl(): string {
  return (
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    ""
  );
}

function getSupabaseClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    getSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

let writeLock: Promise<void> = Promise.resolve();

async function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = writeLock;
  let release!: () => void;
  writeLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

function emptyDataset(): SeedDataset {
  return {
    leads: [],
    executions: [],
    workflowLogs: [],
    emailLogs: [],
    activities: [],
  };
}

async function readLocalStore(): Promise<SeedDataset> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<SeedDataset>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      executions: Array.isArray(parsed.executions) ? parsed.executions : [],
      workflowLogs: Array.isArray(parsed.workflowLogs) ? parsed.workflowLogs : [],
      emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    const initial = emptyDataset();
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

async function writeLocalStore(data: SeedDataset): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DB_FILE);
}

async function expireStaleProcessingLeadsLocal(): Promise<void> {
  const timeoutMs = Number(process.env.N8N_PROCESSING_TIMEOUT_MS) || 300_000;
  const now = Date.now();
  const quickStore = await readLocalStore();
  const hasPotentiallyExpired = quickStore.leads.some((lead) => {
    if (
      lead.is_demo ||
      (lead.processing_status !== "Processing" &&
        lead.processing_status !== "Submitted")
    ) {
      return false;
    }
    const started = new Date(
      lead.workflow_started_at ?? lead.created_at
    ).getTime();
    return Number.isFinite(started) && now - started > timeoutMs;
  });
  if (!hasPotentiallyExpired) return;

  await withFileLock(async () => {
    const store = await readLocalStore();
    let changed = false;
    for (let i = 0; i < store.leads.length; i++) {
      const lead = store.leads[i];
      if (
        !lead.is_demo &&
        (lead.processing_status === "Processing" ||
          lead.processing_status === "Submitted")
      ) {
        const started = new Date(
          lead.workflow_started_at ?? lead.created_at
        ).getTime();
        if (Number.isFinite(started) && now - started > timeoutMs) {
          const timeoutIso = new Date(now).toISOString();
          const msg = `Workflow callback timeout: n8n did not deliver a completion callback within ${Math.round(timeoutMs / 60000)} minute(s).`;
          store.leads[i] = {
            ...lead,
            processing_status: "Failed",
            workflow_completed_at: timeoutIso,
            updated_at: timeoutIso,
          };
          const execIdx = store.executions.findIndex(
            (e) =>
              e.lead_id === lead.id &&
              (e.status === "Running" || e.status === "Waiting")
          );
          if (execIdx !== -1) {
            store.executions[execIdx] = {
              ...store.executions[execIdx],
              status: "Failed",
              completed_at: timeoutIso,
              duration: now - started,
              error_message: msg,
            };
          }
          store.activities.unshift({
            id: crypto.randomUUID(),
            lead_id: lead.id,
            execution_id: lead.n8n_execution_id,
            event_type: "Workflow error",
            title: "Workflow callback timed out",
            description: msg,
            lead_name: lead.name,
            company_name: lead.company_name,
            category: null,
            is_demo: false,
            created_at: timeoutIso,
          });
          changed = true;
        }
      }
    }
    if (changed) {
      await writeLocalStore(store);
      emitDataChange("execution_updated");
    }
  });
}

/**
 * Mode-isolated database repository:
 * - When n8n is connected (Real Mode), NEVER mixes or exposes demo leads.
 * - When n8n is NOT connected (Demo Mode), exposes only demo leads.
 */
export const dbRepository = {
  async listLeads(): Promise<Lead[]> {
    const realMode = isN8nConfigured();
    const supabase = getSupabaseClient();

    if (supabase) {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("is_demo", !realMode)
        .order("created_at", { ascending: false });
      if (error) throw new Error(`Supabase listLeads failed: ${error.message}`);
      return (data ?? []) as Lead[];
    }

    if (realMode) {
      await expireStaleProcessingLeadsLocal();
    }
    const store = await readLocalStore();
    return store.leads
      .filter((l) => l.is_demo === !realMode)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  },

  async findRecentDuplicateLead(
    email: string,
    companyName: string,
    windowMs = 60_000
  ): Promise<Lead | null> {
    const leads = await this.listLeads();
    const cutoff = Date.now() - windowMs;
    return (
      leads.find(
        (l) =>
          l.email.toLowerCase() === email.toLowerCase() &&
          l.company_name.toLowerCase() === companyName.toLowerCase() &&
          new Date(l.created_at).getTime() >= cutoff
      ) ?? null
    );
  },

  async getLeadById(id: string): Promise<Lead | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(`Supabase getLeadById failed: ${error.message}`);
      return (data as Lead | null) ?? null;
    }
    if (isN8nConfigured()) {
      await expireStaleProcessingLeadsLocal();
    }
    const store = await readLocalStore();
    return store.leads.find((l) => l.id === id) ?? null;
  },

  async createLead(lead: Lead): Promise<Lead> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("leads")
        .insert(lead)
        .select("*")
        .single();
      if (error) throw new Error(`Supabase createLead failed: ${error.message}`);
      emitDataChange("lead_created", lead.id);
      return data as Lead;
    }
    const created = await withFileLock(async () => {
      const store = await readLocalStore();
      store.leads.unshift(lead);
      await writeLocalStore(store);
      return lead;
    });
    emitDataChange("lead_created", created.id);
    return created;
  },

  async updateLead(id: string, patch: Partial<Lead>): Promise<Lead | null> {
    const updatedPatch = {
      ...patch,
      updated_at: new Date().toISOString(),
    };
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("leads")
        .update(updatedPatch)
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(`Supabase updateLead failed: ${error.message}`);
      if (data) emitDataChange("lead_updated", id);
      return (data as Lead | null) ?? null;
    }
    const updated = await withFileLock(async () => {
      const store = await readLocalStore();
      const idx = store.leads.findIndex((l) => l.id === id);
      if (idx === -1) return null;
      store.leads[idx] = { ...store.leads[idx], ...updatedPatch };
      await writeLocalStore(store);
      return store.leads[idx];
    });
    if (updated) emitDataChange("lead_updated", id);
    return updated;
  },

  async updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | null> {
    return this.updateLead(id, { lead_status: status });
  },

  async deleteLead(id: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) throw new Error(`Supabase deleteLead failed: ${error.message}`);
      emitDataChange("lead_deleted", id);
      return true;
    }
    const removed = await withFileLock(async () => {
      const store = await readLocalStore();
      const before = store.leads.length;
      store.leads = store.leads.filter((l) => l.id !== id);
      if (store.leads.length === before) return false;
      const removedExecIds = new Set(
        store.executions
          .filter((e) => e.lead_id === id)
          .map((e) => e.n8n_execution_id)
      );
      store.executions = store.executions.filter((e) => e.lead_id !== id);
      store.workflowLogs = store.workflowLogs.filter(
        (l) => !removedExecIds.has(l.execution_id) && l.lead_id !== id
      );
      store.emailLogs = store.emailLogs.filter((e) => e.lead_id !== id);
      store.activities = store.activities.filter((a) => a.lead_id !== id);
      await writeLocalStore(store);
      return true;
    });
    if (removed) emitDataChange("lead_deleted", id);
    return removed;
  },

  async createExecution(execution: WorkflowExecution): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { lead_name, company_name, category, score, logs, ...dbRow } =
        execution;
      void lead_name;
      void company_name;
      void category;
      void score;
      void logs;
      const { error } = await supabase.from("workflow_executions").insert(dbRow);
      if (error)
        throw new Error(`Supabase createExecution failed: ${error.message}`);
      emitDataChange("execution_updated", execution.lead_id);
      return;
    }
    await withFileLock(async () => {
      const store = await readLocalStore();
      store.executions.unshift(execution);
      await writeLocalStore(store);
    });
    emitDataChange("execution_updated", execution.lead_id);
  },

  async updateExecution(
    executionId: string,
    patch: Partial<WorkflowExecution>
  ): Promise<WorkflowExecution | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { lead_name, company_name, category, score, logs, ...dbPatch } =
        patch;
      void lead_name;
      void company_name;
      void category;
      void score;
      void logs;
      const { data, error } = await supabase
        .from("workflow_executions")
        .update(dbPatch)
        .eq("n8n_execution_id", executionId)
        .select("*")
        .maybeSingle();
      if (error)
        throw new Error(`Supabase updateExecution failed: ${error.message}`);
      if (data) emitDataChange("execution_updated", (data as WorkflowExecution).lead_id);
      return (data as WorkflowExecution | null) ?? null;
    }
    const updated = await withFileLock(async () => {
      const store = await readLocalStore();
      const idx = store.executions.findIndex(
        (e) => e.n8n_execution_id === executionId
      );
      if (idx === -1) return null;
      store.executions[idx] = { ...store.executions[idx], ...patch };
      await writeLocalStore(store);
      return store.executions[idx];
    });
    if (updated) emitDataChange("execution_updated", updated.lead_id);
    return updated;
  },

  async appendWorkflowLogs(logs: WorkflowLog[]): Promise<void> {
    if (logs.length === 0) return;
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("workflow_logs").insert(logs);
      if (error)
        throw new Error(`Supabase appendWorkflowLogs failed: ${error.message}`);
      emitDataChange("execution_updated", logs[0]?.lead_id);
      return;
    }
    await withFileLock(async () => {
      const store = await readLocalStore();
      store.workflowLogs.push(...logs);
      await writeLocalStore(store);
    });
    emitDataChange("execution_updated", logs[0]?.lead_id);
  },

  async listExecutions(limit = 30): Promise<WorkflowExecution[]> {
    const realMode = isN8nConfigured();
    const targetMode = realMode ? "n8n" : "demo";
    const supabase = getSupabaseClient();

    if (supabase) {
      const { data: execs, error } = await supabase
        .from("workflow_executions")
        .select("*")
        .eq("mode", targetMode)
        .order("started_at", { ascending: false })
        .limit(limit);
      if (error)
        throw new Error(`Supabase listExecutions failed: ${error.message}`);

      const execIds = (execs ?? []).map((e) => e.n8n_execution_id);
      const leadIds = (execs ?? []).map((e) => e.lead_id);

      const [{ data: logs }, { data: leads }] = await Promise.all([
        execIds.length
          ? supabase
              .from("workflow_logs")
              .select("*")
              .in("execution_id", execIds)
              .order("timestamp", { ascending: true })
          : Promise.resolve({ data: [] }),
        leadIds.length
          ? supabase
              .from("leads")
              .select("id, name, company_name, category, score")
              .in("id", leadIds)
          : Promise.resolve({ data: [] }),
      ]);

      const leadMap = new Map((leads ?? []).map((l) => [l.id, l]));
      const logMap = new Map<string, WorkflowLog[]>();
      for (const log of (logs ?? []) as WorkflowLog[]) {
        const arr = logMap.get(log.execution_id) ?? [];
        arr.push(log);
        logMap.set(log.execution_id, arr);
      }

      return ((execs ?? []) as WorkflowExecution[]).map((exec) => {
        const l = leadMap.get(exec.lead_id);
        return {
          ...exec,
          lead_name: l?.name ?? exec.lead_name,
          company_name: l?.company_name ?? exec.company_name,
          category: l?.category ?? exec.category,
          score: l?.score ?? exec.score,
          logs: logMap.get(exec.n8n_execution_id) ?? [],
        };
      });
    }

    const store = await readLocalStore();
    const leadMap = new Map(store.leads.map((l) => [l.id, l]));
    const logMap = new Map<string, WorkflowLog[]>();
    for (const log of store.workflowLogs) {
      const arr = logMap.get(log.execution_id) ?? [];
      arr.push(log);
      logMap.set(log.execution_id, arr);
    }
    for (const arr of logMap.values()) {
      arr.sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
    }
    return store.executions
      .filter((e) => e.mode === targetMode)
      .sort(
        (a, b) =>
          new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
      )
      .slice(0, limit)
      .map((exec) => {
        const lead = leadMap.get(exec.lead_id);
        return {
          ...exec,
          lead_name: lead?.name ?? exec.lead_name,
          company_name: lead?.company_name ?? exec.company_name,
          category: lead?.category ?? exec.category,
          score: lead?.score ?? exec.score,
          logs: logMap.get(exec.n8n_execution_id) ?? [],
        };
      });
  },

  async getLastCompletedExecutionAt(): Promise<string | null> {
    const realMode = isN8nConfigured();
    const targetMode = realMode ? "n8n" : "demo";
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("workflow_executions")
        .select("completed_at")
        .eq("status", "Completed")
        .eq("mode", targetMode)
        .order("completed_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return (data?.completed_at as string | undefined) ?? null;
    }
    const store = await readLocalStore();
    let latest: string | null = null;
    let latestMs = -1;
    for (const exec of store.executions) {
      if (exec.status === "Completed" && exec.mode === targetMode && exec.completed_at) {
        const ms = new Date(exec.completed_at).getTime();
        if (ms > latestMs) {
          latestMs = ms;
          latest = exec.completed_at;
        }
      }
    }
    return latest;
  },

  async getExecutionById(idOrExecId: string): Promise<WorkflowExecution | null> {
    const execs = await this.listExecutions(200);
    return (
      execs.find(
        (e) => e.n8n_execution_id === idOrExecId || e.id === idOrExecId
      ) ?? null
    );
  },

  async commitCompletedCallback(params: {
    leadId: string;
    leadPatch: Partial<Lead>;
    executionId?: string | null;
    executionPatch?: Partial<WorkflowExecution>;
    workflowLogs?: WorkflowLog[];
    emailLog?: EmailLog;
    activities?: ActivityEvent[];
  }): Promise<Lead | null> {
    const updatedLeadPatch: Partial<Lead> = {
      ...params.leadPatch,
      updated_at: new Date().toISOString(),
    };
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: updatedLead, error: leadErr } = await supabase
        .from("leads")
        .update(updatedLeadPatch)
        .eq("id", params.leadId)
        .select("*")
        .maybeSingle();
      if (leadErr) {
        throw new Error(`Supabase commitCompletedCallback failed: ${leadErr.message}`);
      }
      const ops: Promise<unknown>[] = [];
      if (params.executionId && params.executionPatch) {
        const { lead_name, company_name, category, score, logs, ...dbExecPatch } =
          params.executionPatch;
        void lead_name;
        void company_name;
        void category;
        void score;
        void logs;
        ops.push(
          Promise.resolve(
            supabase
              .from("workflow_executions")
              .update(dbExecPatch)
              .eq("n8n_execution_id", params.executionId)
          )
        );
      }
      if (params.workflowLogs && params.workflowLogs.length > 0) {
        ops.push(
          Promise.resolve(supabase.from("workflow_logs").insert(params.workflowLogs))
        );
      }
      if (params.emailLog) {
        const { lead_name, company_name, ...dbEmailRow } = params.emailLog;
        void lead_name;
        void company_name;
        ops.push(Promise.resolve(supabase.from("email_logs").insert(dbEmailRow)));
      }
      if (params.activities && params.activities.length > 0) {
        ops.push(
          Promise.resolve(supabase.from("activity_events").insert(params.activities))
        );
      }
      await Promise.all(ops);
      emitDataChange("lead_updated", params.leadId);
      return (updatedLead as Lead | null) ?? null;
    }

    const updated = await withFileLock(async () => {
      const store = await readLocalStore();
      const leadIdx = store.leads.findIndex((l) => l.id === params.leadId);
      if (leadIdx === -1) return null;

      store.leads[leadIdx] = { ...store.leads[leadIdx], ...updatedLeadPatch };

      if (params.executionId && params.executionPatch) {
        const execIdx = store.executions.findIndex(
          (e) => e.n8n_execution_id === params.executionId
        );
        if (execIdx !== -1) {
          store.executions[execIdx] = {
            ...store.executions[execIdx],
            ...params.executionPatch,
          };
        }
      }
      if (params.workflowLogs && params.workflowLogs.length > 0) {
        store.workflowLogs.push(...params.workflowLogs);
      }
      if (params.emailLog) {
        store.emailLogs.unshift(params.emailLog);
      }
      if (params.activities && params.activities.length > 0) {
        store.activities.unshift(...params.activities);
      }

      await writeLocalStore(store);
      return store.leads[leadIdx];
    });

    if (updated) {
      emitDataChange("lead_updated", params.leadId);
    }
    return updated;
  },

  async listExecutionSummaries(limit = 100): Promise<WorkflowExecution[]> {
    const realMode = isN8nConfigured();
    const targetMode = realMode ? "n8n" : "demo";
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("workflow_executions")
        .select("id, lead_id, n8n_execution_id, status, current_stage, mode, telemetry_source, started_at, completed_at, duration")
        .eq("mode", targetMode)
        .order("started_at", { ascending: false })
        .limit(limit);
      if (error)
        throw new Error(`Supabase listExecutionSummaries failed: ${error.message}`);
      return (data ?? []) as WorkflowExecution[];
    }
    const store = await readLocalStore();
    return store.executions
      .filter((e) => e.mode === targetMode)
      .sort(
        (a, b) =>
          new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
      )
      .slice(0, limit);
  },

  async createEmailLog(email: EmailLog): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { lead_name, company_name, ...dbRow } = email;
      void lead_name;
      void company_name;
      const { error } = await supabase.from("email_logs").insert(dbRow);
      if (error)
        throw new Error(`Supabase createEmailLog failed: ${error.message}`);
      emitDataChange("email_logged", email.lead_id);
      return;
    }
    await withFileLock(async () => {
      const store = await readLocalStore();
      store.emailLogs.unshift(email);
      await writeLocalStore(store);
    });
    emitDataChange("email_logged", email.lead_id);
  },

  async listEmailLogs(): Promise<EmailLog[]> {
    const realMode = isN8nConfigured();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: emails, error } = await supabase
        .from("email_logs")
        .select("*")
        .eq("is_demo", !realMode)
        .order("timestamp", { ascending: false });
      if (error)
        throw new Error(`Supabase listEmailLogs failed: ${error.message}`);
      const { data: leads } = await supabase
        .from("leads")
        .select("id, name, company_name")
        .eq("is_demo", !realMode);
      const leadMap = new Map((leads ?? []).map((l) => [l.id, l]));
      return ((emails ?? []) as EmailLog[]).map((em) => {
        const l = leadMap.get(em.lead_id);
        return {
          ...em,
          lead_name: l?.name ?? em.lead_name,
          company_name: l?.company_name ?? em.company_name,
        };
      });
    }

    const store = await readLocalStore();
    const leadMap = new Map(store.leads.map((l) => [l.id, l]));
    return store.emailLogs
      .filter((e) => e.is_demo === !realMode)
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .map((em) => {
        const l = leadMap.get(em.lead_id);
        return {
          ...em,
          lead_name: l?.name ?? em.lead_name,
          company_name: l?.company_name ?? em.company_name,
        };
      });
  },

  async appendActivities(events: ActivityEvent[]): Promise<void> {
    if (events.length === 0) return;
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("activity_events").insert(events);
      if (error)
        throw new Error(`Supabase appendActivities failed: ${error.message}`);
      emitDataChange("activity_logged", events[0]?.lead_id ?? undefined);
      return;
    }
    await withFileLock(async () => {
      const store = await readLocalStore();
      store.activities.unshift(...events);
      await writeLocalStore(store);
    });
    emitDataChange("activity_logged", events[0]?.lead_id ?? undefined);
  },

  async listActivities(limit = 30): Promise<ActivityEvent[]> {
    const realMode = isN8nConfigured();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("activity_events")
        .select("*")
        .eq("is_demo", !realMode)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error)
        throw new Error(`Supabase listActivities failed: ${error.message}`);
      return (data ?? []) as ActivityEvent[];
    }

    const store = await readLocalStore();
    return store.activities
      .filter((a) => a.is_demo === !realMode)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, limit);
  },
};
