import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  Space_Grotesk,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta-face",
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
  "Back to Raw (백투로우) — 전국 웰니스 커뮤니티 OS · 30초 세션 개설";
const DEFAULT_DESCRIPTION =
  "30초 만에, 첫 세션을 열어보세요. MOVE·RECOVER·MIND·GROW·EXPLORE 전국 웰니스 호스트를 위한 30초 세션 생성, 1초 공유, 카카오 알림톡, 0% 송금 정산, 공유 포토 앨범 커뮤니티 OS.";
const DEFAULT_OG_IMAGE =
  "/api/og?title=Back+to+Raw&subtitle=30%EC%B4%88+%EB%A7%8C%EC%97%90%2C+%EC%B2%AB+%EC%84%B8%EC%85%98%EC%9D%84+%EC%97%B4%EC%96%B4%EB%B3%B4%EC%84%B8%EC%9A%94.";

const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
const naverVerification =
  process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION?.trim() || undefined;

export const viewport: Viewport = {
  themeColor: "#F6F4EF",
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
    "웰니스 커뮤니티",
    "러닝 크루 운영",
    "요가 명상 모임",
    "사운드배스",
    "트레일 러닝",
    "리커버리",
    "티 세레모니",
    "런앤커피",
    "모임 초대장",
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
        alt: "Back to Raw — 전국 웰니스 커뮤니티 OS",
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
    logo: `${SITE_URL}/icons/icon-512.png`,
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
        urlTemplate: `${SITE_URL}/explore?q={search_term_string}`,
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
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css"
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Back to Raw 전국 웰니스 오픈 세션"
          href="/rss.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
      </head>
      <body className="min-h-full bg-[#F6F4EF] text-[#161614] font-sans selection:bg-[#161614] selection:text-[#FDFCF9]">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
