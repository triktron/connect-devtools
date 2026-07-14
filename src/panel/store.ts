import type { DevtoolsEvent, JsonValue, MethodType } from "./events.js";

export type CallStatus = "in-flight" | "ok" | "error";

export interface RecordedMessage {
  message: JsonValue;
  t: number;
  /** Approx serialized size, cached so the sliding-window sum stays cheap. */
  bytes: number;
  /** "up" = request (client -> server), "down" = response (server -> client). */
  dir: "up" | "down";
}

export interface CallRecord {
  callId: string;
  service: string;
  method: string;
  methodType: MethodType;
  status: CallStatus;
  code?: number;
  codeName?: string;
  errorMessage?: string;
  errorStack?: string;
  startedAt: number;
  durationMs?: number;
  header?: Record<string, string>;
  requestMessages: RecordedMessage[];
  responseMessages: RecordedMessage[];
  /** Approx bytes sent (request messages). */
  requestBytes: number;
  /** Approx bytes received (response messages). */
  responseBytes: number;
  /** requestBytes + responseBytes (used for the Size column). */
  bytesApprox: number;
}

export interface Metrics {
  requests: number;
  uploadBytes: number;
  downloadBytes: number;
  totalBytes: number;
  /** Average throughput over the trailing {@link BANDWIDTH_WINDOW_MS}, in bytes/sec. */
  bandwidthBytesPerSec: number;
}

/** Sliding window used for the average-bandwidth metric. */
export const BANDWIDTH_WINDOW_MS = 60_000;

export interface Filters {
  text: string;
  types: Set<MethodType>;
  onlyErrors: boolean;
}

/** Cap total retained calls to bound memory in long sessions. */
const MAX_CALLS = 1000;
/** Cap retained messages per streaming call. */
const MAX_MESSAGES_PER_CALL = 500;

const ALL_TYPES: MethodType[] = [
  "unary",
  "server_streaming",
  "client_streaming",
  "bidi_streaming",
];

type Listener = () => void;

export class CallStore {
  private calls: CallRecord[] = [];
  private byId = new Map<string, CallRecord>();
  private listeners = new Set<Listener>();

  selectedId: string | null = null;
  recording = true;
  preserveLog = false;
  filters: Filters = { text: "", types: new Set(ALL_TYPES), onlyErrors: false };

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  get all(): readonly CallRecord[] {
    return this.calls;
  }

  get selected(): CallRecord | null {
    return this.selectedId ? (this.byId.get(this.selectedId) ?? null) : null;
  }

  get inFlightCount(): number {
    let n = 0;
    for (const c of this.calls) if (c.status === "in-flight") n++;
    return n;
  }

  filtered(): CallRecord[] {
    const { text, types, onlyErrors } = this.filters;
    const needle = text.trim().toLowerCase();
    return this.calls.filter((c) => {
      if (!types.has(c.methodType)) return false;
      if (onlyErrors && c.status !== "error") return false;
      if (needle) {
        const hay = `${c.service}/${c.method}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }

  /** Aggregate transfer metrics across all recorded calls. */
  metrics(): Metrics {
    let uploadBytes = 0;
    let downloadBytes = 0;
    let minStart = Number.POSITIVE_INFINITY;

    const now = Date.now();
    const windowStart = now - BANDWIDTH_WINDOW_MS;
    let windowBytes = 0;

    for (const c of this.calls) {
      uploadBytes += c.requestBytes;
      downloadBytes += c.responseBytes;
      if (c.startedAt < minStart) minStart = c.startedAt;
      for (const m of c.requestMessages) if (m.t >= windowStart) windowBytes += m.bytes;
      for (const m of c.responseMessages) if (m.t >= windowStart) windowBytes += m.bytes;
    }

    // Divide by the elapsed portion of the window (so a young session isn't
    // understated by counting idle time before the first call).
    const effectiveStart = this.calls.length > 0 ? Math.max(windowStart, minStart) : now;
    const windowMs = Math.max(1, now - effectiveStart);
    const bandwidthBytesPerSec = this.calls.length > 0 ? (windowBytes / windowMs) * 1000 : 0;

    return {
      requests: this.calls.length,
      uploadBytes,
      downloadBytes,
      totalBytes: uploadBytes + downloadBytes,
      bandwidthBytesPerSec,
    };
  }

  apply(event: DevtoolsEvent): void {
    switch (event.kind) {
      case "start": {
        if (!this.recording) return;
        const record: CallRecord = {
          callId: event.callId,
          service: shortName(event.service),
          method: event.method,
          methodType: event.methodType,
          status: "in-flight",
          startedAt: event.t,
          header: event.header,
          requestMessages: [],
          responseMessages: [],
          requestBytes: 0,
          responseBytes: 0,
          bytesApprox: 0,
        };
        this.byId.set(record.callId, record);
        this.calls.push(record);
        this.evictIfNeeded();
        break;
      }
      case "request-message": {
        const c = this.byId.get(event.callId);
        if (!c) break;
        {
          const b = approxBytes(event.message);
          pushCapped(c.requestMessages, { message: event.message, t: event.t, bytes: b, dir: "up" });
          c.requestBytes += b;
          c.bytesApprox += b;
        }
        break;
      }
      case "response-message": {
        const c = this.byId.get(event.callId);
        if (!c) break;
        {
          const b = approxBytes(event.message);
          pushCapped(c.responseMessages, { message: event.message, t: event.t, bytes: b, dir: "down" });
          c.responseBytes += b;
          c.bytesApprox += b;
        }
        break;
      }
      case "end": {
        const c = this.byId.get(event.callId);
        if (!c) break;
        c.status = "ok";
        c.durationMs = event.durationMs;
        break;
      }
      case "error": {
        const c = this.byId.get(event.callId);
        if (!c) break;
        c.status = "error";
        c.code = event.code;
        c.codeName = event.codeName;
        c.errorMessage = event.message;
        c.errorStack = event.stack;
        c.durationMs = event.durationMs;
        break;
      }
    }
    this.notify();
  }

  clear(): void {
    this.calls = [];
    this.byId.clear();
    this.selectedId = null;
    this.notify();
  }

  onNavigated(): void {
    if (!this.preserveLog) this.clear();
  }

  select(id: string | null): void {
    this.selectedId = id;
    this.notify();
  }

  setRecording(on: boolean): void {
    this.recording = on;
    this.notify();
  }

  setPreserveLog(on: boolean): void {
    this.preserveLog = on;
    this.notify();
  }

  setTextFilter(text: string): void {
    this.filters = { ...this.filters, text };
    this.notify();
  }

  toggleType(type: MethodType): void {
    const types = new Set(this.filters.types);
    if (types.has(type)) types.delete(type);
    else types.add(type);
    this.filters = { ...this.filters, types };
    this.notify();
  }

  setOnlyErrors(on: boolean): void {
    this.filters = { ...this.filters, onlyErrors: on };
    this.notify();
  }

  private evictIfNeeded(): void {
    while (this.calls.length > MAX_CALLS) {
      const removed = this.calls.shift();
      if (removed) this.byId.delete(removed.callId);
    }
  }
}

function pushCapped(arr: RecordedMessage[], msg: RecordedMessage): void {
  arr.push(msg);
  if (arr.length > MAX_MESSAGES_PER_CALL) arr.shift();
}

function shortName(typeName: string): string {
  const dot = typeName.lastIndexOf(".");
  return dot >= 0 ? typeName.slice(dot + 1) : typeName;
}

function approxBytes(value: JsonValue): number {
  try {
    return JSON.stringify(value).length;
  } catch {
    return 0;
  }
}
