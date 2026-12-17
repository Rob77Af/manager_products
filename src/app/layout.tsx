import type { Metadata } from "next";
import { Play } from "next/font/google";
import { BRAND_CONFIG } from "@/lib/brand-config";
import "./globals.css";

const play = Play({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-play",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  description: BRAND_CONFIG.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${play.variable} h-full antialiased`}>
      <body className={`${play.className} min-h-full flex flex-col`}>{children}</body>
    </html>
  );
}
