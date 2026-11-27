import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "香港夾公仔大師 · ClawMaster HK",
  description:
    "A 3D physics claw machine arcade game with 12 Hong Kong themed plushies — pineapple buns, egg tarts, trams, red minibuses and a secret golden bun. Built with Next.js and Three.js.",
  applicationName: "ClawMaster HK",
  authors: [{ name: "Jacky", url: "https://github.com/jackyson123" }],
  keywords: ["claw machine", "Hong Kong", "Three.js", "Next.js", "arcade game", "夾公仔", "香港"],
  openGraph: {
    title: "香港夾公仔大師 · ClawMaster HK",
    description: "十二隻香港公仔，一部 3D 物理夾公仔機。",
    type: "website",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0618",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <body>{children}</body>
    </html>
  );
}
