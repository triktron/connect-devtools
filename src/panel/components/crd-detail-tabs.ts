import { LitElement, css, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { store } from "../app-store.js";
import { StoreController } from "../store-controller.js";
import type { CallRecord } from "../store.js";
import { formatDuration, methodTypeMeta } from "../format.js";
import "./crd-textproto-view.js";
import "./crd-stream-messages.js";

type Tab = "headers" | "payload" | "response" | "messages" | "timing";

@customElement("crd-detail-tabs")
export class CrdDetailTabs extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: var(--sys-color-cdt-base-container);
    }
    .tabs {
      display: flex;
      height: 24px;
      border-bottom: 1px solid var(--sys-color-divider);
      flex: none;
    }
    .tab {
      font: inherit;
      font-size: 12px;
      color: var(--sys-color-on-surface-subtle);
      background: transparent;
      border: none;
      border-bottom: 2px solid transparent;
      padding: 0 12px;
      cursor: pointer;
    }
    .tab:hover {
      color: var(--sys-color-on-surface);
    }
    .tab.active {
      color: var(--sys-color-primary);
      border-bottom-color: var(--sys-color-primary);
    }
    .body {
      flex: 1;
      overflow: auto;
      min-height: 0;
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: var(--sys-color-on-surface-subtle);
      padding: 24px;
      text-align: center;
    }
    .section-title {
      padding: 8px 10px 2px;
      font-weight: 600;
      color: var(--sys-color-on-surface-subtle);
    }
    .note {
      padding: 2px 10px 8px;
      color: var(--sys-color-on-surface-subtle);
      font-style: italic;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      font-size: 12px;
    }
    td {
      padding: 3px 10px;
      border-bottom: 1px solid var(--sys-color-divider);
      vertical-align: top;
    }
    td.key {
      color: var(--sys-color-on-surface-subtle);
      width: 140px;
      white-space: nowrap;
    }
    .error-box {
      margin: 8px 10px;
      padding: 8px 10px;
      border: 1px solid var(--sys-color-error);
      border-radius: 4px;
      color: var(--sys-color-error);
      white-space: pre-wrap;
      font-family: ui-monospace, Consolas, monospace;
    }
    details.stack {
      margin: 0 10px 10px;
    }
    details.stack > summary {
      cursor: pointer;
      color: var(--sys-color-on-surface-subtle);
      padding: 2px 0;
      user-select: none;
    }
    details.stack pre {
      margin: 4px 0 0;
      padding: 8px 10px;
      background: var(--sys-color-surface1, transparent);
      border: 1px solid var(--sys-color-divider);
      border-radius: 4px;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--sys-color-on-surface-subtle);
      font-family: ui-monospace, Consolas, monospace;
      font-size: 11px;
      line-height: 1.5;
    }
  `;

  private controller = new StoreController(this);
  @state() private tab: Tab = "headers";
  private lastCallId: string | null = null;
  private ticker?: number;

  override connectedCallback(): void {
    super.connectedCallback();
    this.ticker = window.setInterval(() => {
      if (this.tab === "timing" && store.selected?.status === "in-flight") this.requestUpdate();
    }, 500);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.ticker) window.clearInterval(this.ticker);
  }

  override willUpdate(): void {
    const call = store.selected;
    // Reset to a sensible tab when the selection changes.
    if (call && call.callId !== this.lastCallId) {
      this.lastCallId = call.callId;
      const streaming = call.methodType !== "unary";
      this.tab = streaming ? "messages" : "headers";
    }
    if (!call) this.lastCallId = null;
  }

  private isStreaming(call: CallRecord): boolean {
    return call.methodType !== "unary";
  }

  private renderTabs(call: CallRecord) {
    const tabs: [Tab, string][] = [
      ["headers", "Headers"],
      ["payload", "Payload"],
      ["response", "Response"],
    ];
    if (this.isStreaming(call)) tabs.push(["messages", "Messages"]);
    tabs.push(["timing", "Timing"]);
    return html`<div class="tabs">
      ${tabs.map(
        ([id, label]) =>
          html`<button
            class="tab ${this.tab === id ? "active" : ""}"
            @click=${() => (this.tab = id)}
          >
            ${label}
          </button>`,
      )}
    </div>`;
  }

  private renderHeaders(call: CallRecord) {
    const meta = methodTypeMeta(call.methodType);
    const headerRows = Object.entries(call.header ?? {});
    return html`
      <table>
        <tbody>
          <tr><td class="key">Service</td><td>${call.service}</td></tr>
          <tr><td class="key">Method</td><td>${call.method}</td></tr>
          <tr><td class="key">Type</td><td>${meta.glyph} ${meta.title}</td></tr>
          <tr>
            <td class="key">Status</td>
            <td>
              ${call.status === "in-flight"
                ? "Pending"
                : call.status === "error"
                  ? `${call.codeName} (code ${call.code})`
                  : "OK"}
            </td>
          </tr>
        </tbody>
      </table>
      <div class="section-title">Request headers</div>
      ${headerRows.length === 0
        ? html`<div class="note">No headers captured (enable captureHeaders in the interceptor).</div>`
        : html`<table>
            <tbody>
              ${headerRows.map(
                ([k, v]) => html`<tr><td class="key">${k}</td><td>${v}</td></tr>`,
              )}
            </tbody>
          </table>`}
    `;
  }

  private renderPayload(call: CallRecord) {
    const msgs = call.requestMessages;
    if (msgs.length === 0) return html`<div class="note">(no request message)</div>`;
    return html`
      <div class="section-title">Request${msgs.length > 1 ? ` (first of ${msgs.length})` : ""}</div>
      <crd-textproto-view .value=${msgs[0].message}></crd-textproto-view>
      ${msgs.length > 1 ? html`<div class="note">See the Messages tab for all messages.</div>` : ""}
    `;
  }

  private renderResponse(call: CallRecord) {
    if (call.status === "error") {
      return html`
        <div class="error-box">${call.codeName} (code ${call.code})
