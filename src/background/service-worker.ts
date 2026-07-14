// MV3 service worker: buffers Connect RPC DevTools events per tab and forwards
// them to the matching DevTools panel. Self-contained (no imports).
//
// Content scripts push events via `chrome.runtime.sendMessage`. Each event is
// appended to an in-memory buffer (mirrored into `chrome.storage.session` so it
// survives worker eviction) and, if a panel is open for that tab, forwarded
// live. When a panel connects it is flushed the buffered history first, so a
// panel opened *after* calls already fired still catches up — no page reload.

const BUFFER_LIMIT = 250;
const KEY_PREFIX = "buf_";

/** tabId -> buffered events (mirror of storage.session). */
const memBuf = new Map<number, unknown[]>();
/** tabId -> connected panel port. */
const panels = new Map<number, chrome.runtime.Port>();

const keyFor = (tabId: number) => `${KEY_PREFIX}${tabId}`;

// Hydrate the in-memory buffers from storage.session once per worker lifetime,
// so history survives worker eviction. A single shared promise guarantees every
// handler waits for the same load before touching memBuf.
let hydratePromise: Promise<void> | undefined;
function hydrate(): Promise<void> {
  if (!hydratePromise) {
    hydratePromise = chrome.storage.session
      .get(null)
      .then((all) => {
        for (const [key, value] of Object.entries(all)) {
          if (key.startsWith(KEY_PREFIX) && Array.isArray(value)) {
            memBuf.set(Number(key.slice(KEY_PREFIX.length)), value);
          }
        }
      })
      .catch(() => {});
  }
  return hydratePromise;
}

function persist(tabId: number): void {
  void chrome.storage.session.set({ [keyFor(tabId)]: memBuf.get(tabId) ?? [] }).catch(() => {});
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab?.id;
  if (tabId === undefined) return;

  void (async () => {
    await hydrate();

    if (msg?.action === "reset") {
      // Only a top-frame navigation resets the tab's history; a sub-frame
      // loading later must not wipe the main frame's calls.
      if (sender.frameId === 0) {
        memBuf.set(tabId, []);
        persist(tabId);
      }
      return;
    }

    if (msg?.action === "event") {
      let buf = memBuf.get(tabId);
      if (!buf) {
        buf = [];
        memBuf.set(tabId, buf);
      }
      buf.push(msg);
      if (buf.length > BUFFER_LIMIT) buf.shift();
      persist(tabId);
      // Live-forward to an open panel.
      panels.get(tabId)?.postMessage(msg);
    }
  })();
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "panel") return;

  let tabId: number | undefined;
  port.onMessage.addListener((message) => {
    if (message?.action !== "init" || typeof message.tabId !== "number") return;
    const id = message.tabId;
    tabId = id;
    void (async () => {
      await hydrate();
      // Flush the snapshot first, then register for live forwarding, so each
      // event reaches the panel exactly once (no duplicate between flush/live).
      const buf = memBuf.get(id) ?? [];
      for (const event of buf) port.postMessage(event);
      panels.set(id, port);
    })();
  });

  port.onDisconnect.addListener(() => {
    if (tabId !== undefined && panels.get(tabId) === port) panels.delete(tabId);
  });
});
