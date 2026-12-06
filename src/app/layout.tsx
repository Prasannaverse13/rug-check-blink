import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import { APP } from "@/app.config";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400", "500"], display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-plex", weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: `${APP.name} · ${APP.short}`,
  description: APP.tagline,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${plex.variable}`}>
      <head>
        <meta name="darkreader-lock" />
        <meta name="color-scheme" content="light" />
      </head>
      <body>
        <WalletProvider appName={APP.name}>{children}</WalletProvider>
      </body>
    </html>
  );
}
