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

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://backtoraw.kr"
).replace(/\/+$/, "");

const DEFAULT_TITLE =
  "Back to Raw (백투로우) — 서울 러닝 크루 · 하이록스 · 트레일 · 클래스";
const DEFAULT_DESCRIPTION =
  "서울 러닝 크루, 한강 러닝, 트레일 러닝, 하이록스, 러너스 요가·모빌리티 클래스를 지도와 피드로 한눈에 발견하고 5초 만에 참여하세요. 호스트 운영은 평생 월 0원입니다.";
const DEFAULT_OG_IMAGE =
  "/api/og?title=Back+to+Raw&subtitle=Return+to+Raw+Energy";

const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
const naverVerification =
  process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION?.trim() || undefined;

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Back to Raw",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "서울 러닝 크루",
    "한강 러닝",
    "트레일 러닝",
    "하이록스",
    "HYROX 서울",
    "러너스 요가",
    "모빌리티 클래스",
    "러닝 모임",
    "아웃도어 커뮤니티",
    "Back to Raw",
    "백투로우",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    siteName: "Back to Raw",
    locale: "ko_KR",
    type: "website",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Back to Raw — 서울 러닝 크루 · 하이록스 · 트레일 · 클래스",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  verification:
    googleVerification || naverVerification
      ? {
          google: googleVerification,
          other: naverVerification
            ? { "naver-site-verification": naverVerification }
            : undefined,
        }
      : undefined,
};

const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Back to Raw (백투로우)",
    alternateName: "사주로",
    url: SITE_URL,
    logo: `${SITE_URL}/api/og?title=Back+to+Raw&subtitle=Return+to+Raw+Energy`,
    email: "support@backtoraw.kr",
    description: DEFAULT_DESCRIPTION,
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Back to Raw",
    alternateName: "백투로우",
    url: SITE_URL,
    inLanguage: "ko-KR",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/sessions?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  },
];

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
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Back to Raw 서울 오픈 세션"
          href="/rss.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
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
