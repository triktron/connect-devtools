import { LitElement, css, html } from "lit";
import { customElement, property } from "lit/decorators.js";
import type { JsonValue } from "../events.js";
import { toTextproto } from "../textproto.js";

/** Renders a decoded message as protobuf text format with light syntax coloring. */
@customElement("crd-textproto-view")
export class CrdTextprotoView extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }
    pre {
      margin: 0;
      padding: 8px 10px;
      font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--sys-color-on-surface);
    }
    .k {
      color: var(--sys-color-token-property, var(--sys-color-primary));
    }
    .s {
      color: var(--sys-color-token-string, #1a8f3c);
    }
    .n {
      color: var(--sys-color-token-number, #b5591b);
    }
    .b {
      color: var(--sys-color-token-atom, var(--sys-color-primary));
    }
    .empty {
      color: var(--sys-color-on-surface-subtle);
      font-style: italic;
    }
  `;

  @property({ attribute: false }) value: JsonValue | undefined;

  private renderLine(line: string) {
    // key: value   |   key {   |   }
    const open = line.match(/^(\s*)([A-Za-z_][\w]*)\s\{$/);
    if (open) {
      return html`${open[1]}<span class="k">${open[2]}</span> {`;
    }
    if (/^\s*\}$/.test(line)) {
      return html`${line}`;
    }
    const kv = line.match(/^(\s*)([A-Za-z_][\w]*): (.*)$/);
    if (kv) {
      const [, indent, key, val] = kv;
      return html`${indent}<span class="k">${key}</span>: ${this.renderValue(val)}`;
    }
    return html`${line}`;
  }

  private renderValue(val: string) {
    if (val.startsWith('"')) return html`<span class="s">${val}</span>`;
    if (val === "true" || val === "false") return html`<span class="b">${val}</span>`;
    if (/^-?\d/.test(val)) return html`<span class="n">${val}</span>`;
    return html`<span class="b">${val}</span>`; // bare enum identifier
  }

  override render() {
    if (this.value === undefined) {
      return html`<pre class="empty">(no message)</pre>`;
    }
    const text = toTextproto(this.value);
    if (text.trim() === "") {
      return html`<pre class="empty">(empty message)</pre>`;
    }
    const lines = text.split("\n");
    return html`<pre>${lines.map((l, i) => html`${i > 0 ? "\n" : ""}${this.renderLine(l)}`)}</pre>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-textproto-view": CrdTextprotoView;
  }
}
