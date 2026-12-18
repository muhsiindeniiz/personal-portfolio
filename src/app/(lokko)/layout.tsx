import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "@/lokko-panel/styles.css";

// Lokko Chocolate World yönetim paneli (demo) — portfolyodan bağımsız kök layout.
// Portfolyonun globals.css / Tailwind'i bu bölümü etkilemez.
const panelFont = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-panel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lokko Chocolate World — Yönetim Paneli",
  description: "Lokko Chocolate World kasa ve yönetim paneli (demo).",
  robots: { index: false, follow: false },
  icons: { icon: "/lokko-chocolate-world/assets/icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#C44D10",
};

export default function LokkoLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={panelFont.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
