// Convert a proto3-JSON value (as produced by @bufbuild/protobuf `toJson`) into
// protobuf text format (textproto) for human-readable display. Schema-free: we
// rely on the fact that proto3 JSON is already self-describing enough for a
// debugger (enums -> names, int64 -> decimal strings, bytes -> base64, messages
// -> objects, repeated -> arrays). Documented approximations:
//   - maps and nested messages both arrive as JSON objects, so maps render as a
//     nested block rather than the `key:/value:` entry form.
//   - enum-name vs string is a heuristic (SCREAMING_SNAKE_CASE -> bare ident).
//   - bytes render as a quoted base64 string.

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

const ENUM_LIKE = /^[A-Z][A-Z0-9_]*$/;
const INT_LIKE = /^-?\d+$/;

export function toTextproto(value: unknown): string {
  const v = value as Json;
  if (v === null || v === undefined) return "";
  if (typeof v !== "object" || Array.isArray(v)) {
    // Not a message at the top level — just format the scalar/array.
    return Array.isArray(v) ? v.map((x) => formatScalar(x)).join("\n") : formatScalar(v);
  }
  const lines: string[] = [];
  emitMessage(lines, v, 0);
  return lines.join("\n");
}

function emitMessage(lines: string[], obj: { [k: string]: Json }, indent: number): void {
  for (const [key, value] of Object.entries(obj)) {
    emitField(lines, key, value, indent);
  }
}

function emitField(lines: string[], name: string, value: Json, indent: number): void {
  if (value === null || value === undefined) return;
  const pad = "  ".repeat(indent);

  if (Array.isArray(value)) {
    // Repeated field: repeat the field name once per element.
    for (const item of value) emitField(lines, name, item, indent);
    return;
  }

  if (typeof value === "object") {
    // Nested message (or map — rendered as a nested block).
    lines.push(`${pad}${name} {`);
    emitMessage(lines, value, indent + 1);
    lines.push(`${pad}}`);
    return;
  }

  lines.push(`${pad}${name}: ${formatScalar(value)}`);
}

function formatScalar(value: Json): string {
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    if (ENUM_LIKE.test(value)) return value; // enum name -> bare identifier
    if (INT_LIKE.test(value)) return value; // int64/uint64 decimal string -> bare number
    return quote(value); // plain string or base64 bytes
  }
  return quote(String(value));
}

function quote(s: string): string {
  const escaped = s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
  return `"${escaped}"`;
}
