import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Docker bind mounts on Windows do not deliver file change events
    watch: { usePolling: true },
  },
});
