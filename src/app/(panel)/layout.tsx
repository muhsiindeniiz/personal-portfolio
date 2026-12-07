import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "@/maliscups-panel/styles.css";

// Mali'scups Coffee yönetim paneli (demo) — portfolyodan bağımsız kök layout.
// Portfolyonun globals.css / Tailwind'i bu bölümü etkilemez.
const panelFont = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-panel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mali'scups Coffee — Yönetim Paneli",
  description: "Mali'scups Coffee kasa ve yönetim paneli (demo).",
  robots: { index: false, follow: false },
  icons: { icon: "/maliscups-panel/assets/malis-logo.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F6B3F",
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={panelFont.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
