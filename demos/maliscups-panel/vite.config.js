import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Demo panel, portfolyo sitesinde /maliscups-panel/ altında statik olarak
// servis edilir. Build çıktısı doğrudan Next.js'in public klasörüne yazılır;
// derin linkler next.config.ts'teki rewrite ile index.html'e düşer.
export default defineConfig({
  base: "/maliscups-panel/",
  plugins: [react()],
  build: {
    outDir: "../../public/maliscups-panel",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-qr": ["qrcode"],
        },
      },
    },
  },
});
