/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development, send API calls to the Express server.
    proxy: { "/api": "http://localhost:3001" },
  },
  // The RevenueCat SDK bundles its own checkout UI, so the main chunk is a bit large.
  build: { chunkSizeWarningLimit: 1300 },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test-setup.ts",
  },
});
