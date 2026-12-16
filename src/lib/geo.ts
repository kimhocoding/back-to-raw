import { SessionItem, SportCategory } from "./types";

export interface GeoCoords {
  lat: number;
  lng: number;
}

export const DEFAULT_MAP_CENTER: GeoCoords = {
  lat: 37.535,
  lng: 127.005,
};

export const MAP_JUMP_HUBS: Array<{
  id: string;
  label: string;
  lat: number;
  lng: number;
  zoom: number;
}> = [
  { id: "seoul", label: "서울 한강·성수", lat: 37.535, lng: 127.005, zoom: 12 },
  { id: "gyeonggi", label: "경기", lat: 37.448, lng: 127.0558, zoom: 11 },
  { id: "busan", label: "부산", lat: 35.1532, lng: 129.1186, zoom: 12 },
  { id: "jeju", label: "제주", lat: 33.4622, lng: 126.3095, zoom: 11 },
];

export const HOST_PIN_PRESETS: Array<{
  label: string;
  region: string;
  lat: number;
  lng: number;
}> = [
  { label: "성수 · 서울숲", region: "서울·성수", lat: 37.5444, lng: 127.0374 },
  { label: "잠실 종합운동장", region: "서울·송파", lat: 37.5158, lng: 127.0728 },
  { label: "여의나루 한강", region: "서울·영등포", lat: 37.5271, lng: 126.9327 },
  { label: "한강진 · 남산", region: "서울·용산", lat: 37.546, lng: 127.001 },
  { label: "북한산 우이", region: "서울·강북", lat: 37.6634, lng: 127.0119 },
  { label: "청계산입구", region: "경기·과천", lat: 37.448, lng: 127.0558 },
  { label: "부산 광안리", region: "부산·수영", lat: 35.1532, lng: 129.1186 },
  { label: "제주 애월", region: "제주·애월", lat: 33.4622, lng: 126.3095 },
];

const KEYWORD_FALLBACKS: Array<{ keywords: string[]; coords: GeoCoords }> = [
  { keywords: ["잠실", "송파", "올림픽"], coords: { lat: 37.5158, lng: 127.0728 } },
  { keywords: ["여의도", "여의나루", "영등포"], coords: { lat: 37.5271, lng: 126.9327 } },
  { keywords: ["서울숲", "성수"], coords: { lat: 37.5445, lng: 127.056 } },
  { keywords: ["북한산", "강북", "우이"], coords: { lat: 37.6634, lng: 127.0119 } },
  { keywords: ["인왕산", "종로", "경복궁"], coords: { lat: 37.5776, lng: 126.9665 } },
  { keywords: ["남산", "한남", "용산", "한강진"], coords: { lat: 37.546, lng: 127.001 } },
  { keywords: ["청계산", "과천", "판교", "분당", "경기"], coords: { lat: 37.448, lng: 127.0558 } },
  { keywords: ["인천", "송도"], coords: { lat: 37.391, lng: 126.643 } },
  { keywords: ["광안리", "해운대", "부산", "영남"], coords: { lat: 35.1532, lng: 129.1186 } },
  { keywords: ["애월", "제주", "한라산"], coords: { lat: 33.4622, lng: 126.3095 } },
  { keywords: ["강원", "강릉", "속초", "양양"], coords: { lat: 37.7519, lng: 128.876 } },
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

const SPORT_EMOJI: Record<SportCategory, string> = {
  running: "🏃",
  trail: "⛰️",
  hiking: "🥾",
  hyrox: "🔥",
  wellness: "🧘",
  cycling: "🚴",
  climbing: "🧗",
};

export function formatPinLabel(
  session: Pick<SessionItem, "sportCategory" | "pricingType" | "priceKrw" | "isSponsored">
): string {
  const emoji = session.isSponsored ? "⚡" : SPORT_EMOJI[session.sportCategory] ?? "⚡";
  if (session.pricingType === "free") return `${emoji} FREE`;
  if (session.pricingType === "sponsor") return `⚡ FREE`;
  if (session.pricingType === "deposit") {
    const shortWon =
      session.priceKrw >= 10000
        ? `${Math.round(session.priceKrw / 1000)}천`
        : `${Math.round(session.priceKrw / 1000)}천`;
    return `${emoji} 보증금 ${shortWon}`;
  }
  return `${emoji} ${session.priceKrw.toLocaleString("ko-KR")}원`;
}

export function getSessionSpecStamp(session: SessionItem): string {
  const meta = session.sportMeta;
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
  if (parts.length < 2) {
    if (meta.paceGroups && meta.paceGroups.length > 0 && meta.paceGroups[0].includes(":")) {
      const first = meta.paceGroups[0].split(" ")[0].replace("/km", "");
      parts.push(first);
    } else if (session.durationMin) {
      parts.push(`${session.durationMin}MIN`);
    }
  }
  return parts.slice(0, 2).join(" · ");
}
