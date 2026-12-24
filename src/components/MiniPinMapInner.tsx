"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as MapLibreTypes from "maplibre-gl";
import { LocateFixed, MapPin, Minus, Plus } from "lucide-react";
import { OPENFREEMAP_POSITRON_STYLE } from "@/lib/geo";
import { collapseAttributionControl, getMapLibre } from "@/lib/maplibre";

export interface MiniPinMapProps {
  lat: number;
  lng: number;
  label: string;
  heightClassName?: string;
}

const MIN_ZOOM = 9;
const MAX_ZOOM = 18;
const DEFAULT_ZOOM = 14;

function createDeepPineVenueMarker(label: string): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "relative flex flex-col items-center";

  const pill = document.createElement("div");
  pill.className =
    "mb-2 inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-[#121F18]/[0.1] bg-white px-3 py-1 text-[11.5px] font-bold text-[#121F18] shadow-[0_8px_20px_-8px_rgba(18,31,24,0.28)]";
  const pillDot = document.createElement("span");
  pillDot.className = "h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]";
  const pillText = document.createElement("span");
  pillText.className = "truncate";
  pillText.textContent = label;
  pill.appendChild(pillDot);
  pill.appendChild(pillText);

  const pinWrap = document.createElement("div");
  pinWrap.className = "relative flex h-6 w-6 items-center justify-center";

  const pulse = document.createElement("span");
  pulse.className = "raw-beacon-pulse";
  pulse.style.opacity = "1";
  pulse.style.width = "26px";
  pulse.style.height = "26px";
  pulse.style.background = "rgba(27, 67, 50, 0.22)";
  pulse.style.animation = "rawBeaconPulse 1.8s ease-out infinite";

  const dot = document.createElement("span");
  dot.className =
    "relative z-10 h-3.5 w-3.5 rounded-full border-[2.5px] border-white bg-[#1B4332] shadow-[0_3px_10px_rgba(27,67,50,0.4)]";

  pinWrap.appendChild(pulse);
  pinWrap.appendChild(dot);

  root.appendChild(pill);
  root.appendChild(pinWrap);
  return root;
}

export default function MiniPinMapInner({
  lat,
  lng,
  label,
  heightClassName = "h-[240px] sm:h-[270px]",
}: MiniPinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreTypes.Map | null>(null);
  const [mapError, setMapError] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const maplibregl = getMapLibre();
    let map: MapLibreTypes.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: el,
        style: OPENFREEMAP_POSITRON_STYLE,
        center: [lng, lat],
        zoom: DEFAULT_ZOOM,
        maxZoom: MAX_ZOOM,
        minZoom: MIN_ZOOM,
        scrollZoom: true,
        doubleClickZoom: true,
        dragPan: true,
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
      });

      map.on("zoomend", () => {
        if (map) setZoomLevel(map.getZoom());
      });

      map.on("error", (e) => {
        if (e?.error && /webgl/i.test(String(e.error))) {
          setMapError(true);
        }
      });

      const markerEl = createDeepPineVenueMarker(label);
      new maplibregl.Marker({ element: markerEl, anchor: "bottom" })
        .setLngLat([lng, lat])
        .addTo(map);

      mapRef.current = map;

      const timer = window.setTimeout(() => {
        try {
          map?.resize();
          collapseAttributionControl(el);
        } catch {
          // ignore resize errors on unmount
        }
      }, 160);

      return () => {
        window.clearTimeout(timer);
        try {
          map?.remove();
        } catch {
          // ignore cleanup errors
        }
        mapRef.current = null;
      };
    } catch {
      queueMicrotask(() => setMapError(true));
      return;
    }
  }, [lat, lng, label]);

  const canZoomIn = zoomLevel < MAX_ZOOM - 0.05;
  const canZoomOut = zoomLevel > MIN_ZOOM + 0.05;

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map || !canZoomIn) return;
    map.stop();
    map.zoomIn({ duration: 220 });
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map || !canZoomOut) return;
    map.stop();
    map.zoomOut({ duration: 220 });
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.stop();
    map.flyTo({ center: [lng, lat], zoom: DEFAULT_ZOOM, duration: 320 });
  };

  if (mapError) {
    return (
      <div
        data-testid="mini-pin-map"
        className={`flex w-full items-center justify-center gap-2 rounded-[20px] border border-[#121F18]/[0.09] bg-[#EEF4F0]/60 px-4 text-[12.5px] font-semibold text-[#53635A] ${heightClassName}`}
      >
        <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-[#1B4332]" />
        <span className="truncate">
          {label} ({lat.toFixed(4)}, {lng.toFixed(4)})
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="mini-pin-map"
      data-zoom={zoomLevel.toFixed(2)}
      className={`explore-map-canvas relative isolate z-0 w-full overflow-hidden rounded-[20px] border border-[#121F18]/[0.09] bg-[#EEF4F0]/50 ${heightClassName}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-Right Deep Pine Zoom & Recenter Control Stack */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        <div
          role="group"
          aria-label="지도 확대 및 축소"
          className="flex flex-col overflow-hidden rounded-xl border border-[#121F18]/[0.12] bg-white/95 shadow-sm backdrop-blur"
        >
          <button
            type="button"
            data-testid="mini-map-zoom-in"
            aria-label="지도 확대"
            disabled={!canZoomIn}
            onClick={handleZoomIn}
            className="inline-flex h-8 w-8 items-center justify-center border-b border-[#121F18]/[0.08] text-[#121F18] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            data-testid="mini-map-zoom-out"
            aria-label="지도 축소"
            disabled={!canZoomOut}
            onClick={handleZoomOut}
            className="inline-flex h-8 w-8 items-center justify-center text-[#121F18] transition-colors hover:bg-[#EEF4F0] hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          aria-label="집결 장소 중심으로 이동"
          onClick={handleRecenter}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#121F18]/[0.12] bg-white/95 text-[#1B4332] shadow-sm backdrop-blur transition-colors hover:bg-[#EEF4F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
        >
          <LocateFixed className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
