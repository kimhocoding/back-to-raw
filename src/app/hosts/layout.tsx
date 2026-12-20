import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "서울 러닝 크루 · 아웃도어 호스트 디렉토리",
  description:
    "한강 러닝 크루, 트레일·하이킹 리더, 하이록스 및 리커버리 전문 코치를 한곳에서 탐색하고 정회원 가입과 오픈 알림을 구독하세요.",
  alternates: {
    canonical: "/hosts",
  },
};

export default function HostsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
