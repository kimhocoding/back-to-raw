import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Space_Grotesk,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display-face",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-grotesk-face",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-face",
});

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr"
  ),
  title: "Back to Raw — Return to Raw Energy",
  description:
    "살아있는 에너지가 모이는 공간. 러닝·트레일·하이킹·HYROX·리커버리 세션을 지도와 피드로 발견하고 호스트는 월 0원으로 운영하세요.",
  openGraph: {
    title: "Back to Raw — Return to Raw Energy",
    description:
      "인간은 가장 원초적인 모습으로 돌아갈 때, 가장 높은 수준의 에너지를 유지하게 된다.",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr",
    images: ["/api/og?title=Back+to+Raw&subtitle=Return+to+Raw+Energy"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${bricolage.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
      </head>
      <body className="min-h-full bg-white text-[#0E0F10] font-sans selection:bg-[#0E0F10] selection:text-white">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
