import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./globals.css";
import { TextSizeWatcher } from "@/components/ui";
export const metadata: Metadata = {
  title: "PocketPot — Bring everyone to the table",
  description:
    "The private, shared chip ledger for your next poker night. Real cards, no physical chips.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "PocketPot" },
  icons: { icon: "/icon.svg", apple: "/icons/icon-192.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw edge to edge; globals.css pads for the notch, status bar and home indicator.
  viewportFit: "cover",
  themeColor: "#0b0f0d",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TextSizeWatcher />
        {children}
      </body>
    </html>
  );
}
