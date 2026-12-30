"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type * as MapLibreTypes from "maplibre-gl";
import {
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
} from "lucide-react";
import type { SessionItem } from "@/lib/types";
import {
  DEFAULT_MAP_CENTER,
  formatDistanceKm,
  formatShortPrice,
  GeoCoords,
  getSessionCoords,
  getShortSpotName,
  haversineKm,
  OPENFREEMAP_POSITRON_STYLE,
} from "@/lib/geo";
import {
  formatPriceLabel,
  formatTimeOnly,
  getEffectiveSessionStart,
} from "@/lib/format";
import { collapseAttributionControl, getMapLibre } from "@/lib/maplibre";

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface ExploreSpatialMapProps {
  sessions: SessionItem[];
  userCoords: GeoCoords | null;
  geoStatus: "idle" | "locating" | "granted" | "denied";
  nearestSpotLabel: string | null;
  activeSessionId: string | null;
  onSelectSession: (id: string | null) => void;
  onHoverSession: (id: string | null) => void;
  onRequestLocation: () => void;
  boundsFilterActive: boolean;
  onToggleBoundsFilter: (bounds: MapBounds | null) => void;
  getSessionCounts: (sessionId: string) => {
    confirmed: number;
    spotsLeft: number;
  };
  nowMs: number;
}

const MIN_ZOOM = 5.5;
const MAX_ZOOM = 17;
const DEFAULT_ZOOM = 11.4;

function createUserPebbleBeaconElement(): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "explore-user-beacon";

  const ring = document.createElement("div");
  ring.className = "explore-user-ring";
  ring.innerHTML = `<svg width="24" height="24" viewBox="0 0 140 140" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="btrUserPebbleGrad" cx="38%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#FAF7F0" />
        <stop offset="58%" stop-color="#EAE3D2" />
        <stop offset="92%" stop-color="#D5CCB7" />
        <stop offset="100%" stop-color="#C6BCA5" />
      </radialGradient>
    </defs>
    <path d="M62 32C85 28 111 40 116 63C121 85 107 104 82 108C57 112 29 103 24 81C19 59 38 36 62 32Z" fill="url(#btrUserPebbleGrad)" />
    <g transform="rotate(-5 70 70)">
      <ellipse cx="60" cy="68" rx="6" ry="10.5" fill="#151917" />
      <ellipse cx="79" cy="68" rx="6" ry="10.5" fill="#151917" />
    </g>
  </svg>`;

  const tag = document.createElement("span");
  tag.className = "explore-user-tag";
  tag.textContent = "내 위치";

  root.appendChild(ring);
  root.appendChild(tag);
  return root;
}

function createSessionPinElement(
  label: string,
  compact: boolean,
  isActive: boolean
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `explore-pin-root${compact ? " is-compact" : ""}${
    isActive ? " is-active" : ""
  }`;
  btn.setAttribute("aria-label", label);

  const dot = document.createElement("span");
  dot.className = "explore-pin-dot";
  dot.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.className = "explore-pin-label";
  text.textContent = label;

  btn.appendChild(dot);
  btn.appendChild(text);
  return btn;
}

function readMapBounds(map: MapLibreTypes.Map): MapBounds {
  const b = map.getBounds();
  return {
    north: b.getNorth(),
    south: b.getSouth(),
    east: b.getEast(),
    west: b.getWest(),
  };
}

