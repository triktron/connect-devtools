import { LitElement, css, html } from "lit";
import { customElement, state } from "lit/decorators.js";

/** Horizontal resizable split with `start` and `end` slots (imitates SplitWidget). */
@customElement("crd-split")
export class CrdSplit extends LitElement {
  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: var(--start-width, 45%) 5px 1fr;
      height: 100%;
      min-height: 0;
    }
    .pane {
      min-width: 0;
      min-height: 0;
      overflow: hidden;
      display: flex;
    }
    ::slotted(*) {
      flex: 1;
      min-width: 0;
      min-height: 0;
    }
    .divider {
      cursor: col-resize;
      background: var(--sys-color-divider);
      position: relative;
    }
    .divider::after {
      content: "";
      position: absolute;
      inset: 0 -3px;
    }
    .divider:hover,
    .divider.dragging {
      background: var(--sys-color-primary);
    }
  `;

  @state() private dragging = false;

  private onPointerDown = (e: PointerEvent) => {
    this.dragging = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const rect = this.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(80, Math.max(20, pct));
    this.style.setProperty("--start-width", `${clamped}%`);
  };

  private onPointerUp = (e: PointerEvent) => {
    this.dragging = false;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  override render() {
    return html`
      <div class="pane"><slot name="start"></slot></div>
      <div
        class="divider ${this.dragging ? "dragging" : ""}"
        @pointerdown=${this.onPointerDown}
        @pointermove=${this.onPointerMove}
        @pointerup=${this.onPointerUp}
      ></div>
      <div class="pane"><slot name="end"></slot></div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "crd-split": CrdSplit;
  }
}
