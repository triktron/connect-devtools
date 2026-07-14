import { LitElement, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { CallRecord, RecordedMessage } from "../store.js";
import { formatDuration } from "../format.js";
import "./crd-textproto-view.js";

interface Row extends RecordedMessage {
  index: number;
}

/** Message-chunk grid for streaming calls (imitates ResourceChunkView). */
@customElement("crd-stream-messages")
export class CrdStreamMessages extends LitElement {
  static override styles = css`
    :host {
      display: block;
      overflow: auto;
    }
    .row {
      display: grid;
      grid-template-columns: 24px 1fr 64px 64px;
      align-items: center;
      height: 22px;
      border-bottom: 1px solid var(--sys-color-divider);
      cursor: pointer;
      font-size: 12px;
    }
    .row:hover {
      background: var(--sys-color-state-hover-on-subtle);
    }
    .row.up .dir {
      color: var(--sys-color-primary);
    }
    .row.down .dir {
      color: var(--sys-color-green-bright, var(--sys-color-on-surface));
    }
    .cell {
      padding: 0 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cell.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: var(--sys-color-on-surface-subtle);
    }
    .dir {
      text-align: center;
      font-weight: 700;
    }
    .preview {
      color: var(--sys-color-on-surface-subtle);
    }
    .detail {
      border-bottom: 1px solid var(--sys-color-divider);
      background: var(--sys-color-surface1, transparent);
    }
    .empty {
      padding: 16px;
      color: var(--sys-color-on-surface-subtle);
    }
  `;

  @property({ attribute: false }) call: CallRecord | undefined;
  @state() private expanded = new Set<number>();

  private toggle(index: number): void {
    const next = new Set(this.expanded);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    this.expanded = next;
  }

  private rows(call: CallRecord): Row[] {
    const merged = [...call.requestMessages, ...call.responseMessages];
    merged.sort((a, b) => a.t - b.t);
    return merged.map((m, i) => ({ ...m, index: i }));
  }

  private preview(msg: RecordedMessage): string {
    try {
      const s = JSON.stringify(msg.message);
      return s.length > 80 ? s.slice(0, 80) + "…" : s;
    } catch {
      return "";
    }
  }

  override render() {
    if (!this.call) return html``;
    const start = this.call.startedAt;
    const rows = this.rows(this.call);
    if (rows.length === 0) {
      return html`<div class="empty">No messages yet.</div>`;
    }
    return html`
      ${rows.map((row) => {
        const len = (() => {
          try {
            return JSON.stringify(row.message).length;
          } catch {
            return 0;
          }
        })();
        return html`
          <div class="row ${row.dir}" @click=${() => this.toggle(row.index)}>
            <div class="cell dir" title=${row.dir === "up" ? "request" : "response"}>
              ${row.dir === "up" ? "↑" : "↓"}
            </div>
            <div class="cell preview">${this.preview(row)}</div>
            <div class="cell num">${len} B</div>
            <div class="cell num">${formatDuration(row.t - start)}</div>
          </div>
          ${this.expanded.has(row.index)
            ? html`<div class="detail">
                <crd-textproto-view .value=${row.message}></crd-textproto-view>
              </div>`
            : ""}
        `;
      })}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-stream-messages": CrdStreamMessages;
  }
}
