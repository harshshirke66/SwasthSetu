import type { Metadata, Viewport } from "next";
import ScrollRevealProvider from "@/components/ScrollRevealProvider";
import Preloader from "@/components/Preloader";
import { CREATOR_NAME, CREATOR_URL, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0a4f45",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SwasthSetu — Offline-First Community Health & ASHA Worker Platform",
    template: "%s | SwasthSetu",
  },
  description:
    "Doorstep healthcare for citizens, offline-first SQLite & voice-AI tools for ASHA workers, and a real-time district admin command center — designed and engineered by Harsh Shirke.",
  keywords: [
    "SwasthSetu",
    "SwasthyaSetu",
    "ASHA worker app",
    "offline-first healthcare",
    "rural healthcare India",
    "community health platform",
    "child nutrition tracking",
    "ABHA health card",
    "voice-assisted medical forms",
    "district health command center",
    "Harsh Shirke",
  ],
  authors: [{ name: CREATOR_NAME, url: CREATOR_URL }],
  creator: CREATOR_NAME,
  publisher: CREATOR_NAME,
  category: "Health & Medical",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "SwasthSetu — Offline-First Community Health & ASHA Worker Platform",
    description:
      "Connecting rural citizens, frontline ASHA workers, and district health administrators on one unified, offline-first digital stack. Designed & Engineered by Harsh Shirke.",
    images: [
      {
        url: "/herosection_bg.png",
        width: 1200,
        height: 630,
        alt: "SwasthSetu — Community Health Platform by Harsh Shirke",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SwasthSetu — Offline-First Community Health Platform",
    description:
      "Doorstep care for citizens, offline-first voice AI tools for ASHA workers, and district command center. Designed & Engineered by Harsh Shirke.",
    images: ["/herosection_bg.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description:
        "Offline-first digital healthcare ecosystem connecting citizens, frontline ASHA workers, and district administration.",
      publisher: { "@id": `${SITE_URL}/#creator` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      applicationCategory: "HealthApplication",
      operatingSystem: "Android, Web",
      url: SITE_URL,
      author: { "@id": `${SITE_URL}/#creator` },
      creator: { "@id": `${SITE_URL}/#creator` },
      description:
        "Two mobile apps (Citizen App & ASHA Worker App) and a centralized district command portal with offline SQLite sync, vernacular voice AI, and GPS-verified home visits.",
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#creator`,
      name: CREATOR_NAME,
      url: CREATOR_URL,
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Preloader />
        <ScrollRevealProvider />
        {children}
      </body>
    </html>
  );
}
