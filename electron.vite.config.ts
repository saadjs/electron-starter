import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";

const resolveAlias = { alias: { "@": resolve("src") } };

export default defineConfig({
  main: {
    resolve: resolveAlias,
    build: {
      rollupOptions: {
        input: {
          index: resolve("src/main/index.ts"),
          worker: resolve("src/worker/index.ts"),
          "extension-host": resolve("src/extension-host/index.ts"),
        },
      },
    },
  },
  preload: {
    resolve: resolveAlias,
    build: {
      rollupOptions: {
        input: { index: resolve("src/preload/index.ts") },
        output: { format: "cjs", entryFileNames: "[name].cjs" },
      },
    },
  },
  renderer: {
    resolve: resolveAlias,
    plugins: [react(), tailwindcss()],
    build: { minify: true },
  },
});
