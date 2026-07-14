import type { MethodType } from "./events.js";

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} kB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatBandwidth(bytesPerSec: number): string {
  if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} kB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export interface MethodTypeMeta {
  label: string;
  glyph: string;
  title: string;
}

const META: Record<MethodType, MethodTypeMeta> = {
  unary: { label: "unary", glyph: "→", title: "Unary" },
  server_streaming: { label: "server", glyph: "»", title: "Server streaming" },
  client_streaming: { label: "client", glyph: "«", title: "Client streaming" },
  bidi_streaming: { label: "bidi", glyph: "⇄", title: "Bidirectional streaming" },
};

export function methodTypeMeta(type: MethodType): MethodTypeMeta {
  return META[type];
}

export const ALL_METHOD_TYPES: MethodType[] = [
  "unary",
  "server_streaming",
  "client_streaming",
  "bidi_streaming",
];
