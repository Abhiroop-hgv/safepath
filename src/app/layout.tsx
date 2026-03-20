import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "SafePath – Universal Emergency Bridge",
  description: "Powered by Gemini AI. Speak, describe, or type your emergency and get instant structured, life-saving guidance.",
  manifest: "/manifest.json",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  keywords: ["emergency", "AI", "first aid", "Gemini", "safety", "SOS"],
  openGraph: {
    title: "SafePath – Universal Emergency Bridge",
    description: "AI-powered emergency triage in seconds.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} antialiased bg-gray-950 text-white`}>
        {children}
      </body>
    </html>
  );
}
