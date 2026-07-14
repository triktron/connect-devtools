// Content script (runs at document_start in every frame). Relays the page's
// Connect RPC DevTools postMessage events to the service worker. Uses one-off
// `sendMessage` (not a long-lived port): each message independently wakes the
// service worker, which is far more reliable across MV3 worker eviction than a
// persistent port that can silently die. Self-contained (no imports).

const CHANNEL = "__CONNECT_RPC_DEVTOOLS__";

function send(message: unknown): void {
  try {
    const result = chrome.runtime.sendMessage(message) as unknown;
    // Swallow "no receiving end / context invalidated" rejections.
    if (result && typeof (result as Promise<unknown>).catch === "function") {
      (result as Promise<unknown>).catch(() => {});
    }
  } catch {
    // Extension context invalidated (reloaded/updated). Ignore.
  }
}

// A fresh page load: tell the worker to reset this tab's buffered history so a
// later-opened panel doesn't replay the previous page.
send({ action: "reset" });

window.addEventListener(
  "message",
  (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.channel !== CHANNEL) return;
    send({ action: "event", data });
  },
  false,
);
