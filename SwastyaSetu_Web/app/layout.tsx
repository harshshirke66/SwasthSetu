import type { Metadata } from "next";
import { Caveat, Figtree, Syne } from "next/font/google";
import ScrollRevealProvider from "@/components/ScrollRevealProvider";
import Preloader from "@/components/Preloader";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SwasthSetu — Community Health Platform",
  description:
    "Doorstep healthcare for citizens, offline-first tools for ASHA workers, and a district admin command center — one connected SwasthSetu ecosystem.",
  keywords: [
    "SwasthSetu",
    "ASHA",
    "community health",
    "ABHA",
    "doorstep visit",
    "district health",
  ],
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${syne.variable} ${figtree.variable} ${caveat.variable} antialiased`}
      >
        <Preloader />
        <ScrollRevealProvider />
        {children}
      </body>
    </html>
  );
}
