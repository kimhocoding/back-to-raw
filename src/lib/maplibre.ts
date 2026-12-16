"use client";

import * as maplibregl from "maplibre-gl";

let configured = false;

export function getMapLibre() {
  if (!configured && typeof window !== "undefined") {
    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");
    configured = true;
  }
  return maplibregl;
}

export function collapseAttributionControl(container: HTMLElement | null) {
  if (!container) return;
  const attrib = container.querySelector(".maplibregl-ctrl-attrib");
  if (!attrib) return;
  attrib.classList.remove("maplibregl-compact-show");
  attrib.removeAttribute("open");
}
