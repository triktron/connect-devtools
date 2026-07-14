# Connect RPC DevTools

A Chrome **DevTools panel** (Manifest V3, built with Lit) for debugging
[Connect RPC](https://connectrpc.com) calls — styled after the built-in Network tab.

- Lists unary **and** streaming calls (server / client / bidi).
- Shows **in-flight / ongoing** calls live, with a ticking timer.
- Renders request/response bodies as human-readable **protobuf text format** (textproto).
- Streaming calls get a **Messages** tab showing each chunk as it arrives.
- Footer status bar with request count, transfer size (up/down), and a
  sliding-window average bandwidth.
- Follows the DevTools light/dark theme.

## How capture works

Your app opts in by installing one Connect interceptor that `postMessage`s call
lifecycle events; the extension relays them into the panel. The panel only sees
apps you have instrumented — by design.

The wire contract the panel consumes lives in
[`src/panel/events.ts`](src/panel/events.ts) (`window.postMessage` with
`channel: "__CONNECT_RPC_DEVTOOLS__"`). Any interceptor that emits those events
will show up.

## Build & load

```sh
pnpm install      # or npm install
pnpm build        # outputs ./dist
```

Then: Chrome → `chrome://extensions` → enable **Developer mode** →
**Load unpacked** → select `./dist`. Open DevTools on any instrumented page →
**Connect RPC** panel.

For iterative development: `pnpm dev` (Vite watch build). After reloading the
extension, close and reopen DevTools so the panel reloads.

## Layout

```
public/manifest.json          MV3 manifest
public/vendor/                Vendored DevTools design tokens (light/dark)
src/devtools/                 Registers the panel
src/background/               Service worker: buffers + routes events per tab
src/content/                  Content script: relays page events to the worker
src/panel/                    Lit UI (store, textproto renderer, components)
```
