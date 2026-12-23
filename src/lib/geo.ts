import { SessionItem, SPORT_META_CONFIG } from "./types";

export interface GeoCoords {
  lat: number;
  lng: number;
}

export const DEFAULT_MAP_CENTER: GeoCoords = {
  lat: 37.542,
  lng: 127.005,
};

export const OPENFREEMAP_POSITRON_STYLE =
  "https://tiles.openfreemap.org/styles/positron";

export const HOST_PIN_PRESETS: Array<{
  label: string;
  region: string;
  lat: number;
  lng: number;
}> = [
  { label: "성수 · 서울숲", region: "서울·성동", lat: 37.5443, lng: 127.0374 },
  { label: "반포 한강공원", region: "서울·서초", lat: 37.5105, lng: 126.9958 },
  { label: "광안리 해수욕장", region: "부산·수영", lat: 35.1532, lng: 129.1186 },
  { label: "제주 애월 해안도로", region: "제주·제주시", lat: 33.4622, lng: 126.3112 },
  { label: "강릉 경포호", region: "강원·강릉", lat: 37.7955, lng: 128.9082 },
  { label: "대구 수성못", region: "대구·수성", lat: 35.8277, lng: 128.6177 },
  { label: "대전 갑천 엑스포다리", region: "대전·유성", lat: 36.3747, lng: 127.3863 },
  { label: "판교 화랑공원", region: "경기·성남", lat: 37.402, lng: 127.1086 },
];

const KEYWORD_FALLBACKS: Array<{ keywords: string[]; coords: GeoCoords }> = [
  { keywords: ["반포", "서초", "달빛광장"], coords: { lat: 37.5105, lng: 126.9958 } },
  { keywords: ["잠실", "송파", "올림픽"], coords: { lat: 37.5158, lng: 127.0728 } },
  { keywords: ["여의도", "여의나루", "영등포"], coords: { lat: 37.5271, lng: 126.9327 } },
  { keywords: ["서울숲", "성수", "뚝섬", "성동"], coords: { lat: 37.5443, lng: 127.0374 } },
  { keywords: ["북한산", "강북", "우이", "노원"], coords: { lat: 37.6634, lng: 127.0119 } },
  { keywords: ["인왕산", "종로", "경복궁"], coords: { lat: 37.5776, lng: 126.9665 } },
  { keywords: ["남산", "한남", "용산", "한강진"], coords: { lat: 37.546, lng: 127.001 } },
  { keywords: ["청계산", "과천", "판교", "분당", "성남", "경기"], coords: { lat: 37.448, lng: 127.0558 } },
  { keywords: ["인천", "송도"], coords: { lat: 37.3925, lng: 126.6396 } },
  { keywords: ["부산", "해운대", "광안리", "수영"], coords: { lat: 35.1532, lng: 129.1186 } },
  { keywords: ["제주", "애월", "서귀포", "함덕"], coords: { lat: 33.4996, lng: 126.5312 } },
  { keywords: ["강릉", "양양", "속초", "강원"], coords: { lat: 37.7955, lng: 128.9082 } },
  { keywords: ["대구", "수성"], coords: { lat: 35.8714, lng: 128.6014 } },
  { keywords: ["대전", "유성", "세종"], coords: { lat: 36.3504, lng: 127.3845 } },
  { keywords: ["광주", "전주", "여수", "전라"], coords: { lat: 35.1595, lng: 126.8526 } },
  { keywords: ["울산", "창원", "경남"], coords: { lat: 35.5384, lng: 129.3114 } },
];

export function getSessionCoords(
  session: Pick<SessionItem, "lat" | "lng" | "region" | "locationName">
): GeoCoords {
  if (
    typeof session.lat === "number" &&
    typeof session.lng === "number" &&
    Number.isFinite(session.lat) &&
    Number.isFinite(session.lng)
  ) {
    return { lat: session.lat, lng: session.lng };
  }
  const hay = `${session.region} ${session.locationName}`;
  for (const item of KEYWORD_FALLBACKS) {
    if (item.keywords.some((k) => hay.includes(k))) {
      return item.coords;
    }
  }
  return DEFAULT_MAP_CENTER;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceKm(km: number): string {
  if (km < 1) {
    return `${Math.max(50, Math.round(km * 1000))}m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)}km`;
  }
  return `${Math.round(km)}km`;
}

export function formatShortPrice(
  session: Pick<SessionItem, "pricingType" | "priceKrw">
): string {
  if (session.pricingType === "free" || session.pricingType === "sponsor") return "무료";
  if (session.pricingType === "deposit") {
    const shortWon =
      session.priceKrw >= 10000
        ? session.priceKrw % 10000 === 0
          ? `${session.priceKrw / 10000}만`
          : `${(session.priceKrw / 10000).toFixed(1)}만`
        : `${Math.round(session.priceKrw / 1000)}천`;
    return `보증금 ${shortWon}`;
  }
  return `${session.priceKrw.toLocaleString("ko-KR")}원`;
}

export function getShortSpotName(
  session: Pick<SessionItem, "locationName" | "region">
): string {
  const loc = session.locationName.trim();
  const firstToken = loc.split(/\s+/)[0];
  if (firstToken && firstToken.length <= 10) return firstToken;
  return session.region.split("·").pop() || session.region || "장소";
}

export function formatBeaconTooltip(
  session: Pick<SessionItem, "locationName" | "region" | "pricingType" | "priceKrw">
): string {
  return `${getShortSpotName(session)} · ${formatShortPrice(session)}`;
}

export function formatPinLabel(
  session: Pick<SessionItem, "sportCategory" | "pricingType" | "priceKrw">
): string {
  const tag = SPORT_META_CONFIG[session.sportCategory]?.shortLabel ?? "세션";
  return `${tag} · ${formatShortPrice(session)}`;
}

export function getSessionSpecStamp(session: SessionItem): string {
  const meta = session.sportMeta || {};
  const parts: string[] = [];
  if (meta.distanceKm) {
    parts.push(`${meta.distanceKm}KM`);
  }
  if (meta.elevationGainM) {
    parts.push(`+${meta.elevationGainM}M`);
  } else if (meta.environment === "실내") {
    parts.push("INDOOR");
  } else if (meta.difficulty) {
    parts.push(meta.difficulty);
  }
  if (parts.length < 2 && session.durationMin) {
    parts.push(`${session.durationMin}MIN`);
  }
  return parts.slice(0, 2).join(" · ");
}
