import { LitElement, css, html } from "lit";
import { customElement } from "lit/decorators.js";
import { store } from "../app-store.js";
import { StoreController } from "../store-controller.js";
import { formatBandwidth, formatBytes } from "../format.js";

/** Status bar showing aggregate transfer metrics (imitates the Network summary bar). */
@customElement("crd-footer")
export class CrdFooter extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: 6px;
      height: 27px;
      padding: 0 10px;
      border-top: 1px solid var(--sys-color-divider);
      background: var(--sys-color-surface2, var(--sys-color-cdt-base-container));
      color: var(--sys-color-on-surface-subtle);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      overflow-x: auto;
    }
    .metric {
      display: inline-flex;
      align-items: baseline;
      gap: 4px;
    }
    .metric .val {
      color: var(--sys-color-on-surface);
      font-weight: 600;
    }
    .metric .up {
      color: var(--sys-color-primary);
    }
    .metric .down {
      color: var(--sys-color-green-bright, var(--sys-color-on-surface));
    }
    .sep {
      width: 1px;
      height: 14px;
      background: var(--sys-color-divider);
      margin: 0 4px;
    }
    .spacer {
      flex: 1;
    }
  `;

  private controller = new StoreController(this);
  private ticker?: number;

  override connectedCallback(): void {
    super.connectedCallback();
    // The trailing-window bandwidth decays as bytes age out, so refresh on a
    // timer whenever there are calls — not only while something is in flight.
    this.ticker = window.setInterval(() => {
      if (store.all.length > 0) this.requestUpdate();
    }, 1000);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.ticker) window.clearInterval(this.ticker);
  }

  override render() {
    void this.controller;
    const m = store.metrics();
    return html`
      <span class="metric">
        <span class="val">${m.requests}</span> ${m.requests === 1 ? "request" : "requests"}
      </span>
      <span class="sep"></span>
      <span class="metric">
        <span class="val">${formatBytes(m.totalBytes)}</span> transferred
      </span>
      <span class="sep"></span>
      <span class="metric" title="Bytes sent (request messages)">
        ↑ <span class="val up">${formatBytes(m.uploadBytes)}</span> up
      </span>
      <span class="metric" title="Bytes received (response messages)">
        ↓ <span class="val down">${formatBytes(m.downloadBytes)}</span> down
      </span>
      <span class="sep"></span>
      <span class="metric" title="Average throughput over the last minute (sliding window)">
        <span class="val">${formatBandwidth(m.bandwidthBytesPerSec)}</span> last&nbsp;min
      </span>
      <span class="spacer"></span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-footer": CrdFooter;
  }
}
