"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";

export interface MiniPinMapProps {
  lat: number;
  lng: number;
  label: string;
}

const TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function MiniPinMapInner({ lat, lng, label }: MiniPinMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: true,
      attributionControl: false,
    });

    L.tileLayer(TILE_URL, {
      maxZoom: 18,
      subdomains: "abcd",
    }).addTo(map);

    const icon = L.divIcon({
      className: "raw-pin-wrapper",
      html: `<div class="raw-pin-pill is-active">📍 ${escapeHtml(label)}</div>`,
      iconSize: [0, 0],
      iconAnchor: [55, 16],
    });

    L.marker([lat, lng], { icon, interactive: false }).addTo(map);

    mapRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, label]);

  return (
    <div
      ref={containerRef}
      data-testid="mini-pin-map"
      className="h-[180px] w-full overflow-hidden rounded-2xl border border-black/[0.08] bg-[#EFF1EC]"
    />
  );
}
