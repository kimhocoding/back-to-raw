"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as MapLibreTypes from "maplibre-gl";
import { MapPin } from "lucide-react";
import { HOST_PIN_PRESETS, OPENFREEMAP_POSITRON_STYLE } from "@/lib/geo";
import { collapseAttributionControl, getMapLibre } from "@/lib/maplibre";

export interface PinPickerMapProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number, presetRegion?: string) => void;
}

function createPickerBeaconElement(): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "raw-beacon-root is-active always-tooltip";

  const pulse = document.createElement("div");
  pulse.className = "raw-beacon-pulse";

  const dot = document.createElement("div");
  dot.className = "raw-beacon-dot";

  const tooltip = document.createElement("div");
  tooltip.className = "raw-beacon-tooltip";
  const tDot = document.createElement("span");
  tDot.className = "raw-beacon-tooltip-dot";
  const tText = document.createElement("span");
  tText.textContent = "집결지 핀";
  tooltip.appendChild(tDot);
  tooltip.appendChild(tText);

  root.appendChild(pulse);
  root.appendChild(dot);
  root.appendChild(tooltip);
  return root;
}

export default function PinPickerMapInner({
  lat,
  lng,
  onChange,
}: PinPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreTypes.Map | null>(null);
  const markerRef = useRef<MapLibreTypes.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const maplibregl = getMapLibre();
    let map: MapLibreTypes.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: el,
        style: OPENFREEMAP_POSITRON_STYLE,
        center: [lng, lat],
        zoom: 13,
        maxZoom: 18,
        scrollZoom: false,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-left"
      );
      collapseAttributionControl(el);
      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right"
      );

      map.on("load", () => {
        collapseAttributionControl(el);
      });

      const markerEl = createPickerBeaconElement();
      markerRef.current = new maplibregl.Marker({
        element: markerEl,
        anchor: "center",
      })
        .setLngLat([lng, lat])
        .addTo(map);

      map.on("click", (e) => {
        const nextLat = Number(e.lngLat.lat.toFixed(5));
        const nextLng = Number(e.lngLat.lng.toFixed(5));
        onChangeRef.current(nextLat, nextLng);
      });

      mapRef.current = map;

      const timer = window.setTimeout(() => {
        try {
          map?.resize();
          collapseAttributionControl(el);
        } catch {
          // ignore
        }
      }, 150);

      return () => {
        window.clearTimeout(timer);
        try {
          map?.remove();
        } catch {
          // ignore
        }
        mapRef.current = null;
        markerRef.current = null;
      };
    } catch {
      queueMicrotask(() => setMapError(true));
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLngLat([lng, lat]);
    try {
      map.easeTo({
        center: [lng, lat],
        zoom: Math.max(map.getZoom(), 15),
        duration: 400,
      });
    } catch {
      // ignore
    }
  }, [lat, lng]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar scroll-fade-x">
        {HOST_PIN_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange(p.lat, p.lng, p.region)}
            className="shrink-0 rounded-[4px] border border-[#DCDAD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] hover:bg-[#0E0F10] hover:text-white"
          >
            {p.label}
          </button>
        ))}
      </div>

      {mapError ? (
        <div className="flex h-[210px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#DCDAD3] bg-[#F2F1EC] text-[12px] font-semibold text-[#5A5D62]">
          <MapPin aria-hidden="true" className="h-4 w-4 text-[#0E0F10]" />
          <span>위 거점 버튼으로 집결지 좌표를 선택할 수 있습니다.</span>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-[210px] w-full overflow-hidden rounded-[8px] border border-[#DCDAD3] bg-[#F2F1EC]"
        />
      )}

      <p className="flex items-center justify-between text-[11px] text-[#5A5D62]">
        <span>지도를 클릭하거나 위 거점 버튼을 눌러 5초 만에 집결지 핀을 찍으세요.</span>
        <span className="font-mono tabular-nums text-[#0E0F10]">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </p>
    </div>
  );
}
