"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { HOST_PIN_PRESETS } from "@/lib/geo";

export interface PinPickerMapProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number, presetRegion?: string) => void;
}

const TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

export default function PinPickerMapInner({
  lat,
  lng,
  onChange,
}: PinPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [lat, lng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false,
    });

    L.tileLayer(TILE_URL, {
      maxZoom: 18,
      subdomains: "abcd",
    }).addTo(map);

    const icon = L.divIcon({
      className: "raw-pin-wrapper",
      html: `<div class="raw-pin-pill is-active">📍 집결지 핀</div>`,
      iconSize: [0, 0],
      iconAnchor: [48, 16],
    });

    markerRef.current = L.marker([lat, lng], { icon }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(5));
      const nextLng = Number(e.latlng.lng.toFixed(5));
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar scroll-fade-x">
        {HOST_PIN_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange(p.lat, p.lng, p.region)}
            className="shrink-0 rounded-full border border-black/[0.09] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111315] transition hover:border-[#111315] hover:bg-[#111315] hover:text-[#C8FF00]"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="h-[210px] w-full overflow-hidden rounded-2xl border border-black/[0.09] bg-[#EFF1EC]"
      />
      <p className="flex items-center justify-between text-[11px] text-[#5C6066]">
        <span>지도를 클릭하거나 위 거점 칩을 눌러 5초 만에 집결지 핀을 찍으세요.</span>
        <span className="font-mono text-[#111315]">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </p>
    </div>
  );
}
