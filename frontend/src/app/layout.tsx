import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  title: "ytdown — Next-Gen YouTube & Shorts Media Extractor & Trimmer",
  description:
    "Download and trim any YouTube video or Shorts link in 4K, 1080p Full HD 60fps with HDR, and studio-grade 320kbps MP3 audio. Interactive timeline cutter, clean, fast, and free.",
  keywords: [
    "youtube downloader",
    "youtube trimmer",
    "trim youtube video",
    "cut youtube audio",
    "youtube shorts download",
    "4k youtube download",
    "mp3 320kbps",
    "ytdown",
    "youtube to mp4",
    "ytdl",
  ],
  authors: [{ name: "ytdown Team" }],
  openGraph: {
    title: "ytdown — Next-Gen YouTube & Shorts Media Extractor & Trimmer",
    description:
      "Download and trim any YouTube video or Shorts link in 4K, 1080p Full HD 60fps with HDR, and 320kbps MP3 audio.",
    type: "website",
    siteName: "ytdown",
  },
  twitter: {
    card: "summary_large_image",
    title: "ytdown — Next-Gen YouTube & Shorts Media Extractor & Trimmer",
    description:
      "Instant 4K 60fps video and 320kbps MP3 audio extraction & trimming from YouTube & Shorts.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${inter.variable} font-sans antialiased selection:bg-pink-500/20 selection:text-pink-400`}
      >
        {/* Dynamic ambient mesh gradient background */}
        <div className="mesh-gradient-bg" aria-hidden="true" />

        <div className="relative z-10 flex flex-col min-h-screen">
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
      </body>
    </html>
  );
}
