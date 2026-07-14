import { applyTheme } from "./theme.js";
import { store } from "./app-store.js";
import { isDevtoolsEvent } from "./events.js";
import "./components/crd-app.js";

applyTheme();

const tabId = chrome.devtools.inspectedWindow.tabId;
let port: chrome.runtime.Port | null = null;

// True until the extension is reloaded/updated, after which `chrome.runtime.id`
// becomes undefined and any runtime call throws "Extension context invalidated".
function contextAlive(): boolean {
  return Boolean(chrome.runtime?.id);
}

function connect(): void {
  if (!contextAlive()) return; // extension was reloaded; stop trying.
  try {
    port = chrome.runtime.connect({ name: "panel" });
    // The service worker has no sender.tab for a devtools port, so we declare it.
    port.postMessage({ action: "init", tabId });
  } catch {
    port = null;
    return; // context invalidated between the check and the call.
  }

  port.onMessage.addListener((msg) => {
    if (msg?.action === "event" && isDevtoolsEvent(msg.data)) {
      store.apply(msg.data);
    }
  });

  port.onDisconnect.addListener(() => {
    port = null;
    // Reconnect after the MV3 service worker is evicted, otherwise the panel
    // silently stops receiving events after ~30s idle. But if the whole
    // extension context is gone (extension reloaded), do NOT loop — the old
    // panel is dead and will be replaced when DevTools is reopened.
    if (contextAlive()) setTimeout(connect, 250);
  });
}

connect();

// Clear the log on navigation unless "preserve log" is enabled.
chrome.devtools.network.onNavigated.addListener(() => store.onNavigated());
