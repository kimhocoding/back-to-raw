import { SessionItem, SportCategory } from "./types";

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

export const MAP_JUMP_HUBS: Array<{
  id: string;
  label: string;
  lat: number;
  lng: number;
  zoom: number;
}> = [
  { id: "all", label: "서울 전체", lat: 37.542, lng: 127.005, zoom: 10.7 },
  { id: "hangang", label: "한강", lat: 37.518, lng: 127.002, zoom: 12 },
  { id: "seongsu", label: "성수·남산", lat: 37.545, lng: 127.028, zoom: 12.6 },
  { id: "mountain", label: "북한산·청계산", lat: 37.565, lng: 127.002, zoom: 10.5 },
];

export const HOST_PIN_PRESETS: Array<{
  label: string;
  region: string;
  lat: number;
  lng: number;
}> = [
  { label: "반포 한강공원", region: "서울·서초", lat: 37.5105, lng: 126.9958 },
  { label: "성수 · 서울숲", region: "서울·성수", lat: 37.5443, lng: 127.0374 },
  { label: "잠실 종합운동장", region: "서울·송파", lat: 37.5158, lng: 127.0728 },
  { label: "여의나루 한강", region: "서울·영등포", lat: 37.5271, lng: 126.9327 },
  { label: "한강진 · 남산", region: "서울·용산", lat: 37.546, lng: 127.001 },
  { label: "북한산 우이", region: "서울·강북", lat: 37.6634, lng: 127.0119 },
  { label: "인왕산 성곽길", region: "서울·종로", lat: 37.5776, lng: 126.9665 },
  { label: "청계산입구", region: "경기·과천", lat: 37.448, lng: 127.0558 },
];

const KEYWORD_FALLBACKS: Array<{ keywords: string[]; coords: GeoCoords }> = [
  { keywords: ["반포", "서초", "달빛광장"], coords: { lat: 37.5105, lng: 126.9958 } },
  { keywords: ["잠실", "송파", "올림픽"], coords: { lat: 37.5158, lng: 127.0728 } },
  { keywords: ["여의도", "여의나루", "영등포"], coords: { lat: 37.5271, lng: 126.9327 } },
  { keywords: ["서울숲", "성수", "뚝섬"], coords: { lat: 37.5443, lng: 127.0374 } },
  { keywords: ["북한산", "강북", "우이"], coords: { lat: 37.6634, lng: 127.0119 } },
  { keywords: ["인왕산", "종로", "경복궁"], coords: { lat: 37.5776, lng: 126.9665 } },
  { keywords: ["남산", "한남", "용산", "한강진"], coords: { lat: 37.546, lng: 127.001 } },
  { keywords: ["청계산", "과천", "판교", "분당", "경기"], coords: { lat: 37.448, lng: 127.0558 } },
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

export function formatShortPrice(
  session: Pick<SessionItem, "pricingType" | "priceKrw">
): string {
  if (session.pricingType === "free") return "FREE";
  if (session.pricingType === "sponsor") return "FREE";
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
  const knownSpots = [
    "여의나루",
    "반포 한강",
    "잠실",
    "북한산",
    "인왕산",
    "서울숲",
    "성수",
    "한강진",
    "청계산",
    "남산",
  ];
  for (const spot of knownSpots) {
    if (loc.includes(spot)) return spot;
  }
  const firstToken = loc.split(/\s+/)[0];
  if (firstToken && firstToken.length <= 8) return firstToken;
  return session.region.split("·").pop() || "서울";
}

export function formatBeaconTooltip(
  session: Pick<SessionItem, "locationName" | "region" | "pricingType" | "priceKrw">
): string {
  return `${getShortSpotName(session)} · ${formatShortPrice(session)}`;
}

export function formatPinLabel(
  session: Pick<SessionItem, "sportCategory" | "pricingType" | "priceKrw" | "isSponsored">
): string {
  const emoji = session.isSponsored ? "⚡" : SPORT_EMOJI[session.sportCategory] ?? "⚡";
  return `${emoji} ${formatShortPrice(session)}`;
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
