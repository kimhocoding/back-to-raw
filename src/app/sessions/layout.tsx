import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "서울 오픈 세션 전체 탐색 — 이벤트 · 크루 · 클래스",
  description:
    "오늘과 이번 주 서울에서 열리는 러닝, 트레일·하이킹, HYROX, 요가·리커버리 이벤트·크루·클래스를 지도와 날짜별 피드로 탐색하세요.",
  alternates: {
    canonical: "/sessions",
  },
};

export default function SessionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
