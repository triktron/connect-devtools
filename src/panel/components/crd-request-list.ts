import { LitElement, css, html, nothing } from "lit";
import { customElement } from "lit/decorators.js";
import { store } from "../app-store.js";
import { StoreController } from "../store-controller.js";
import type { CallRecord } from "../store.js";
import { formatBytes, formatDuration, methodTypeMeta } from "../format.js";

@customElement("crd-request-list")
export class CrdRequestList extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      border-right: 1px solid var(--sys-color-divider);
      background: var(--sys-color-cdt-base-container);
    }
    .grid {
      flex: 1;
      overflow: auto;
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 96px 72px 72px;
      align-items: center;
      height: 22px;
      border-bottom: 1px solid var(--sys-color-divider);
      cursor: default;
      content-visibility: auto;
      contain-intrinsic-size: auto 22px;
      white-space: nowrap;
    }
    .row.header {
      position: sticky;
      top: 0;
      height: 20px;
      font-weight: 600;
      color: var(--sys-color-on-surface-subtle);
      background: var(--sys-color-surface2, var(--sys-color-cdt-base-container));
      border-bottom: 1px solid var(--sys-color-divider);
      z-index: 1;
      content-visibility: visible;
    }
    .row:not(.header):hover {
      background: var(--sys-color-state-hover-on-subtle);
    }
    .row.selected {
      background: var(--sys-color-tonal-container) !important;
      color: var(--sys-color-on-tonal-container);
    }
    .row.error .name .method {
      color: var(--sys-color-error);
    }
    .cell {
      padding: 0 8px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cell.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: var(--sys-color-on-surface-subtle);
    }
    .name {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
    }
    .badge {
      flex: none;
      font-size: 10px;
      line-height: 14px;
      padding: 0 4px;
      border-radius: 3px;
      color: var(--sys-color-on-surface-subtle);
      background: var(--sys-color-surface5, #8882);
    }
    .name .method {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .name .svc {
      color: var(--sys-color-on-surface-subtle);
    }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .status.ok {
      color: var(--sys-color-green-bright, var(--sys-color-on-surface));
    }
    .status.err {
      color: var(--sys-color-error);
    }
    .spinner {
      width: 9px;
      height: 9px;
      border: 1.5px solid var(--sys-color-on-surface-subtle);
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    .empty {
      padding: 24px;
      text-align: center;
      color: var(--sys-color-on-surface-subtle);
    }
  `;

  private controller = new StoreController(this);
  private ticker?: number;

  override connectedCallback(): void {
    super.connectedCallback();
    // Keep in-flight timers live even when no store events arrive.
    this.ticker = window.setInterval(() => {
      if (store.inFlightCount > 0) this.requestUpdate();
    }, 500);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.ticker) window.clearInterval(this.ticker);
  }

  private renderRow(call: CallRecord) {
    const meta = methodTypeMeta(call.methodType);
    const selected = call.callId === store.selectedId;
    const elapsed =
      call.durationMs ?? (call.status === "in-flight" ? Date.now() - call.startedAt : 0);
    const msgCount = call.requestMessages.length + call.responseMessages.length;

    return html`
      <div
        class="row ${call.status === "error" ? "error" : ""} ${selected ? "selected" : ""}"
        @click=${() => store.select(call.callId)}
      >
        <div class="cell name" title="${call.service}/${call.method}">
          <span class="badge" title=${meta.title}>${meta.glyph}</span>
          <span class="method">${call.method}</span>
          <span class="svc">${call.service}</span>
        </div>
        <div class="cell">${this.renderStatus(call)}</div>
        <div class="cell num" title="${msgCount} message(s)">${formatBytes(call.bytesApprox)}</div>
        <div class="cell num">${formatDuration(elapsed)}</div>
      </div>
    `;
  }

  private renderStatus(call: CallRecord) {
    if (call.status === "in-flight") {
      return html`<span class="status"><span class="spinner"></span>Pending</span>`;
    }
    if (call.status === "error") {
      return html`<span class="status err" title=${call.errorMessage ?? ""}
        >${call.codeName ?? "error"}</span
      >`;
    }
    return html`<span class="status ok">OK</span>`;
  }

  override render() {
    void this.controller;
    const rows = store.filtered();
    return html`
      <div class="grid">
        <div class="row header">
          <div class="cell">Name</div>
          <div class="cell">Status</div>
          <div class="cell num">Size</div>
          <div class="cell num">Time</div>
        </div>
        ${rows.length === 0
          ? html`<div class="empty">No Connect RPC calls recorded yet.</div>`
          : rows.map((c) => this.renderRow(c))}
        ${nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-request-list": CrdRequestList;
  }
}
