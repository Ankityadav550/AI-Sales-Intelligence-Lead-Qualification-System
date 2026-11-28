import { EventEmitter } from "node:events";

export type DataChangeReason =
  | "lead_created"
  | "lead_updated"
  | "lead_deleted"
  | "execution_updated"
  | "email_logged"
  | "activity_logged";

export interface DataChangeEvent {
  revision: number;
  reason: DataChangeReason;
  leadId?: string;
  timestamp: string;
}

interface GlobalBusState {
  emitter: EventEmitter;
  revision: number;
}

const globalForBus = globalThis as typeof globalThis & {
  __aiSalesDataBus?: GlobalBusState;
};

function getBus(): GlobalBusState {
  if (!globalForBus.__aiSalesDataBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    globalForBus.__aiSalesDataBus = {
      emitter,
      revision: 0,
    };
  }
  return globalForBus.__aiSalesDataBus;
}

export function getDataRevision(): number {
  return getBus().revision;
}

export function emitDataChange(reason: DataChangeReason, leadId?: string): void {
  const bus = getBus();
  bus.revision += 1;
  const event: DataChangeEvent = {
    revision: bus.revision,
    reason,
    leadId,
    timestamp: new Date().toISOString(),
  };
  bus.emitter.emit("change", event);
}

export function subscribeDataChanges(
  listener: (event: DataChangeEvent) => void
): () => void {
  const bus = getBus();
  bus.emitter.on("change", listener);
  return () => {
    bus.emitter.off("change", listener);
  };
}
