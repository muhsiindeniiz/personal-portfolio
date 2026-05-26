import type { Metadata } from "next";
import { geistSans, geistMono, departureMono } from "./fonts";
import "./globals.css";

const siteUrl = "https://muhsindeniz.dev";
const ogImage = "/media/avatar-03.webp";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Muhsin Deniz — Frontend Developer & Founding Engineer",
    template: "%s · Muhsin Deniz",
  },
  description:
    "Muhsin Deniz is a software engineer with 10 years of experience building web and mobile products with React, Next.js, and React Native. Founding engineer behind Troy AI / A1Mobile, builder of Madlen, Apilex, and Imperum.",
  keywords: [
    "Muhsin Deniz",
    "Muhsin",
    "Muhsin Deniz developer",
    "frontend developer",
    "front-end developer",
    "React developer",
    "Next.js developer",
    "React Native developer",
    "software engineer",
    "founding engineer",
    "AI products",
    "Apilex",
    "Madlen",
    "A1Mobile",
    "Troy AI",
    "Imperum",
    "portfolio",
    "Turkey developer",
  ],
  authors: [{ name: "Muhsin Deniz", url: siteUrl }],
  creator: "Muhsin Deniz",
  publisher: "Muhsin Deniz",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "profile",
    url: siteUrl,
    siteName: "Muhsin Deniz",
    title: "Muhsin Deniz — Frontend Developer & Founding Engineer",
    description:
      "Software engineer with 10 years building web & mobile products in React, Next.js, and React Native. Builder of Apilex, Madlen, A1Mobile, and Imperum.",
    locale: "en_US",
    firstName: "Muhsin",
    lastName: "Deniz",
    images: [
      {
        url: ogImage,
        width: 200,
        height: 200,
        alt: "Muhsin Deniz",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Muhsin Deniz — Frontend Developer & Founding Engineer",
    description:
      "Software engineer with 10 years building web & mobile products in React, Next.js, and React Native.",
    creator: "@muhsindenizz",
    images: [ogImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "technology",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Muhsin Deniz",
  alternateName: "Muhsin",
  url: siteUrl,
  image: `${siteUrl}${ogImage}`,
  jobTitle: "Frontend Developer & Founding Engineer",
  description:
    "Software engineer with 10 years of experience building web and mobile products with React, Next.js, and React Native.",
  nationality: "Turkish",
  knowsAbout: [
    "Frontend Development",
    "React",
    "Next.js",
    "React Native",
    "TypeScript",
    "AI Products",
    "Voice Agents",
    "Web Development",
    "Mobile Development",
  ],
  sameAs: [
    "https://x.com/muhsindenizz",
    "https://www.linkedin.com/in/muhsindeniz",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${departureMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
