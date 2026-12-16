"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import L from "leaflet";
import { ArrowRight, LocateFixed, Loader2, MapPin, X } from "lucide-react";
import { SessionItem } from "@/lib/types";
import {
  DEFAULT_MAP_CENTER,
  ESRI_TOPO_ATTRIBUTION,
  ESRI_TOPO_TILE_URL,
  GeoCoords,
  MAP_JUMP_HUBS,
  formatDistanceKm,
  formatPinLabel,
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
  onSelectPin: (sessionId: string | null) => void;
  userPos: GeoCoords | null;
  locating: boolean;
  onLocateMe: () => void;
  activeHub: string;
  onHubJump: (hubId: string) => void;
  heightClassName?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function UnifiedMapPaneInner({
  items,
  hoveredId,
  selectedId,
  onSelectPin,
  userPos,
  locating,
  onLocateMe,
  activeHub,
  onHubJump,
  heightClassName = "h-[calc(100vh-100px)] min-h-[520px]",
}: UnifiedMapPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const userMarkerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectPin);

  useEffect(() => {
    onSelectRef.current = onSelectPin;
  }, [onSelectPin]);

  const activePinId = hoveredId ?? selectedId;
  const selectedEntry = selectedId
    ? items.find((i) => i.session.id === selectedId) ?? null
    : null;

  // Mount Leaflet map once with Esri World Topo Map (no API key, crisp Korean labels + terrain)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng],
      zoom: 11,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(ESRI_TOPO_TILE_URL, {
      attribution: ESRI_TOPO_ATTRIBUTION,
      maxZoom: 18,
    }).addTo(map);

    L.control.zoom({ position: "topright" }).addTo(map);

    map.on("click", () => {
      onSelectRef.current(null);
    });

    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    const markers = markersRef.current;

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markers.clear();
      userMarkerRef.current = null;
    };
  }, []);

  // Fly map when activeHub changes (only when map container has non-zero dimensions)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeHub) return;
    const hub = MAP_JUMP_HUBS.find((h) => h.id === activeHub);
    if (!hub) return;
    const size = map.getSize();
    if (size.x > 0 && size.y > 0) {
      map.flyTo([hub.lat, hub.lng], hub.zoom, { duration: 0.55 });
    } else {
      map.setView([hub.lat, hub.lng], hub.zoom, { animate: false });
    }
  }, [activeHub]);

  // Fly map when userPos is newly acquired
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

    const size = map.getSize();
    if (size.x > 0 && size.y > 0) {
      map.flyTo([userPos.lat, userPos.lng], 13, { duration: 0.6 });
    } else {
      map.setView([userPos.lat, userPos.lng], 13, { animate: false });
    }
  }, [userPos]);

  // Render athletic capsule pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    items.forEach(({ session, coords }) => {
      const isActive = session.id === activePinId;
      const label = escapeHtml(formatPinLabel(session));

      const icon = L.divIcon({
        className: "raw-pin-wrapper",
        html: `<div class="raw-pin-pill ${isActive ? "is-active" : ""}">${label}</div>`,
        iconSize: [0, 0],
        iconAnchor: [46, 15],
      });

      const marker = L.marker([coords.lat, coords.lng], {
        icon,
        zIndexOffset: isActive ? 1000 : 10,
      }).addTo(map);

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRef.current(session.id);
        const size = map.getSize();
        if (size.x > 0 && size.y > 0) {
          map.flyTo([coords.lat, coords.lng], Math.max(map.getZoom(), 13), {
            duration: 0.45,
          });
        }
      });

      markersRef.current.set(session.id, marker);
    });
  }, [items, activePinId]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[22px] border border-black/[0.09] bg-[#EFF1EC] shadow-[0_12px_36px_-18px_rgba(17,19,21,0.2)] ${heightClassName}`}
    >
      {/* Esri World Topo Map Canvas */}
      <div
        ref={containerRef}
        data-testid="unified-map-canvas"
        className="h-full w-full"
      />

      {/* Top-Left Seoul Core Hub Quick Jump Chips */}
      <div className="pointer-events-none absolute left-3 top-3 right-12 z-[400] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                  : "bg-white/92 text-[#111315] border border-black/[0.08] hover:bg-white"
              }`}
            >
              {hub.label}
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Floating GPS Button */}
      <button
        type="button"
        onClick={onLocateMe}
        disabled={locating}
        className={`absolute right-3 z-[400] inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white/95 px-3.5 py-2 text-[12px] font-bold text-[#111315] shadow-md backdrop-blur transition hover:bg-[#111315] hover:text-[#C8FF00] disabled:opacity-60 ${
          selectedEntry ? "bottom-[138px]" : "bottom-4"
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
          className="absolute bottom-3 left-3 right-3 z-[400]"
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
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EEEEE8]">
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
                  <span className="truncate">{selectedEntry.session.locationName}</span>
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
