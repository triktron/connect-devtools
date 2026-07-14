// Local mirror of the interceptor wire contract
// (packages/interceptor/src/protocol.ts). Kept independent so the panel has no
// dependency on @bufbuild/protobuf. Must stay in sync with the interceptor.

export const CHANNEL = "__CONNECT_RPC_DEVTOOLS__" as const;

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

export type MethodType =
  | "unary"
  | "server_streaming"
  | "client_streaming"
  | "bidi_streaming";

interface EventBase {
  channel: typeof CHANNEL;
  callId: string;
  t: number;
}

export type DevtoolsEvent =
  | (EventBase & {
      kind: "start";
      service: string;
      method: string;
      methodType: MethodType;
      header?: Record<string, string>;
    })
  | (EventBase & { kind: "request-message"; message: JsonValue })
  | (EventBase & { kind: "response-message"; message: JsonValue })
  | (EventBase & { kind: "end"; status: "ok"; durationMs: number; trailer?: Record<string, string> })
  | (EventBase & {
      kind: "error";
      code: number;
      codeName: string;
      message: string;
      stack?: string;
      durationMs: number;
    });

export function isDevtoolsEvent(value: unknown): value is DevtoolsEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { channel?: unknown }).channel === CHANNEL
  );
}
