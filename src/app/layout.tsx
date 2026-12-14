import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const viewport: Viewport = {
  themeColor: "#FAFAFA",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "Back to Raw — 액티브 스포츠 & 아웃도어 세션 OS",
  description:
    "Back to Raw, Move Time Outside. 러닝·트레일·하이킹·HYROX·리커버리 세션을 발견하고 호스트는 월 0원으로 운영하세요.",
  openGraph: {
    title: "Back to Raw — Move Time Outside",
    description:
      "인간은 가장 원초적인 모습으로 돌아갈 때, 가장 높은 수준의 에너지를 유지하게 된다.",
    images: ["/api/og?title=Back+to+Raw&subtitle=Move+Time+Outside"],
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
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full bg-[#FAFAFA] text-[#131517] font-sans selection:bg-[#131517] selection:text-white">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
