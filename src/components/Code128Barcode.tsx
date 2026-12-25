"use client";

import React, { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";

interface Code128BarcodeProps {
  value: string;
  className?: string;
}

export function Code128Barcode({
  value,
  className = "",
}: Code128BarcodeProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [failed, setFailed] = useState(false);
  const cleanValue = value.trim();

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (!cleanValue) {
      queueMicrotask(() => setFailed(true));
      return;
    }

    try {
      JsBarcode(svg, cleanValue, {
        format: "CODE128",
        lineColor: "#121F18",
        background: "#FFFFFF",
        width: 2,
        height: 68,
        margin: 12,
        displayValue: false,
      });
      queueMicrotask(() => setFailed(false));
    } catch {
      queueMicrotask(() => setFailed(true));
    }
  }, [cleanValue]);

  if (!cleanValue || failed) {
    return (
      <div
        data-testid="checkin-barcode-fallback"
        className="flex h-[76px] w-full items-center justify-center rounded-[10px] bg-[#FAFBF9] font-mono text-[13px] font-bold tracking-[0.14em] text-[#53635A]"
      >
        {cleanValue || "CODE-UNAVAILABLE"}
      </div>
    );
  }

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label={`체크인 바코드 ${cleanValue}`}
      data-testid="checkin-barcode-svg"
      className={`h-auto w-full max-w-[260px] ${className}`}
    />
  );
}
