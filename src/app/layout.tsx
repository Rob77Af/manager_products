import type { Metadata } from "next";
import { Play } from "next/font/google";
import "./globals.css";

const play = Play({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-play",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Manager Products — Admin & API Hub",
  description: "Central de administração, roadmap, CMS e API para seus projetos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${play.variable} h-full antialiased`}>
      <body className={`${play.className} min-h-full flex flex-col`}>{children}</body>
    </html>
  );
}
