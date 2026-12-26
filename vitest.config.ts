import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { vehicles } from "./vite.config";

export default defineConfig({
  plugins: [react()],
  define: { __FIELD_DRIVE_VEHICLES__: JSON.stringify(vehicles) },
  test: {
    globals: true,
    projects: [
      // Field Drive reads real terrain and vehicle files using import.meta.url.
      {
        extends: true,
        test: {
          name: "geometry",
          environment: "node",
          include: ["src/components/experiments/route/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          setupFiles: ["./src/test/setup.ts"],
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: ["src/components/experiments/route/**/*.test.ts"],
        },
      },
    ],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
