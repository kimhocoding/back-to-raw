import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "전국 웰니스 캘린더",
  description:
    "러닝·트레일·하이킹·요가·명상·리커버리·티 세레모니 등 전국 공개 웰니스 세션을 한곳에서 탐색하세요.",
  alternates: {
    canonical: "/explore",
  },
};

export default function SessionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
