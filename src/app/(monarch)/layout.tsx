import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "@/monarch-panel/styles.css";

// Monarch Coffee yönetim paneli (demo) — portfolyodan bağımsız kök layout.
// Portfolyonun globals.css / Tailwind'i bu bölümü etkilemez.
const panelFont = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-panel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Monarch Coffee — Yönetim Paneli",
  description: "Monarch Coffee kasa ve yönetim paneli (demo).",
  robots: { index: false, follow: false },
  icons: { icon: "/monarch-coffee/assets/logo.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#136B2C",
};

export default function MonarchLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={panelFont.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
