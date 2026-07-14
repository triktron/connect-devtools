import { LitElement, css, html } from "lit";
import { customElement } from "lit/decorators.js";
import { StoreController } from "../store-controller.js";
import "./crd-toolbar.js";
import "./crd-filter-bar.js";
import "./crd-split.js";
import "./crd-request-list.js";
import "./crd-detail-tabs.js";
import "./crd-footer.js";

@customElement("crd-app")
export class CrdApp extends LitElement {
  static override styles = css`
    :host {
      display: grid;
      grid-template-rows: auto auto 1fr auto;
      height: 100vh;
      background: var(--sys-color-cdt-base-container);
      color: var(--sys-color-on-surface);
    }
    crd-split {
      min-height: 0;
    }
  `;

  // Re-render whenever the store changes.
  private controller = new StoreController(this);

  override render() {
    // Reference the controller so the field is retained by the bundler.
    void this.controller;
    return html`
      <crd-toolbar></crd-toolbar>
      <crd-filter-bar></crd-filter-bar>
      <crd-split>
        <crd-request-list slot="start"></crd-request-list>
        <crd-detail-tabs slot="end"></crd-detail-tabs>
      </crd-split>
      <crd-footer></crd-footer>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-app": CrdApp;
  }
}
