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
  displayIso?: string;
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
  root.setAttribute("role", "button");
  root.setAttribute("tabindex", "0");
  root.setAttribute("aria-label", tooltipLabel);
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

const GLASS_CONTROL_BASE =
  "border border-black/[0.08] bg-white/88 text-[#111315] backdrop-blur-md shadow-[0_6px_18px_-8px_rgba(17,19,21,0.22)] transition-[background-color,color,transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]";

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
  const [mapLoaded, setMapLoaded] = useState(false);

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
        setMapLoaded(true);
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

      // Safety reveal fallback if style load event is delayed on slow networks
      const fallbackTimer = window.setTimeout(() => {
        setMapLoaded(true);
      }, 3200);

      const markers = markersRef.current;

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(fallbackTimer);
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

      const activatePin = () => {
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
      };

      rootEl.addEventListener("mouseenter", () => {
        onHoverRef.current?.(session.id);
      });
      rootEl.addEventListener("mouseleave", () => {
        onHoverRef.current?.(null);
      });
      rootEl.addEventListener("click", (e) => {
        e.stopPropagation();
        activatePin();
      });
      rootEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          activatePin();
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
      className={`raw-radar-grid relative w-full overflow-hidden rounded-[24px] border border-black/[0.08] shadow-[0_14px_38px_-20px_rgba(17,19,21,0.22)] ${heightClassName}`}
    >
      {/* Vector Radar Map Canvas (Smooth Fade-in Once Tiles Ready) */}
      {mapError ? (
        <div
          data-testid="unified-map-canvas"
          className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-[13px] text-[#555960]"
        >
          <MapPin aria-hidden="true" className="h-5 w-5 text-[#111315]" />
          <p className="font-bold text-[#111315]">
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
          className={`h-full w-full transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mapLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Subtle Radar Loading Overlay (Fades Out Smoothly on Map Load) */}
      {!mapError && (
        <div
          aria-hidden={mapLoaded}
          className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mapLoaded ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#C8FF00] ring-2 ring-[#111315]/25 motion-safe:animate-pulse" />
            <span
              translate="no"
              className="font-grotesk text-[11px] font-bold tracking-[0.08em] text-[#111315]"
            >
              SEOUL MAP LOADING…
            </span>
          </div>
        </div>
      )}

      {/* Top-Left Unified Glass Seoul Core Hub Chips */}
      <div className="pointer-events-none absolute left-3 top-3 right-3 lg:right-24 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {MAP_JUMP_HUBS.map((hub) => {
          const active = activeHub === hub.id;
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => onHubJump(hub.id)}
              className={`pointer-events-auto min-h-[32px] shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold active:scale-95 ${
                active
                  ? "border border-[#111315] bg-[#111315] text-[#C8FF00] shadow-[0_6px_18px_-8px_rgba(17,19,21,0.45)] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
                  : `${GLASS_CONTROL_BASE} hover:bg-white`
              }`}
            >
              {hub.label}
            </button>
          );
        })}
      </div>

      {/* Top-Right Unified Glass Zoom + Expand/Collapse Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col items-end gap-1.5">
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? "지도 축소" : "지도 크게 보기"}
            title={isExpanded ? "지도 닫기" : "크게 보기"}
            className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold active:scale-95 hover:bg-[#111315] hover:text-[#C8FF00] ${GLASS_CONTROL_BASE}`}
          >
            {isExpanded ? (
              <>
                <Minimize2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>닫기</span>
              </>
            ) : (
              <>
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">크게 보기</span>
              </>
            )}
          </button>
        )}

        <div
          className={`hidden lg:flex flex-col overflow-hidden rounded-full ${GLASS_CONTROL_BASE}`}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="지도 확대"
            className="flex h-8 w-8 items-center justify-center text-[#111315] transition-colors hover:bg-black/[0.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#111315]"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
          <div aria-hidden="true" className="h-[1px] w-full bg-black/[0.07]" />
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="지도 축소"
            className="flex h-8 w-8 items-center justify-center text-[#111315] transition-colors hover:bg-black/[0.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#111315]"
          >
            <Minus aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom-Right Unified Glass GPS Radar Button */}
      <button
        type="button"
        onClick={onLocateMe}
        disabled={locating}
        aria-label="내 위치로 지도 이동"
        className={`absolute right-3 z-20 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold active:scale-95 hover:bg-[#111315] hover:text-[#C8FF00] disabled:opacity-60 ${GLASS_CONTROL_BASE} ${
          selectedEntry ? "bottom-[134px]" : "bottom-3.5"
        }`}
      >
        {locating ? (
          <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LocateFixed aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        <span>내 위치</span>
      </button>

      {/* Bottom Compact Floating Preview Card on Pin Click */}
      {selectedEntry && (
        <div
          key={selectedEntry.session.id}
          data-testid="map-preview-card"
          className="raw-preview-enter absolute bottom-3 left-3 right-3 z-20"
        >
          <div className="relative rounded-2xl border border-black/[0.1] bg-white/95 p-3 shadow-[0_14px_38px_-12px_rgba(17,19,21,0.3)] backdrop-blur-xl">
            <button
              type="button"
              onClick={() => onSelectPin(null)}
              aria-label="미리보기 닫기"
              className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/[0.06] text-[#555960] transition-colors hover:bg-black/[0.11] hover:text-[#111315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315]"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-3 pr-7">
              <div className="h-[60px] w-[80px] shrink-0 overflow-hidden rounded-xl bg-[#EEEEE8]">
                <img
                  src={selectedEntry.session.posterUrl}
                  alt={selectedEntry.session.title}
                  width={80}
                  height={60}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate font-grotesk text-[11px] font-semibold tabular-nums text-[#555960]">
                  {(
                    selectedEntry.session.recurrenceLabel ||
                    formatSessionDate(
                      selectedEntry.displayIso || selectedEntry.session.startsAt
                    )
                  ).replace(/\s*·\s*상시\s*운영/g, "")}
                  {selectedEntry.distKm !== null
                    ? ` · ${formatDistanceKm(selectedEntry.distKm)}`
                    : ""}
                </p>
                <h3 className="truncate font-display text-[14px] font-extrabold tracking-[-0.02em] text-[#111315]">
                  {selectedEntry.session.title}
                </h3>
                <p className="flex items-center gap-1 truncate text-[11px] text-[#555960]">
                  <MapPin
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 text-[#767B84]"
                  />
                  <span className="truncate">
                    {selectedEntry.session.locationName}
                  </span>
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-display text-[13px] font-extrabold tabular-nums text-[#111315]">
                    {formatPriceLabel(
                      selectedEntry.session.pricingType,
                      selectedEntry.session.priceKrw
                    )}
                  </span>
                  <Link
                    href={`/s/${selectedEntry.session.slug}`}
                    className="group inline-flex min-h-[28px] items-center gap-1 rounded-full bg-[#111315] px-3 py-1 text-[11px] font-extrabold text-[#C8FF00] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-1"
                  >
                    <span>바로 보기</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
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
