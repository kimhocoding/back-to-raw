import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "호스트 스튜디오 — 평생 월 0원 크루·세션 운영 OS",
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
