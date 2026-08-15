import { EventEmitter } from "events";

// Global singleton event emitter across hot-reloads
const globalForEvents = globalThis as unknown as {
  crmEvents: EventEmitter | undefined;
};

export const crmEvents = globalForEvents.crmEvents ?? new EventEmitter();
globalForEvents.crmEvents = crmEvents;
crmEvents.setMaxListeners(200);

export function notifyCrmUpdate(type: string, data?: any) {
  crmEvents.emit("update", { type, data, timestamp: Date.now() });
}
