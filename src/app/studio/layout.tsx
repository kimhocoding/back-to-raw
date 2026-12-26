import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "호스트 스튜디오 — 핵심 운영 무료 · 결제 수수료 0원 웰니스 커뮤니티 OS",
  description:
    "30초 만에 나만의 크루 캘린더를 개설하고 세션 모집, 출석부, 정산 계좌를 무료로 관리하세요.",
  alternates: {
    canonical: "/studio",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
