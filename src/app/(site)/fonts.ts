import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";

export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Departure Mono ships locally (used for the train/time overlay in the intro).
export const departureMono = localFont({
  src: [
    {
      path: "../../../public/fonts/departure_mono_regular-s.p.5bf2e55b.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../../public/fonts/departure_mono_regular-s.p.56e7de16.woff",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-departure-mono",
  display: "swap",
});
