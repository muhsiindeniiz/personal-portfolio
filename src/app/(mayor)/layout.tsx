import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "@/mayor-panel/styles.css";

// Mayor Cafe in Pizza yönetim paneli (demo) — portfolyodan bağımsız kök layout.
// Portfolyonun globals.css / Tailwind'i bu bölümü etkilemez.
const panelFont = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-panel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mayor Cafe in Pizza — Yönetim Paneli",
  description: "Mayor Cafe in Pizza kasa ve yönetim paneli (demo).",
  robots: { index: false, follow: false },
  icons: { icon: "/mayor-cafe-in-pizza/assets/maskot.webp" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#074732",
};

export default function MayorLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={panelFont.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
