"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type * as MapLibreTypes from "maplibre-gl";
import {
  ArrowRight,
  Loader2,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { SessionItem } from "@/lib/types";
import { collapseAttributionControl, getMapLibre } from "@/lib/maplibre";
import {
  DEFAULT_MAP_CENTER,
  GeoCoords,
  MAP_JUMP_HUBS,
  OPENFREEMAP_BRIGHT_STYLE,
  formatBeaconTooltip,
  formatDistanceKm,
} from "@/lib/geo";
import { formatPriceLabel, formatSessionDate } from "@/lib/format";

export interface EnrichedMapSession {
  session: SessionItem;
  coords: GeoCoords;
  distKm: number | null;
}

export interface UnifiedMapPaneProps {
  items: EnrichedMapSession[];
  hoveredId: string | null;
  selectedId: string | null;
  onHoverPin?: (sessionId: string | null) => void;
  onSelectPin: (sessionId: string | null) => void;
  userPos: GeoCoords | null;
  locating: boolean;
  onLocateMe: () => void;
  activeHub: string;
  onHubJump: (hubId: string) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  heightClassName?: string;
}

interface MarkerEntry {
  marker: MapLibreTypes.Marker;
  rootEl: HTMLDivElement;
}

function createKineticBeaconElement(
  sessionId: string,
  tooltipLabel: string,
  isActive: boolean
): HTMLDivElement {
  const root = document.createElement("div");
  root.className = `raw-beacon-root${isActive ? " is-active" : ""}`;
  root.setAttribute("data-testid", "map-beacon");
  root.setAttribute("data-session-id", sessionId);
  root.style.zIndex = isActive ? "30" : "1";

  const pulse = document.createElement("div");
  pulse.className = "raw-beacon-pulse";

  const dot = document.createElement("div");
  dot.className = "raw-beacon-dot";
  const core = document.createElement("div");
  core.className = "raw-beacon-core";
  dot.appendChild(core);

  const tooltip = document.createElement("div");
  tooltip.className = "raw-beacon-tooltip";
  const tDot = document.createElement("span");
  tDot.className = "raw-beacon-tooltip-dot";
  const tText = document.createElement("span");
  tText.textContent = tooltipLabel;
  tooltip.appendChild(tDot);
  tooltip.appendChild(tText);

  root.appendChild(pulse);
  root.appendChild(dot);
  root.appendChild(tooltip);
  return root;
}

export default function UnifiedMapPaneInner({
  items,
  hoveredId,
  selectedId,
  onHoverPin,
  onSelectPin,
  userPos,
  locating,
  onLocateMe,
  activeHub,
  onHubJump,
  isExpanded = false,
  onToggleExpand,
  heightClassName = "h-[min(560px,calc(100vh-140px))] min-h-[440px]",
}: UnifiedMapPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreTypes.Map | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  const userMarkerRef = useRef<MapLibreTypes.Marker | null>(null);
  const onSelectRef = useRef(onSelectPin);
  const onHoverRef = useRef(onHoverPin);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectPin;
  }, [onSelectPin]);

  useEffect(() => {
    onHoverRef.current = onHoverPin;
  }, [onHoverPin]);

  const activePinId = hoveredId ?? selectedId;
  const activePinIdRef = useRef<string | null>(activePinId);
  const itemsRef = useRef<EnrichedMapSession[]>(items);
  useEffect(() => {
    activePinIdRef.current = activePinId;
  }, [activePinId]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const frameMapToItems = (
    map: MapLibreTypes.Map,
    targetItems: EnrichedMapSession[],
    hubId: string,
    duration = 500
  ) => {
    try {
      if (targetItems.length === 1) {
        const only = targetItems[0].coords;
        map.easeTo({
          center: [only.lng, only.lat],
          zoom: 13.5,
          duration,
        });
        return;
      }
      if (targetItems.length > 1) {
        const maplibregl = getMapLibre();
        const bounds = new maplibregl.LngLatBounds();
        targetItems.forEach((it) => bounds.extend([it.coords.lng, it.coords.lat]));
        map.fitBounds(bounds, {
          padding: { top: 64, bottom: 68, left: 44, right: 44 },
          maxZoom: 13.2,
          duration,
        });
        return;
      }
      const hub = MAP_JUMP_HUBS.find((h) => h.id === hubId) ?? MAP_JUMP_HUBS[0];
      if (hub) {
        map.flyTo({
          center: [hub.lng, hub.lat],
          zoom: hub.zoom,
          duration,
          essential: true,
        });
      }
    } catch {
      // ignore camera errors
    }
  };

  const selectedEntry = selectedId
    ? items.find((i) => i.session.id === selectedId) ?? null
    : null;

  // Mount MapLibre GL vector map once with OpenFreeMap bright (zero API key, crisp Korean labels Z5-Z19)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const maplibregl = getMapLibre();
    let map: MapLibreTypes.Map | null = null;
    try {
      const initialHub =
        MAP_JUMP_HUBS.find((h) => h.id === activeHub) ?? MAP_JUMP_HUBS[0];
      map = new maplibregl.Map({
        container: el,
        style: OPENFREEMAP_BRIGHT_STYLE,
        center: [
          initialHub?.lng ?? DEFAULT_MAP_CENTER.lng,
          initialHub?.lat ?? DEFAULT_MAP_CENTER.lat,
        ],
        zoom: initialHub?.zoom ?? 10.7,
        maxZoom: 18,
        minZoom: 8,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-left"
      );

      map.on("load", () => {
        collapseAttributionControl(el);
        if (itemsRef.current.length > 0 && map) {
          frameMapToItems(map, itemsRef.current, activeHub, 0);
        }
      });

      map.on("click", () => {
        onSelectRef.current(null);
      });

      mapRef.current = map;

      const timer = window.setTimeout(() => {
        try {
          map?.resize();
          collapseAttributionControl(el);
        } catch {
          // ignore
        }
      }, 160);

      const markers = markersRef.current;

      return () => {
        window.clearTimeout(timer);
        markers.forEach((entry) => entry.marker.remove());
        markers.clear();
        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
          userMarkerRef.current = null;
        }
        try {
          map?.remove();
        } catch {
          // ignore
        }
        mapRef.current = null;
      };
    } catch {
      queueMicrotask(() => setMapError(true));
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-frame all visible pins with fitBounds whenever items or activeHub change
  const itemsCoordSignature = items
    .map((i) => `${i.session.id}:${i.coords.lat.toFixed(4)},${i.coords.lng.toFixed(4)}`)
    .join("|");

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    frameMapToItems(map, items, activeHub, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsCoordSignature, activeHub]);

  // Render & fly to user GPS position
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (!userPos) return;

    const dot = document.createElement("div");
    dot.className = "raw-user-dot";

    const maplibregl = getMapLibre();
    userMarkerRef.current = new maplibregl.Marker({
      element: dot,
      anchor: "center",
    })
      .setLngLat([userPos.lng, userPos.lat])
      .addTo(map);

    try {
      map.flyTo({
        center: [userPos.lng, userPos.lat],
        zoom: 12.8,
        duration: 600,
        essential: true,
      });
    } catch {
      // ignore
    }
  }, [userPos]);

  // Sync kinetic beacon markers when filtered items change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((entry) => entry.marker.remove());
    markersRef.current.clear();

    const maplibregl = getMapLibre();
    items.forEach(({ session, coords }) => {
      const isActive = session.id === activePinIdRef.current;
      const rootEl = createKineticBeaconElement(
        session.id,
        formatBeaconTooltip(session),
        isActive
      );

      rootEl.addEventListener("mouseenter", () => {
        onHoverRef.current?.(session.id);
      });
      rootEl.addEventListener("mouseleave", () => {
        onHoverRef.current?.(null);
      });
      rootEl.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectRef.current(session.id);
        try {
          map.easeTo({
            center: [coords.lng, coords.lat],
            zoom: Math.max(map.getZoom(), 12.5),
            duration: 420,
          });
        } catch {
          // ignore
        }
      });

      const marker = new maplibregl.Marker({
        element: rootEl,
        anchor: "center",
      })
        .setLngLat([coords.lng, coords.lat])
        .addTo(map);

      markersRef.current.set(session.id, { marker, rootEl });
    });
  }, [items]);

  // Lightweight active state sync (60fps hover/select without rebuilding markers)
  useEffect(() => {
    markersRef.current.forEach((entry, id) => {
      const isActive = id === activePinId;
      entry.rootEl.classList.toggle("is-active", isActive);
      entry.rootEl.style.zIndex = isActive ? "30" : "1";
    });
  }, [activePinId]);

  const handleZoomIn = () => {
    try {
      mapRef.current?.zoomIn({ duration: 240 });
    } catch {
      // ignore
    }
  };

  const handleZoomOut = () => {
    try {
      mapRef.current?.zoomOut({ duration: 240 });
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[24px] border border-black/[0.08] bg-[#F2F2ED] shadow-[0_14px_38px_-18px_rgba(17,19,21,0.2)] ${heightClassName}`}
    >
      {/* Vector Radar Map Canvas */}
      {mapError ? (
        <div
          data-testid="unified-map-canvas"
          className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-[13px] text-[#5C6066]"
        >
          <MapPin className="h-5 w-5 text-[#111315]" />
          <p className="font-semibold text-[#111315]">
            브라우저 WebGL 지도를 불러올 수 없습니다.
          </p>
          <p className="text-[12px]">
            좌측 세션 목록에서 지역·코스별 세션을 바로 탐색하실 수 있습니다.
          </p>
        </div>
      ) : (
        <div
          ref={containerRef}
          data-testid="unified-map-canvas"
          className="h-full w-full"
        />
      )}

      {/* Top-Left Translucent Glass Seoul Core Hub Chips */}
      <div className="pointer-events-none absolute left-3 top-3 right-3 lg:right-24 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {MAP_JUMP_HUBS.map((hub) => {
          const active = activeHub === hub.id;
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => onHubJump(hub.id)}
              className={`pointer-events-auto shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold backdrop-blur-md transition shadow-sm ${
                active
                  ? "bg-[#111315] text-[#C8FF00]"
                  : "bg-white/85 text-[#111315] border border-black/[0.08] hover:bg-white"
              }`}
            >
              {hub.label}
            </button>
          );
        })}
      </div>

      {/* Top-Right Clean Zoom + Expand/Collapse Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col items-end gap-1.5">
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? "지도 축소" : "지도 크게 보기"}
            title={isExpanded ? "지도 닫기" : "크게 보기"}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-black/[0.08] bg-white/90 px-2.5 text-[11px] font-bold text-[#111315] shadow-sm backdrop-blur-md transition hover:bg-[#111315] hover:text-[#C8FF00]"
          >
            {isExpanded ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>닫기</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">크게 보기</span>
              </>
            )}
          </button>
        )}

        <div className="hidden lg:flex flex-col overflow-hidden rounded-full border border-black/[0.08] bg-white/90 shadow-sm backdrop-blur-md">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="지도 확대"
            className="flex h-8 w-8 items-center justify-center text-[#111315] transition hover:bg-black/[0.06]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <div className="h-[1px] w-full bg-black/[0.07]" />
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="지도 축소"
            className="flex h-8 w-8 items-center justify-center text-[#111315] transition hover:bg-black/[0.06]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom-Right Floating GPS Radar Button */}
      <button
        type="button"
        onClick={onLocateMe}
        disabled={locating}
        className={`absolute right-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-black/[0.09] bg-white/92 px-3.5 py-2 text-[12px] font-bold text-[#111315] shadow-md backdrop-blur-md transition hover:bg-[#111315] hover:text-[#C8FF00] disabled:opacity-60 ${
          selectedEntry ? "bottom-[134px]" : "bottom-3.5"
        }`}
      >
        {locating ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LocateFixed className="h-3.5 w-3.5" />
        )}
        내 위치
      </button>

      {/* Bottom Compact Floating Preview Card on Pin Click */}
      {selectedEntry && (
        <div
          data-testid="map-preview-card"
          className="absolute bottom-3 left-3 right-3 z-20"
        >
          <div className="relative rounded-2xl border border-black/[0.1] bg-white/96 p-3 shadow-[0_14px_38px_-10px_rgba(17,19,21,0.3)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => onSelectPin(null)}
              aria-label="미리보기 닫기"
              className="absolute right-2.5 top-2.5 rounded-full bg-black/[0.05] p-1 text-[#5C6066] hover:text-[#111315]"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-3 pr-6">
              <div className="h-[60px] w-[80px] shrink-0 overflow-hidden rounded-xl bg-[#EEEEE8]">
                <img
                  src={selectedEntry.session.posterUrl}
                  alt={selectedEntry.session.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate font-grotesk text-[11px] font-semibold text-[#5C6066]">
                  {selectedEntry.session.recurrenceLabel ||
                    formatSessionDate(selectedEntry.session.startsAt)}
                  {selectedEntry.distKm !== null
                    ? ` · ${formatDistanceKm(selectedEntry.distKm)}`
                    : ""}
                </p>
                <h3 className="truncate font-display text-[14px] font-bold text-[#111315]">
                  {selectedEntry.session.title}
                </h3>
                <p className="flex items-center gap-1 truncate text-[11px] text-[#5C6066]">
                  <MapPin className="h-3 w-3 shrink-0 text-[#8B9098]" />
                  <span className="truncate">
                    {selectedEntry.session.locationName}
                  </span>
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-display text-[13px] font-extrabold text-[#111315]">
                    {formatPriceLabel(
                      selectedEntry.session.pricingType,
                      selectedEntry.session.priceKrw
                    )}
                  </span>
                  <Link
                    href={`/s/${selectedEntry.session.slug}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-bold text-[#C8FF00] transition hover:brightness-110"
                  >
                    바로 보기 <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
