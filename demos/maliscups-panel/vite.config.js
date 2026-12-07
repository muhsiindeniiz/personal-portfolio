import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Demo panel, portfolyo sitesinde /maliscups-panel/ altında statik olarak
// servis edilir. Build çıktısı doğrudan Next.js'in public klasörüne yazılır;
// derin linkler next.config.ts'teki rewrite ile index.html'e düşer.
// Vercel'de bu klasör ayrı bir proje olarak (Root Directory =
// demos/maliscups-panel) deploy edilirse kök adreste, dist/ çıktısıyla çalışır.
const standalone = !!process.env.VERCEL;

export default defineConfig({
  base: standalone ? "/" : "/maliscups-panel/",
  plugins: [react()],
  build: {
    outDir: standalone ? "dist" : "../../public/maliscups-panel",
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