export default function ExploreSpatialMapInner({
  sessions,
  userCoords,
  geoStatus,
  nearestSpotLabel,
  activeSessionId,
  onSelectSession,
  onHoverSession,
  onRequestLocation,
  boundsFilterActive,
  onToggleBoundsFilter,
  getSessionCounts,
  nowMs,
}: ExploreSpatialMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreTypes.Map | null>(null);
  const markersRef = useRef<
    Map<
      string,
      {
        marker: MapLibreTypes.Marker;
        el: HTMLButtonElement;
      }
    >
  >(new Map());
  const userMarkerRef = useRef<MapLibreTypes.Marker | null>(null);
  const userInteractingRef = useRef(false);
  const hasFittedInitialRef = useRef(false);
  const onSelectRef = useRef(onSelectSession);
  const onHoverRef = useRef(onHoverSession);
  const activeIdRef = useRef(activeSessionId);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);
  const [mapMovedByUser, setMapMovedByUser] = useState(false);
  const [latestBounds, setLatestBounds] = useState<MapBounds | null>(null);
  const [previewDismissed, setPreviewDismissed] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectSession;
    onHoverRef.current = onHoverSession;
    activeIdRef.current = activeSessionId;
  }, [onSelectSession, onHoverSession, activeSessionId]);

  const markerItems = useMemo(() => {
    const withMeta = sessions.map((s) => {
      const coords = getSessionCoords(s);
      const distKm = userCoords
        ? haversineKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng)
        : null;
      const spot = getShortSpotName(s);
      const suffix =
        distKm !== null ? formatDistanceKm(distKm) : formatShortPrice(s);
      return {
        session: s,
        coords,
        distKm,
        label: `${spot} · ${suffix}`,
      };
    });

    if (userCoords) {
      withMeta.sort((a, b) => (a.distKm ?? 9999) - (b.distKm ?? 9999));
    }

    return withMeta;
  }, [sessions, userCoords]);

  const selectedSession = useMemo(() => {
    if (previewDismissed) return null;
    if (activeSessionId) {
      return sessions.find((s) => s.id === activeSessionId) ?? null;
    }
    return sessions[0] ?? null;
  }, [activeSessionId, sessions, previewDismissed]);

  // 1. Initialize MapLibre GL once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const markersMap = markersRef.current;
    const maplibregl = getMapLibre();
    let map: MapLibreTypes.Map | null = null;

    try {
      map = new maplibregl.Map({
        container: el,
        style: OPENFREEMAP_POSITRON_STYLE,
        center: [DEFAULT_MAP_CENTER.lng, DEFAULT_MAP_CENTER.lat],
        zoom: DEFAULT_ZOOM,
        maxZoom: MAX_ZOOM,
        minZoom: MIN_ZOOM,
        scrollZoom: false,
        touchZoomRotate: true,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-left"
      );
      collapseAttributionControl(el);

      map.on("load", () => {
        collapseAttributionControl(el);
        if (map) {
          map.touchZoomRotate.enable();
          setZoomLevel(map.getZoom());
        }
        setMapReady(true);
      });

      map.on("dragstart", () => {
        userInteractingRef.current = true;
      });
      map.on("zoomstart", (ev) => {
        if (ev.originalEvent) {
          userInteractingRef.current = true;
        }
      });
      map.on("zoomend", () => {
        if (!map) return;
        setZoomLevel(map.getZoom());
      });
      map.on("moveend", () => {
        if (!map) return;
        setZoomLevel(map.getZoom());
        const b = readMapBounds(map);
        setLatestBounds(b);
        if (userInteractingRef.current) {
          userInteractingRef.current = false;
          setMapMovedByUser(true);
        }
      });

      map.on("error", (e) => {
        if (e?.error && /webgl/i.test(String(e.error))) {
          setMapError(true);
        }
      });

      mapRef.current = map;

      const resizeTimer = window.setTimeout(() => {
        try {
          map?.resize();
          collapseAttributionControl(el);
        } catch {
          // ignore on unmount
        }
      }, 180);

      return () => {
        window.clearTimeout(resizeTimer);
        markersMap.forEach(({ marker }) => marker.remove());
        markersMap.clear();
        userMarkerRef.current?.remove();
        userMarkerRef.current = null;
        try {
          map?.remove();
        } catch {
          // ignore cleanup errors
        }
        mapRef.current = null;
        setMapReady(false);
      };
    } catch {
      queueMicrotask(() => setMapError(true));
      return;
    }
  }, []);

  // 2. Sync map.resize() and scrollZoom smoothly when height expands/collapses
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (isExpanded) {
      map.scrollZoom.enable();
    } else {
      map.scrollZoom.disable();
    }
    map.touchZoomRotate.enable();
    const t1 = window.setTimeout(() => map.resize(), 80);
    const t2 = window.setTimeout(() => map.resize(), 200);
    const t3 = window.setTimeout(() => map.resize(), 340);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isExpanded, mapReady]);

  // 3. Render/sync session markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const maplibregl = getMapLibre();

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();

    const showCompactOverflow = markerItems.length > 6;

    markerItems.forEach((item, idx) => {
      const compact = showCompactOverflow && idx >= 4;
      const isActive = item.session.id === activeIdRef.current;
      const el = createSessionPinElement(item.label, compact, isActive);

      el.addEventListener("mouseenter", () => {
        setPreviewDismissed(false);
        onHoverRef.current(item.session.id);
      });
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        setPreviewDismissed(false);
        onSelectRef.current(item.session.id);
        map.easeTo({
          center: [item.coords.lng, item.coords.lat],
          duration: 380,
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([item.coords.lng, item.coords.lat])
        .addTo(map);

      const wrapperEl = marker.getElement();
      wrapperEl.style.zIndex = isActive ? "25" : compact ? "5" : "12";

      markersRef.current.set(item.session.id, { marker, el });
    });

    if (!hasFittedInitialRef.current && markerItems.length > 0 && !userCoords) {
      hasFittedInitialRef.current = true;
      if (markerItems.length === 1) {
        const only = markerItems[0].coords;
        map.jumpTo({ center: [only.lng, only.lat], zoom: 13 });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        markerItems.forEach((m) => bounds.extend([m.coords.lng, m.coords.lat]));
        map.fitBounds(bounds, {
          padding: { top: 52, right: 48, bottom: 48, left: 48 },
          maxZoom: 13.2,
          duration: 0,
        });
      }
    }
  }, [markerItems, mapReady, userCoords]);

  // 4. Lightweight active-pin styling sync (no marker teardown on hover)
  useEffect(() => {
    markersRef.current.forEach(({ marker, el }, id) => {
      const isActive = id === activeSessionId;
      el.classList.toggle("is-active", isActive);
      const wrapperEl = marker.getElement();
      if (isActive) {
        wrapperEl.style.zIndex = "30";
      } else {
        wrapperEl.style.zIndex = el.classList.contains("is-compact")
          ? "5"
          : "12";
      }
    });
  }, [activeSessionId]);

  // 5. Render & fly to User Raw Pebble GPS Beacon when userCoords arrives
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const maplibregl = getMapLibre();

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (!userCoords) return;

    const beaconEl = createUserPebbleBeaconElement();
    const userMarker = new maplibregl.Marker({
      element: beaconEl,
      anchor: "center",
    })
      .setLngLat([userCoords.lng, userCoords.lat])
      .addTo(map);

    userMarker.getElement().style.zIndex = "20";
    userMarkerRef.current = userMarker;
    hasFittedInitialRef.current = true;

    map.flyTo({
      center: [userCoords.lng, userCoords.lat],
      zoom: 12.2,
      duration: 650,
    });
  }, [userCoords, mapReady]);

  const canZoomIn = zoomLevel < MAX_ZOOM - 0.05;
  const canZoomOut = zoomLevel > MIN_ZOOM + 0.05;

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map || !canZoomIn) return;
    map.stop();
    userInteractingRef.current = true;
    setMapMovedByUser(true);
    map.zoomIn({ duration: 240 });
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map || !canZoomOut) return;
    map.stop();
    userInteractingRef.current = true;
    setMapMovedByUser(true);
    map.zoomOut({ duration: 240 });
  };

  const handleMyLocationClick = () => {
    onRequestLocation();
    if (userCoords && mapRef.current) {
      mapRef.current.flyTo({
        center: [userCoords.lng, userCoords.lat],
        zoom: 12.6,
        duration: 550,
      });
    }
  };

  const handleToggleBounds = () => {
    if (boundsFilterActive) {
      onToggleBoundsFilter(null);
      return;
    }
    const bounds =
      latestBounds ?? (mapRef.current ? readMapBounds(mapRef.current) : null);
    if (bounds) {
      onToggleBoundsFilter(bounds);
    }
  };

  const selectedMeta = useMemo(() => {
    if (!selectedSession) return null;
    const coords = getSessionCoords(selectedSession);
    const distKm = userCoords
      ? haversineKm(userCoords.lat, userCoords.lng, coords.lat, coords.lng)
      : null;
    const counts = getSessionCounts(selectedSession.id);
    const effectiveStart = getEffectiveSessionStart(selectedSession, nowMs);
    return {
      time: formatTimeOnly(effectiveStart),
      distLabel: distKm !== null ? formatDistanceKm(distKm) : null,
      price: formatPriceLabel(
        selectedSession.pricingType,
        selectedSession.priceKrw
      ),
      spotsLeft: counts.spotsLeft,
      confirmed: counts.confirmed,
    };
  }, [selectedSession, userCoords, getSessionCounts, nowMs]);

  const heightClass = isExpanded
    ? "h-[340px] sm:h-[420px]"
    : "h-[196px] sm:h-[224px]";

  return (
    <div
      data-testid="explore-spatial-map"
      data-expanded={isExpanded ? "true" : "false"}
      data-scroll-zoom={isExpanded ? "enabled" : "disabled"}
      data-zoom={zoomLevel.toFixed(2)}
      className={`explore-map-canvas relative isolate z-0 w-full overflow-hidden rounded-[18px] border border-[#121F18]/[0.09] bg-[#EBF2EE] shadow-[0_12px_30px_-22px_rgba(18,31,24,0.22)] transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-[22px] ${heightClass}`}
    >
      {/* Map Canvas or Graceful WebGL Fallback */}
      {mapError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#EEF4F0] via-[#F5F8F6] to-[#E6EFEA] px-4 text-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {markerItems.slice(0, 4).map((item) => {
              const active = item.session.id === activeSessionId;
              return (
                <button
                  key={item.session.id}
                  type="button"
                  onClick={() => onSelectSession(item.session.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    active
                      ? "border-[#1B4332] bg-[#1B4332] text-[#FAFBF9]"
                      : "border-[#1B4332]/40 bg-white text-[#121F18]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? "bg-[#9FD3B8]" : "bg-[#1B4332]"
                    }`}
                  />
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#53635A]">
            <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
            <span>지도 핀을 선택해 가까운 세션을 탐색하세요</span>
          </p>
        </div>
      ) : (
        <div ref={containerRef} className="h-full w-full" />
      )}

      {/* TOP-LEFT FLOATING STATUS & BOUNDS FILTER PILLS */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-col items-start gap-1.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div
          data-testid="explore-map-status-pill"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#121F18]/[0.08] bg-white/95 px-3 py-1 text-[11.5px] font-semibold text-[#121F18] shadow-[0_6px_16px_-8px_rgba(18,31,24,0.22)] backdrop-blur-sm"
        >
          <span
            className="h-2 w-2 rounded-full bg-[#1B4332] ring-2 ring-[#1B4332]/20"
            aria-hidden="true"
          />
          {userCoords ? (
            <span>
              <strong className="font-bold">
                {nearestSpotLabel ? `${nearestSpotLabel} 주변` : "내 위치 기준"}
              </strong>
              <span className="ml-1 font-medium text-[#53635A]">
                · {sessions.length}개 세션
              </span>
            </span>
          ) : (
            <span>
              <strong className="font-bold">전국 오픈 세션</strong>
              <span className="ml-1 font-medium text-[#53635A]">
                · 지도에서 탐색
              </span>
            </span>
          )}
        </div>

        {(mapMovedByUser || boundsFilterActive) && !mapError && (
          <button
            type="button"
            data-testid="explore-map-bounds-btn"
            onClick={handleToggleBounds}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-[0_6px_16px_-8px_rgba(18,31,24,0.2)] transition-colors ${
              boundsFilterActive
                ? "border-[#1B4332] bg-[#1B4332] text-[#FAFBF9]"
                : "border-[#121F18]/[0.1] bg-white/95 text-[#1B4332] hover:border-[#1B4332]/40"
            }`}
          >
            <span>
              {boundsFilterActive ? "이 지도 영역 적용 중 ×" : "이 지도 영역만 보기"}
            </span>
          </button>
        )}
      </div>

      {/* TOP-RIGHT FLOATING CONTROLS: MY LOCATION + EXPAND/COLLAPSE */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          data-testid="explore-map-locate-btn"
          onClick={handleMyLocationClick}
          className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#121F18]/[0.09] bg-white/95 px-2.5 text-[11.5px] font-semibold text-[#121F18] shadow-[0_6px_16px_-8px_rgba(18,31,24,0.2)] backdrop-blur-sm transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
        >
          <LocateFixed
            className={`h-3.5 w-3.5 text-[#1B4332] ${
              geoStatus === "locating" ? "animate-pulse" : ""
            }`}
            strokeWidth={2}
          />
          <span>내 위치</span>
        </button>

        <button
          type="button"
          data-testid="explore-map-expand-btn"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-pressed={isExpanded}
          className="inline-flex h-[30px] items-center gap-1 rounded-full border border-[#121F18]/[0.09] bg-white/95 px-2.5 text-[11.5px] font-semibold text-[#121F18] shadow-[0_6px_16px_-8px_rgba(18,31,24,0.2)] backdrop-blur-sm transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
        >
          <span>{isExpanded ? "작게 보기" : "크게 보기"}</span>
          {isExpanded ? (
            <Minimize2 className="h-3 w-3 text-[#53635A]" strokeWidth={2} />
          ) : (
            <Maximize2 className="h-3 w-3 text-[#53635A]" strokeWidth={2} />
          )}
        </button>
      </div>

      {/* VERTICAL ZOOM IN / OUT PILL CONTROL */}
      {!mapError && (
        <div
          role="group"
          aria-label="지도 확대 및 축소"
          className="absolute right-3 top-12 z-20 flex flex-col overflow-hidden rounded-full border border-[#121F18]/[0.09] bg-white/95 shadow-[0_6px_16px_-8px_rgba(18,31,24,0.2)] backdrop-blur-sm"
        >
          <button
            type="button"
            data-testid="explore-map-zoom-in"
            aria-label="지도 확대"
            disabled={!canZoomIn}
            onClick={handleZoomIn}
            className="inline-flex h-[30px] w-[30px] items-center justify-center border-b border-[#121F18]/[0.08] text-[#121F18] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#121F18]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            data-testid="explore-map-zoom-out"
            aria-label="지도 축소"
            disabled={!canZoomOut}
            onClick={handleZoomOut}
            className="inline-flex h-[30px] w-[30px] items-center justify-center text-[#121F18] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#121F18]"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      )}

      {/* DESKTOP BOTTOM-RIGHT FLOATING MINI PREVIEW CARD */}
      {selectedSession && selectedMeta && (
        <div
          data-testid="explore-map-preview-card"
          className="raw-preview-enter absolute bottom-3 right-3 z-20 hidden w-[298px] items-center gap-2.5 rounded-[14px] border border-[#121F18]/[0.09] bg-white/96 p-2 shadow-[0_16px_32px_-14px_rgba(18,31,24,0.26)] backdrop-blur-md sm:flex"
        >
          <Link
            href={`/s/${encodeURIComponent(selectedSession.slug)}`}
            className="group flex min-w-0 flex-1 items-center gap-2.5"
          >
            <div className="h-[52px] w-[68px] shrink-0 overflow-hidden rounded-[9px] bg-[#EEF2EF]">
              <img
                src={selectedSession.posterUrl || "/posters/run-club.jpg"}
                alt={selectedSession.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5 text-[10.5px] tabular-nums">
                <span className="truncate font-grotesk font-bold text-[#1B4332]">
                  {selectedMeta.time}
                  {selectedMeta.distLabel ? ` · ${selectedMeta.distLabel}` : ""}
                </span>
                <span className="shrink-0 font-grotesk font-bold text-[#121F18]">
                  {selectedMeta.price}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[12.5px] font-bold tracking-[-0.02em] text-[#121F18] group-hover:text-[#1B4332]">
                {selectedSession.title}
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-[#53635A]">
                {selectedSession.locationName} ·{" "}
                {selectedMeta.spotsLeft <= 0
                  ? selectedSession.allowWaitlist
                    ? "대기 가능"
                    : "정원 마감"
                  : selectedMeta.spotsLeft <= 4
                    ? `잔여 ${selectedMeta.spotsLeft}석`
                    : `${selectedMeta.confirmed}/${selectedSession.capacity}명`}
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="미리보기 닫기"
            onClick={() => setPreviewDismissed(true)}
            className="self-start rounded-full p-1 text-[#8B9B92] transition-colors hover:bg-[#EEF4F0] hover:text-[#121F18]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
