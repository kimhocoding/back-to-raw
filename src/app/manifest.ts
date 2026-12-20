import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Back to Raw (백투로우) — 서울 러닝 크루 · 하이록스 · 트레일 · 클래스",
    short_name: "Back to Raw",
    description:
      "서울 러닝 크루, 한강 러닝, 트레일 러닝, 하이록스, 러너스 요가·모빌리티 클래스를 지도와 피드로 발견하고 호스트는 평생 월 0원으로 운영하세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    lang: "ko",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
