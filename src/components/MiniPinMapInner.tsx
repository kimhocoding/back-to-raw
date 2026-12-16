"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as MapLibreTypes from "maplibre-gl";
import { MapPin } from "lucide-react";
import { OPENFREEMAP_BRIGHT_STYLE } from "@/lib/geo";
import { collapseAttributionControl, getMapLibre } from "@/lib/maplibre";

export interface MiniPinMapProps {
  lat: number;
  lng: number;
  label: string;
}

function createVenueBeaconElement(label: string): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "raw-beacon-root is-active always-tooltip";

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
  tText.textContent = label;
  tooltip.appendChild(tDot);
  tooltip.appendChild(tText);

  root.appendChild(pulse);
  root.appendChild(dot);
  root.appendChild(tooltip);
  return root;
}

export default function MiniPinMapInner({ lat, lng, label }: MiniPinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreTypes.Map | null>(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const maplibregl = getMapLibre();
    let map: MapLibreTypes.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: el,
        style: OPENFREEMAP_BRIGHT_STYLE,
        center: [lng, lat],
        zoom: 14,
        maxZoom: 18,
        minZoom: 9,
        scrollZoom: false,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-left"
      );

      map.on("load", () => {
        collapseAttributionControl(el);
      });

      const markerEl = createVenueBeaconElement(label);
      new maplibregl.Marker({ element: markerEl, anchor: "center" })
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
      }, 150);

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

  if (mapError) {
    return (
      <div
        data-testid="mini-pin-map"
        className="flex h-[156px] w-full items-center justify-center gap-2 rounded-2xl border border-black/[0.08] bg-[#F2F2ED] text-[12px] font-semibold text-[#5C6066]"
      >
        <MapPin className="h-4 w-4 text-[#111315]" />
        <span>
          {label} ({lat.toFixed(4)}, {lng.toFixed(4)})
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="mini-pin-map"
      className="h-[156px] w-full overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F2F2ED]"
    />
  );
}
