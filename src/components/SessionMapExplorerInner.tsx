"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import L from "leaflet";
import {
  ArrowRight,
  BadgeCheck,
  LocateFixed,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { HostProfile, PILLAR_CONFIG, SessionItem } from "@/lib/types";
import {
  DEFAULT_MAP_CENTER,
  GeoCoords,
  MAP_JUMP_HUBS,
  formatDistanceKm,
  formatPinLabel,
  getSessionCoords,
  haversineKm,
} from "@/lib/geo";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";

export interface SessionMapExplorerProps {
  sessions: SessionItem[];
  getHostById: (id: string) => HostProfile | undefined;
  getSessionCounts: (id: string) => {
    confirmed: number;
    pending: number;
    spotsLeft: number;
  };
  onNotify?: (msg: string, tone?: "volt" | "dark" | "error") => void;
}

const TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function SessionMapExplorerInner({
  sessions,
  getHostById,
  getSessionCounts,
  onNotify,
}: SessionMapExplorerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const userMarkerRef = useRef<L.Marker | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    sessions[0]?.id ?? null
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [activeHub, setActiveHub] = useState<string>("seoul");

  const enriched = useMemo(() => {
    const items = sessions.map((s) => {
      const coords = getSessionCoords(s);
      const distKm = userPos
        ? haversineKm(userPos.lat, userPos.lng, coords.lat, coords.lng)
        : null;
      return { session: s, coords, distKm };
    });
    if (userPos) {
      items.sort((a, b) => (a.distKm ?? 9999) - (b.distKm ?? 9999));
    }
    return items;
  }, [sessions, userPos]);

  const effectiveSelectedId = useMemo(() => {
    if (selectedId && sessions.some((s) => s.id === selectedId)) {
      return selectedId;
    }
    return sessions[0]?.id ?? null;
  }, [selectedId, sessions]);

  const activePinId = hoveredId ?? effectiveSelectedId;
  const selectedEntry = enriched.find(
    (item) => item.session.id === effectiveSelectedId
  );

  // Initialize Leaflet Map once on mount
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTR,
      maxZoom: 18,
      subdomains: "abcd",
    }).addTo(map);

    L.control.zoom({ position: "topright" }).addTo(map);

    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const markers = markersRef.current;

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markers.clear();
      userMarkerRef.current = null;
    };
  }, []);

  // Sync session markers whenever session list or active pin changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    enriched.forEach(({ session, coords }) => {
      const isActive = session.id === activePinId;
      const label = escapeHtml(formatPinLabel(session));

      const icon = L.divIcon({
        className: "raw-pin-wrapper",
        html: `<div class="raw-pin-pill ${isActive ? "is-active" : ""}">${label}</div>`,
        iconSize: [0, 0],
        iconAnchor: [44, 15],
      });

      const marker = L.marker([coords.lat, coords.lng], {
        icon,
        zIndexOffset: isActive ? 1000 : 10,
      }).addTo(map);

      marker.on("click", () => {
        setSelectedId(session.id);
        map.flyTo([coords.lat, coords.lng], Math.max(map.getZoom(), 13), {
          duration: 0.45,
        });
      });

      markersRef.current.set(session.id, marker);
    });
  }, [enriched, activePinId]);

  // Sync user pulsing blue dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (!userPos) return;

    const dotIcon = L.divIcon({
      className: "raw-pin-wrapper",
      html: `<div class="raw-user-dot"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    userMarkerRef.current = L.marker([userPos.lat, userPos.lng], {
      icon: dotIcon,
      zIndexOffset: 1200,
      interactive: false,
    }).addTo(map);
  }, [userPos]);

  const handleJumpHub = (hub: (typeof MAP_JUMP_HUBS)[number]) => {
    setActiveHub(hub.id);
    mapRef.current?.flyTo([hub.lat, hub.lng], hub.zoom, { duration: 0.65 });
  };

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      onNotify?.(
        "이 브라우저에서는 위치 조회가 불가합니다. 상단 거점 칩으로 이동해 보세요.",
        "dark"
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserPos(coords);
        setActiveHub("");
        setLocating(false);
        mapRef.current?.flyTo([coords.lat, coords.lng], 13, { duration: 0.65 });
        onNotify?.("내 위치 기준으로 가까운 세션부터 정렬했습니다!", "volt");
      },
      () => {
        setLocating(false);
        mapRef.current?.flyTo(
          [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng],
          12,
          { duration: 0.5 }
        );
        onNotify?.(
          "위치 권한이 허용되지 않아 서울 핵심 거점으로 이동했습니다.",
          "dark"
        );
      },
      { timeout: 6500 }
    );
  };

  const handleListCardSelect = (session: SessionItem, coords: GeoCoords) => {
    setSelectedId(session.id);
    mapRef.current?.flyTo([coords.lat, coords.lng], 13, { duration: 0.5 });
  };

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-5">
      {/* LEFT: Desktop Scrollable Split List (42%) */}
      <div className="hidden lg:block lg:w-[42%] space-y-2.5 max-h-[calc(100vh-210px)] min-h-[480px] overflow-y-auto pr-1 no-scrollbar">
        <div className="flex items-center justify-between px-1 pb-1 text-[12px] text-[#5C6066]">
          <span className="font-medium">
            {userPos
              ? `내 위치 기준 가까운 순 (${enriched.length}개)`
              : `지도에 표시된 세션 (${enriched.length}개)`}
          </span>
          <span className="text-[11px] text-[#8B9098]">카드 호버 시 핀 강조</span>
        </div>

        {enriched.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-[13px] text-[#5C6066]">
            조건에 맞는 세션이 없습니다.
          </div>
        ) : (
          enriched.map(({ session, coords, distKm }) => {
            const host = getHostById(session.hostId);
            const counts = getSessionCounts(session.id);
            const pillar = PILLAR_CONFIG[session.pillar ?? "event"];
            const isSelected = session.id === effectiveSelectedId;
            const isUrgent = counts.spotsLeft > 0 && counts.spotsLeft <= 4;

            return (
              <div
                key={session.id}
                onMouseEnter={() => setHoveredId(session.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => handleListCardSelect(session, coords)}
                className={`group cursor-pointer rounded-2xl border p-3 transition-all ${
                  isSelected
                    ? "border-[#111315] bg-white shadow-[0_8px_24px_-12px_rgba(17,19,21,0.18)]"
                    : "border-black/[0.06] bg-white/90 hover:border-black/20"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-[78px] w-[78px] shrink-0 overflow-hidden rounded-xl bg-[#EEEEE8]">
                    <img
                      src={session.posterUrl}
                      alt={session.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6066]">
                        <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[#111315]">
                          {pillar.label}
                        </span>
                        {distKm !== null && (
                          <span className="font-grotesk font-bold text-[#111315]">
                            내 주변 {formatDistanceKm(distKm)}
                          </span>
                        )}
                      </span>
                      {isUrgent && (
                        <span className="font-display text-[11px] font-bold text-[#FF4D2A]">
                          잔여 {counts.spotsLeft}석
                        </span>
                      )}
                    </div>

                    <h3 className="line-clamp-1 font-display text-[14px] font-bold tracking-[-0.02em] text-[#111315]">
                      {session.title}
                    </h3>

                    <p className="truncate text-[12px] text-[#5C6066]">
                      {session.recurrenceLabel || formatSessionDate(session.startsAt)} ·{" "}
                      {session.locationName}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="flex min-w-0 items-center gap-1 text-[11px] text-[#5C6066]">
                        <span className="truncate">{host?.name}</span>
                        {host?.isVerified && (
                          <BadgeCheck className="h-3 w-3 shrink-0 text-[#3B82F6]" />
                        )}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-display text-[12px] font-bold text-[#111315]">
                          {formatPriceLabel(session.pricingType, session.priceKrw)}
                        </span>
                        <Link
                          href={`/s/${session.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-0.5 rounded-full bg-[#111315] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#111315] hover:text-[#C8FF00]"
                        >
                          상세 <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* RIGHT (Desktop 58% Sticky) / FULL (Mobile 64vh): Interactive Map */}
      <div className="relative w-full lg:w-[58%] lg:sticky lg:top-20">
        <div className="relative h-[64vh] min-h-[400px] lg:h-[calc(100vh-210px)] lg:min-h-[480px] w-full overflow-hidden rounded-[22px] border border-black/[0.09] bg-[#EFF1EC] shadow-[0_12px_36px_-18px_rgba(17,19,21,0.22)]">
          {/* Leaflet Canvas */}
          <div
            ref={mapContainerRef}
            data-testid="session-map-canvas"
            className="h-full w-full"
          />

          {/* Top-Left Floating Quick Hub Jump Chips */}
          <div className="pointer-events-none absolute left-3 top-3 right-14 z-[400] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {MAP_JUMP_HUBS.map((hub) => {
              const active = activeHub === hub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => handleJumpHub(hub)}
                  className={`pointer-events-auto shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition shadow-sm ${
                    active
                      ? "bg-[#111315] text-[#C8FF00]"
                      : "bg-white/92 text-[#111315] border border-black/[0.08] hover:bg-white"
                  }`}
                >
                  {hub.label}
                </button>
              );
            })}
          </div>

          {/* Bottom-Right Floating "내 위치" Geolocation Button */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className={`absolute right-3 z-[400] inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white/95 px-3.5 py-2 text-[12px] font-bold text-[#111315] shadow-md backdrop-blur transition hover:bg-[#111315] hover:text-[#C8FF00] disabled:opacity-60 ${
              selectedEntry ? "bottom-[138px] lg:bottom-4" : "bottom-4"
            }`}
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" />
            )}
            내 위치
          </button>

          {/* Mobile Floating Mini Session Card on Pin Tap (hidden on lg+ where split list exists) */}
          {selectedEntry && (
            <div className="lg:hidden absolute bottom-3 left-3 right-3 z-[400]">
              <div className="relative rounded-2xl border border-black/[0.1] bg-white/96 p-3 shadow-[0_14px_38px_-10px_rgba(17,19,21,0.3)] backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="미리보기 닫기"
                  className="absolute right-2.5 top-2.5 rounded-full bg-black/[0.05] p-1 text-[#5C6066]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center gap-3 pr-6">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EEEEE8]">
                    <img
                      src={selectedEntry.session.posterUrl}
                      alt={selectedEntry.session.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-[11px] font-semibold text-[#5C6066]">
                      {selectedEntry.session.recurrenceLabel ||
                        formatSessionDate(selectedEntry.session.startsAt)}
                      {selectedEntry.distKm !== null
                        ? ` · 내 주변 ${formatDistanceKm(selectedEntry.distKm)}`
                        : ` · ${selectedEntry.session.region}`}
                    </p>
                    <h3 className="truncate font-display text-[14px] font-bold text-[#111315]">
                      {selectedEntry.session.title}
                    </h3>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="font-display text-[13px] font-extrabold text-[#111315]">
                        {formatPriceLabel(
                          selectedEntry.session.pricingType,
                          selectedEntry.session.priceKrw
                        )}
                      </span>
                      <Link
                        href={`/s/${selectedEntry.session.slug}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00]"
                      >
                        바로 신청 <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Desktop subtle bottom-left selected pill */}
          {selectedEntry && (
            <div className="hidden lg:flex absolute bottom-4 left-4 z-[400] max-w-sm items-center gap-2.5 rounded-full border border-black/[0.1] bg-white/95 py-1.5 pl-2 pr-3 shadow-md backdrop-blur">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111315] text-[#C8FF00]">
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[12px] font-semibold text-[#111315]">
                {selectedEntry.session.locationName}
              </span>
              <Link
                href={`/s/${selectedEntry.session.slug}`}
                className="shrink-0 rounded-full bg-[#C8FF00] px-2.5 py-0.5 text-[11px] font-bold text-[#111315] hover:brightness-95"
              >
                신청 →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
