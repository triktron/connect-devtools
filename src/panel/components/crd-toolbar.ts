import { LitElement, css, html } from "lit";
import { customElement } from "lit/decorators.js";
import { store } from "../app-store.js";
import { StoreController } from "../store-controller.js";

@customElement("crd-toolbar")
export class CrdToolbar extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 2px 6px;
      height: 26px;
      border-bottom: 1px solid var(--sys-color-divider);
      background: var(--sys-color-cdt-base-container);
    }
    button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font: inherit;
      font-size: 12px;
      color: var(--sys-color-on-surface);
      background: transparent;
      border: 1px solid transparent;
      border-radius: 4px;
      padding: 2px 6px;
      height: 20px;
      cursor: pointer;
    }
    button:hover {
      background: var(--sys-color-state-hover-on-subtle);
    }
    button.toggle[aria-pressed="true"] {
      color: var(--sys-color-primary);
      background: var(--sys-color-tonal-container);
    }
    .rec-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--sys-color-error);
      display: inline-block;
    }
    .rec-dot.off {
      background: var(--sys-color-on-surface-subtle);
    }
    .sep {
      width: 1px;
      height: 16px;
      background: var(--sys-color-divider);
      margin: 0 2px;
    }
    .spacer {
      flex: 1;
    }
    .count {
      color: var(--sys-color-on-surface-subtle);
      padding-right: 6px;
      font-variant-numeric: tabular-nums;
    }
    .count .live {
      color: var(--sys-color-error);
    }
  `;

  private controller = new StoreController(this);

  override render() {
    void this.controller;
    const total = store.all.length;
    const live = store.inFlightCount;
    return html`
      <button
        class="toggle"
        aria-pressed=${store.recording}
        title="Toggle recording"
        @click=${() => store.setRecording(!store.recording)}
      >
        <span class="rec-dot ${store.recording ? "" : "off"}"></span>
        ${store.recording ? "Recording" : "Paused"}
      </button>
      <button title="Clear" @click=${() => store.clear()}>🗑 Clear</button>
      <div class="sep"></div>
      <button
        class="toggle"
        aria-pressed=${store.preserveLog}
        title="Preserve log across navigations"
        @click=${() => store.setPreserveLog(!store.preserveLog)}
      >
        Preserve log
      </button>
      <span class="spacer"></span>
      <span class="count">
        ${total} calls${live > 0 ? html` · <span class="live">${live} in-flight</span>` : ""}
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-toolbar": CrdToolbar;
  }
}