${call.errorMessage ?? ""}</div>
        ${call.errorStack
          ? html`<details class="stack">
              <summary>Stack trace</summary>
              <pre>${call.errorStack}</pre>
            </details>`
          : ""}
      `;
    }
    const msgs = call.responseMessages;
    if (msgs.length === 0) {
      return html`<div class="note">${
        call.status === "in-flight" ? "Waiting for response…" : "(no response message)"
      }</div>`;
    }
    const last = msgs[msgs.length - 1];
    return html`
      <div class="section-title">Response${msgs.length > 1 ? ` (last of ${msgs.length})` : ""}</div>
      <crd-textproto-view .value=${last.message}></crd-textproto-view>
      ${msgs.length > 1 ? html`<div class="note">See the Messages tab for all messages.</div>` : ""}
    `;
  }

  private renderTiming(call: CallRecord) {
    const elapsed =
      call.durationMs ?? (call.status === "in-flight" ? Date.now() - call.startedAt : 0);
    return html`
      <table>
        <tbody>
          <tr><td class="key">Started</td><td>${new Date(call.startedAt).toLocaleTimeString()}</td></tr>
          <tr>
            <td class="key">Duration</td>
            <td>${formatDuration(elapsed)}${call.status === "in-flight" ? " (ongoing)" : ""}</td>
          </tr>
          <tr><td class="key">Request msgs</td><td>${call.requestMessages.length}</td></tr>
          <tr><td class="key">Response msgs</td><td>${call.responseMessages.length}</td></tr>
        </tbody>
      </table>
    `;
  }

  override render() {
    void this.controller;
    const call = store.selected;
    if (!call) {
      return html`<div class="placeholder">Select a call to inspect its payload and response.</div>`;
    }
    return html`
      ${this.renderTabs(call)}
      <div class="body">
        ${this.tab === "headers" ? this.renderHeaders(call) : ""}
        ${this.tab === "payload" ? this.renderPayload(call) : ""}
        ${this.tab === "response" ? this.renderResponse(call) : ""}
        ${this.tab === "messages" ? html`<crd-stream-messages .call=${call}></crd-stream-messages>` : ""}
        ${this.tab === "timing" ? this.renderTiming(call) : ""}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-detail-tabs": CrdDetailTabs;
  }
}
