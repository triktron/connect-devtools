import { resolve } from "node:path";
import { defineConfig } from "vite";

// MV3 multi-entry build. The two runtime scripts (service worker + content
// script) are import-free and self-contained, so Rollup emits each as a single
// file at the dist root with no shared chunks. The two HTML pages (devtools,
// panel) are processed normally and their module graphs land under assets/.
export default defineConfig({
  root: __dirname,
  base: "./",
  publicDir: resolve(__dirname, "public"),
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "chrome116",
    modulePreload: false,
    rollupOptions: {
      input: {
        panel: resolve(__dirname, "panel.html"),
        devtools: resolve(__dirname, "devtools.html"),
        "service-worker": resolve(__dirname, "src/background/service-worker.ts"),
        "content-script": resolve(__dirname, "src/content/content-script.ts"),
      },
      output: {
        format: "es",
        entryFileNames: (chunk) =>
          chunk.name === "service-worker" || chunk.name === "content-script"
            ? "[name].js"
            : "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
