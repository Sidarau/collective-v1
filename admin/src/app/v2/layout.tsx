import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./v2.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
  variable: "--font-v2-display",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-v2-ui",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-v2-mono",
});

export const metadata: Metadata = {
  title: "Collective — V2 (prototype)",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0F0C",
};

export default function V2Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`v2-root ${fraunces.variable} ${inter.variable} ${jetbrains.variable}`}>
      {children}
    </div>
  );
}
