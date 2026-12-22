import type { Metadata, Viewport } from "next";
import { Play } from "next/font/google";
import { BRAND_CONFIG } from "@/lib/brand-config";
import { PwaInstallPrompt } from "@/components/layout/pwa-install-prompt";
import "./globals.css";

const play = Play({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-play",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  description: BRAND_CONFIG.description,
  applicationName: BRAND_CONFIG.name,
  appleWebApp: {
    capable: true,
    title: BRAND_CONFIG.shortName,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/mp-icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192x192.png", type: "image/png", sizes: "192x192" },
      { url: "/icons/icon-512x512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/mp-icon.svg",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${play.variable} h-full antialiased`}>
      <body className={`${play.className} min-h-full flex flex-col`}>
        {children}
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
