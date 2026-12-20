import { NextRequest, NextResponse } from "next/server";
import { HOST_PIN_PRESETS } from "@/lib/geo";

export const dynamic = "force-dynamic";

export interface PlaceSearchItem {
  name: string;
  address: string;
  region: string;
  lat: number;
  lng: number;
  category?: string;
}

const PROVINCE_MAP: Array<[RegExp, string]> = [
  [/^서울(특별시|시)?$/, "서울"],
  [/^경기(도)?$/, "경기"],
  [/^인천(광역시|시)?$/, "인천"],
  [/^부산(광역시|시)?$/, "부산"],
  [/^대구(광역시|시)?$/, "대구"],
  [/^대전(광역시|시)?$/, "대전"],
  [/^광주(광역시|시)?$/, "광주"],
  [/^울산(광역시|시)?$/, "울산"],
  [/^세종(특별자치시|시)?$/, "세종"],
  [/^강원(특별자치도|도)?$/, "강원"],
  [/^충청북도|충북$/, "충북"],
  [/^충청남도|충남$/, "충남"],
  [/^전북특별자치도|전라북도|전북$/, "전북"],
  [/^전라남도|전남$/, "전남"],
  [/^경상북도|경북$/, "경북"],
  [/^경상남도|경남$/, "경남"],
  [/^제주(특별자치도|도)?$/, "제주"],
];

function normalizeProvince(raw: string): string {
  const cleaned = raw.trim();
  for (const [pattern, short] of PROVINCE_MAP) {
    if (pattern.test(cleaned)) return short;
  }
  return cleaned;
}

function normalizeDistrict(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return "";
  // Keep 2-char district names like "중구", "동구", "서구", "남구", "북구" intact
  if (cleaned.length >= 3 && /[구시군]$/.test(cleaned)) {
    return cleaned.slice(0, -1);
  }
  return cleaned;
}

function formatRegionFromAddress(address: string): string {
  const tokens = address.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "서울";
  const prov = normalizeProvince(tokens[0]);
  const second = tokens[1] ? normalizeDistrict(tokens[1]) : "";
  if (second && second !== prov) {
    return `${prov}·${second}`;
  }
  return prov;
}

interface KakaoKeywordDoc {
  place_name: string;
  road_address_name?: string;
  address_name?: string;
  x: string;
  y: string;
  category_group_name?: string;
}

interface NominatimItem {
  display_name?: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: {
    province?: string;
    state?: string;
    city?: string;
    borough?: string;
    county?: string;
    town?: string;
    suburb?: string;
    quarter?: string;
    neighbourhood?: string;
    road?: string;
    house_number?: string;
  };
}

function buildKoreanNominatimAddress(item: NominatimItem): {
  address: string;
  region: string;
} {
  const a = item.address;
  if (!a) {
    const raw = item.display_name ?? "";
    return { address: raw, region: formatRegionFromAddress(raw) };
  }
  const provRaw = a.province || a.state || a.city || "";
  const districtRaw =
    (a.city && a.city !== provRaw ? a.city : "") ||
    a.borough ||
    a.county ||
    a.town ||
    "";
  const detailParts = [
    provRaw,
    districtRaw,
    a.suburb || a.quarter || a.neighbourhood || "",
    a.road || "",
    a.house_number || "",
  ].filter(Boolean);

  const uniqueParts: string[] = [];
  for (const part of detailParts) {
    if (!uniqueParts.includes(part)) uniqueParts.push(part);
  }
  const address = uniqueParts.join(" ") || item.display_name || "";

  const prov = provRaw ? normalizeProvince(provRaw) : "";
  const dist = districtRaw ? normalizeDistrict(districtRaw) : "";
  const region =
    prov && dist && prov !== dist
      ? `${prov}·${dist}`
      : prov || formatRegionFromAddress(address);

  return { address, region };
}

function matchPresetPlaces(q: string): PlaceSearchItem[] {
  const lower = q.toLowerCase();
  const terms = lower.split(/\s+/).filter(Boolean);
  return HOST_PIN_PRESETS.filter((p) => {
    const hay = `${p.label} ${p.region}`.toLowerCase();
    return terms.some((t) => hay.includes(t));
  }).map((p) => ({
    name: p.label,
    address: `${p.region.replace(/·/g, " ")} 주요 거점`,
    region: p.region,
    lat: p.lat,
    lng: p.lng,
    category: "추천 거점",
  }));
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ ok: true, source: "preset", items: [] });
  }

  // Priority 1: Kakao Local Keyword Search API (when KAKAO_REST_API_KEY is configured)
  const kakaoKey = process.env.KAKAO_REST_API_KEY?.trim();
  if (kakaoKey) {
    try {
      const kakaoRes = await fetch(
        `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(
          q
        )}&size=6`,
        {
          headers: {
            Authorization: `KakaoAK ${kakaoKey}`,
          },
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        }
      );
      if (kakaoRes.ok) {
        const data = (await kakaoRes.json()) as {
          documents?: KakaoKeywordDoc[];
        };
        const docs = data.documents ?? [];
        const items: PlaceSearchItem[] = docs
          .map((d) => {
            const lat = Number(d.y);
            const lng = Number(d.x);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const address = d.road_address_name || d.address_name || "";
            return {
              name: d.place_name,
              address,
              region: formatRegionFromAddress(address),
              lat: Number(lat.toFixed(5)),
              lng: Number(lng.toFixed(5)),
              category: d.category_group_name || undefined,
            } as PlaceSearchItem;
          })
          .filter((x): x is PlaceSearchItem => x !== null);

        if (items.length > 0) {
          return NextResponse.json({ ok: true, source: "kakao", items });
        }
      }
    } catch (err) {
      console.error("[api/places/search] Kakao search fallback to OSM:", err);
    }
  }

  // Priority 2: Free OpenStreetMap Nominatim + built-in HOST_PIN_PRESETS fallback
  const presetItems = matchPresetPlaces(q);
  let osmItems: PlaceSearchItem[] = [];

  try {
    const osmRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&accept-language=ko&addressdetails=1&limit=6&q=${encodeURIComponent(
        q
      )}`,
      {
        headers: {
          "User-Agent": "BackToRaw/1.0 (https://backtoraw.kr)",
          "Accept-Language": "ko-KR,ko;q=0.9",
        },
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      }
    );

    if (osmRes.ok) {
      const rows = (await osmRes.json()) as NominatimItem[];
      osmItems = rows
        .map((row) => {
          const lat = Number(row.lat);
          const lng = Number(row.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          const { address, region } = buildKoreanNominatimAddress(row);
          const fallbackName = (row.display_name ?? "").split(",")[0]?.trim() || q;
          return {
            name: (row.name || fallbackName).trim(),
            address,
            region,
            lat: Number(lat.toFixed(5)),
            lng: Number(lng.toFixed(5)),
          } as PlaceSearchItem;
        })
        .filter((x): x is PlaceSearchItem => x !== null);
    }
  } catch (err) {
    console.error("[api/places/search] Nominatim search error:", err);
  }

  // Merge OSM results with matching presets, deduping by name or very close coords
  const merged: PlaceSearchItem[] = [...osmItems];
  for (const preset of presetItems) {
    const dup = merged.some(
      (m) =>
        m.name === preset.name ||
        (Math.abs(m.lat - preset.lat) < 0.002 &&
          Math.abs(m.lng - preset.lng) < 0.002)
    );
    if (!dup) merged.push(preset);
  }

  const finalItems = merged.slice(0, 6);
  const source = osmItems.length > 0 ? "osm" : "preset";

  return NextResponse.json({ ok: true, source, items: finalItems });
}
