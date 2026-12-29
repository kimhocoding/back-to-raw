import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Back to Raw (백투로우) — 전국 웰니스 커뮤니티 OS · 30초 세션 개설",
    short_name: "Back to Raw",
    description:
      "대한민국 전국 웰니스 호스트가 세션을 30초 만에 만들고, 공유하고, 알림톡·바코드로 운영하는 커뮤니티 OS",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFBF9",
    theme_color: "#1B4332",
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
