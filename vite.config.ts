import { defineConfig } from "vite";
export default defineConfig({
  root: "src",
  base: "./",
  publicDir: "../public",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    assetsDir: "static",
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 560,
  },
});
