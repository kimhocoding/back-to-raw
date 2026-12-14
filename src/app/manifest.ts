import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Back to Raw — 액티브 스포츠 & 아웃도어 OS",
    short_name: "Back to Raw",
    description:
      "Back to Raw, Move Time Outside. 러닝·트레일·하이킹·HYROX·리커버리 인플루언서와 크루의 월 0원 올인원 운영 OS.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F6F2",
    theme_color: "#F6F6F2",
    lang: "ko",
  };
}
