"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Loader2,
  Maximize2,
  Move,
  RotateCcw,
  Scan,
  X,
  ZoomIn,
} from "lucide-react";

export interface ImageFramingModalProps {
  file: File | null;
  aspectRatio: number; // e.g., 4 / 3 for session posters, 3 / 1 for host banners
  outputWidth: number; // e.g., 1200 or 1440
  outputHeight: number; // e.g., 900 or 480
  title?: string;
  onCancel: () => void;
  onConfirm: (framedFile: File) => void | Promise<void>;
}

type FrameMode = "fit" | "fill";

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function ImageFramingModalInner({
  file,
  aspectRatio,
  outputWidth,
  outputHeight,
  title = "사진 비율 맞추기",
  onCancel,
  onConfirm,
}: Omit<ImageFramingModalProps, "file"> & { file: File }) {
  const objectUrl = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => {
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [mode, setMode] = useState<FrameMode>("fit");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: outputWidth,
    h: outputHeight,
  });
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [applying, setApplying] = useState(false);

  // Relative dimensions of cover-scaled image as multiples of stage width/height
  const coverMetrics = useMemo(() => {
    const imgRatio = naturalSize.w / Math.max(1, naturalSize.h);
    let baseWFrac = 1;
    let baseHFrac = 1;
    if (imgRatio > aspectRatio) {
      baseHFrac = 1;
      baseWFrac = imgRatio / aspectRatio;
    } else {
      baseWFrac = 1;
      baseHFrac = aspectRatio / imgRatio;
    }
    const drawWFrac = baseWFrac * zoom;
    const drawHFrac = baseHFrac * zoom;
    const maxPanX = Math.max(0, (drawWFrac - 1) / 2);
    const maxPanY = Math.max(0, (drawHFrac - 1) / 2);
    return { drawWFrac, drawHFrac, maxPanX, maxPanY };
  }, [naturalSize, aspectRatio, zoom]);

  const clampedPanX = clamp(pan.x, -coverMetrics.maxPanX, coverMetrics.maxPanX);
  const clampedPanY = clamp(pan.y, -coverMetrics.maxPanY, coverMetrics.maxPanY);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "fill") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: clampedPanX,
      startPanY: clampedPanY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "fill" || !dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dxFrac = (e.clientX - dragRef.current.startX) / rect.width;
    const dyFrac = (e.clientY - dragRef.current.startY) / rect.height;
    setPan({
      x: clamp(
        dragRef.current.startPanX + dxFrac,
        -coverMetrics.maxPanX,
        coverMetrics.maxPanX
      ),
      y: clamp(
        dragRef.current.startPanY + dyFrac,
        -coverMetrics.maxPanY,
        coverMetrics.maxPanY
      ),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    setApplying(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#111315";
      ctx.fillRect(0, 0, outputWidth, outputHeight);

      if (mode === "fit") {
        // 1) Soft blurred backdrop covering full canvas
        const coverScale =
          Math.max(
            outputWidth / img.naturalWidth,
            outputHeight / img.naturalHeight
          ) * 1.12;
        const bgW = img.naturalWidth * coverScale;
        const bgH = img.naturalHeight * coverScale;
        const bgX = (outputWidth - bgW) / 2;
        const bgY = (outputHeight - bgH) / 2;

        ctx.save();
        ctx.filter = "blur(26px) brightness(0.54)";
        ctx.drawImage(img, bgX, bgY, bgW, bgH);
        ctx.restore();

        // Subtle dark veil for crisp contrast
        ctx.fillStyle = "rgba(17, 19, 21, 0.22)";
        ctx.fillRect(0, 0, outputWidth, outputHeight);

        // 2) Full uncropped original centered cleanly (0 pixels clipped)
        const containScale = Math.min(
          outputWidth / img.naturalWidth,
          outputHeight / img.naturalHeight
        );
        const fgW = img.naturalWidth * containScale;
        const fgH = img.naturalHeight * containScale;
        const fgX = (outputWidth - fgW) / 2;
        const fgY = (outputHeight - fgH) / 2;
        ctx.drawImage(img, fgX, fgY, fgW, fgH);
      } else {
        // Exact 1:1 match with Fill preview stage
        const outW = coverMetrics.drawWFrac * outputWidth;
        const outH = coverMetrics.drawHFrac * outputHeight;
        const dx = (outputWidth - outW) / 2 + clampedPanX * outputWidth;
        const dy = (outputHeight - outH) / 2 + clampedPanY * outputHeight;
        ctx.drawImage(img, dx, dy, outW, outH);
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
      );
      if (!blob) return;

      const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
      const framedFile = new File([blob], `${baseName}-framed.jpg`, {
        type: "image/jpeg",
      });
      await onConfirm(framedFile);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      data-testid="image-framing-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={() => !applying && onCancel()}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[8px] border border-[#0E0F10] bg-white shadow-[0_24px_60px_-20px_rgba(14,15,16,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#F5F4F0] px-5 py-4">
          <div>
            <h3 className="font-display text-[17px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              {title}
            </h3>
            <p className="text-[11.5px] tabular-nums text-[#5A5D62]">
              출력 규격 {outputWidth}×{outputHeight} · 잘림 없이 깔끔하게 맞춰드립니다
            </p>
          </div>
          <button
            type="button"
            disabled={applying}
            onClick={onCancel}
            aria-label="닫기"
            className="rounded-[6px] border border-[#DCDAD3] bg-white p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="framing-mode-fit"
              onClick={() => setMode("fit")}
              className={`rounded-[6px] border p-3 text-left transition-colors ${
                mode === "fit"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold">
                  <Scan className="h-3.5 w-3.5" />
                  원본 전체 맞춤 (안 잘림)
                </span>
                {mode === "fit" && (
                  <span className="rounded-[4px] bg-[#E8451E] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                    추천
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-[11px] leading-snug ${
                  mode === "fit" ? "text-white/75" : "text-[#5A5D62]"
                }`}
              >
                세로 포스터·단체 사진도 단 1픽셀도 잘리지 않습니다
              </p>
            </button>

            <button
              type="button"
              data-testid="framing-mode-fill"
              onClick={() => setMode("fill")}
              className={`rounded-[6px] border p-3 text-left transition-colors ${
                mode === "fill"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold">
                  <Maximize2 className="h-3.5 w-3.5" />
                  화면 꽉 채우기
                </span>
                {mode === "fill" && (
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                )}
              </div>
              <p
                className={`mt-1 text-[11px] leading-snug ${
                  mode === "fill" ? "text-white/75" : "text-[#5A5D62]"
                }`}
              >
                드래그·확대로 원하는 위치에 맞춰 프레임을 채웁니다
              </p>
            </button>
          </div>

          {/* Interactive Framing Stage (Exact Aspect Ratio Match) */}
          <div className="flex justify-center">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ aspectRatio: String(aspectRatio) }}
              className={`relative w-full overflow-hidden rounded-[6px] border border-[#0E0F10]/20 bg-[#0E0F10] select-none ${
                mode === "fill" ? "cursor-grab active:cursor-grabbing touch-none" : ""
              }`}
            >
              {/* Hidden source img for reliable naturalWidth/naturalHeight & canvas draw */}
              <img
                ref={imgRef}
                src={objectUrl}
                alt="원본 소스"
                onLoad={(e) => {
                  const el = e.currentTarget;
                  if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                    setNaturalSize({
                      w: el.naturalWidth,
                      h: el.naturalHeight,
                    });
                  }
                }}
                className="pointer-events-none hidden"
              />

              {mode === "fit" ? (
                <>
                  <img
                    src={objectUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-50"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[#0E0F10]/20" />
                  <img
                    src={objectUrl}
                    alt="원본 전체 미리보기"
                    className="pointer-events-none relative z-10 h-full w-full object-contain"
                  />
                </>
              ) : (
                <>
                  <img
                    src={objectUrl}
                    alt="꽉 채우기 미리보기"
                    draggable={false}
                    style={{
                      width: `${coverMetrics.drawWFrac * 100}%`,
                      height: `${coverMetrics.drawHFrac * 100}%`,
                      left: `${(0.5 - coverMetrics.drawWFrac / 2 + clampedPanX) * 100}%`,
                      top: `${(0.5 - coverMetrics.drawHFrac / 2 + clampedPanY) * 100}%`,
                    }}
                    className="pointer-events-none absolute max-w-none"
                  />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-[4px] bg-[#0E0F10]/85 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-sm">
                    <Move className="h-3 w-3 text-[#E8451E]" />
                    드래그하여 위치 이동
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Fill Mode Controls (Zoom Slider + Reset) */}
          {mode === "fill" && (
            <div className="flex items-center gap-3 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2.5">
              <ZoomIn className="h-4 w-4 shrink-0 text-[#5A5D62]" />
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="사진 확대 비율"
                className="flex-1 accent-[#0E0F10]"
              />
              <span className="w-10 text-right font-grotesk text-[12px] font-bold tabular-nums text-[#0E0F10]">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                <RotateCcw className="h-3 w-3" />
                위치 초기화
              </button>
            </div>
          )}

          {/* Reassurance Notice */}
          <p className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] px-3.5 py-2 text-center text-[11.5px] font-medium text-[#5A5D62]">
            모든 화면(홈·지도·상세)에서 지금 보이는 비율 그대로 잘림 없이 노출됩니다
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-[#E6E5E0] bg-[#F5F4F0] px-5 py-3.5">
          <button
            type="button"
            disabled={applying}
            onClick={onCancel}
            className="rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2 text-[13px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            취소
          </button>
          <button
            type="button"
            disabled={applying}
            data-testid="framing-apply-btn"
            onClick={() => void handleApply()}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
          >
            {applying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            {applying ? "적용 중..." : "이대로 적용하기"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageFramingModal(props: ImageFramingModalProps) {
  if (!props.file) return null;
  const fileKey = `${props.file.name}-${props.file.size}-${props.file.lastModified}`;
  return (
    <ImageFramingModalInner
      key={fileKey}
      {...props}
      file={props.file}
    />
  );
}
