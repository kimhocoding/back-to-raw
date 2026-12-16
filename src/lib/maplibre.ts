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
