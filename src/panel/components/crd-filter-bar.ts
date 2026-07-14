import { LitElement, css, html } from "lit";
import { customElement } from "lit/decorators.js";
import { store } from "../app-store.js";
import { StoreController } from "../store-controller.js";
import { ALL_METHOD_TYPES, methodTypeMeta } from "../format.js";

@customElement("crd-filter-bar")
export class CrdFilterBar extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 3px 6px;
      height: 26px;
      border-bottom: 1px solid var(--sys-color-divider);
      background: var(--sys-color-cdt-base-container);
    }
    input[type="search"] {
      font: inherit;
      font-size: 12px;
      color: var(--sys-color-on-surface);
      background: var(--sys-color-cdt-base);
      border: 1px solid var(--sys-color-neutral-outline);
      border-radius: 4px;
      padding: 2px 6px;
      width: 200px;
      height: 18px;
    }
    input[type="search"]:focus {
      outline: none;
      border-color: var(--sys-color-primary);
    }
    .chip {
      font: inherit;
      font-size: 11px;
      color: var(--sys-color-on-surface);
      background: transparent;
      border: 1px solid var(--sys-color-neutral-outline);
      border-radius: 10px;
      padding: 1px 8px;
      height: 18px;
      cursor: pointer;
      user-select: none;
    }
    .chip[aria-pressed="true"] {
      color: var(--sys-color-on-tonal-container);
      background: var(--sys-color-tonal-container);
      border-color: var(--sys-color-tonal-container);
    }
    label.errors {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      color: var(--sys-color-on-surface-subtle);
      cursor: pointer;
    }
    .sep {
      width: 1px;
      height: 16px;
      background: var(--sys-color-divider);
      margin: 0 2px;
    }
  `;

  private controller = new StoreController(this);

  override render() {
    void this.controller;
    return html`
      <input
        type="search"
        placeholder="Filter by service / method"
        .value=${store.filters.text}
        @input=${(e: Event) => store.setTextFilter((e.target as HTMLInputElement).value)}
      />
      <div class="sep"></div>
      ${ALL_METHOD_TYPES.map((type) => {
        const meta = methodTypeMeta(type);
        const on = store.filters.types.has(type);
        return html`<button
          class="chip"
          aria-pressed=${on}
          title=${meta.title}
          @click=${() => store.toggleType(type)}
        >
          ${meta.glyph} ${meta.label}
        </button>`;
      })}
      <div class="sep"></div>
      <label class="errors">
        <input
          type="checkbox"
          .checked=${store.filters.onlyErrors}
          @change=${(e: Event) => store.setOnlyErrors((e.target as HTMLInputElement).checked)}
        />
        Errors only
      </label>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-filter-bar": CrdFilterBar;
  }
}
