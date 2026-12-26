import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { getTokensCssString } from "@/lib/tokens";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Document & Data Automation — Sentient Digital",
  description:
    "Interactive AI document extraction, GSTIN & KYC validation, and intelligent search demo by Sentient Digital.",
  openGraph: {
    title: "Document & Data Automation — Sentient Digital",
    description:
      "Documents in. Structured data out. Experience real-time AI extraction, confidence scoring, and compliance checks in 60 seconds.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <style
          id="sd-design-tokens"
          dangerouslySetInnerHTML={{ __html: getTokensCssString() }}
        />
      </head>
      <body className="min-h-full bg-bg text-ink font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
