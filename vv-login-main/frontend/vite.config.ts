import react from "@vitejs/plugin-react";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const frontendRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: frontendRoot,
  base: "/",
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": {
        target: "http://workshoploginproject.duckdns.org:3000",
        changeOrigin: true,
      },
    },
    fs: { allow: [resolve(frontendRoot, "..")] },
  },
  build: {
    outDir: resolve(frontendRoot, "../public"),
    emptyOutDir: false,
    rollupOptions: {
      input: {
        index: resolve(frontendRoot, "index.html"),
        dashboard: resolve(frontendRoot, "dashboard.html"),
        "edit-account": resolve(frontendRoot, "edit-account.html"),
      },
    },
  },
});
