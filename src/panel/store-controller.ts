import type { ReactiveController, ReactiveControllerHost } from "lit";
import { store } from "./app-store.js";

/** Re-renders the host whenever the shared store changes. */
export class StoreController implements ReactiveController {
  private unsubscribe?: () => void;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  hostConnected(): void {
    this.unsubscribe = store.subscribe(() => this.host.requestUpdate());
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
  }
}
