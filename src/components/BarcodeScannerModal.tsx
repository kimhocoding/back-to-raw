"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  ScanBarcode,
  X,
} from "lucide-react";
import { BrowserMultiFormatReader, IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

export interface BarcodeScanResult {
  ok: boolean;
  attendeeName?: string;
  statusLabel?: string;
  message: string;
}

interface BarcodeScannerModalProps {
  sessionTitle: string;
  onDetectCode: (code: string) => Promise<BarcodeScanResult>;
  onClose: () => void;
}

const COOLDOWN_MS = 2500;

export function BarcodeScannerModal({
  sessionTitle,
  onDetectCode,
  onClose,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number } | null>(null);
  const processingRef = useRef(false);
  const onDetectRef = useRef(onDetectCode);

  useEffect(() => {
    onDetectRef.current = onDetectCode;
  }, [onDetectCode]);

  const [cameraState, setCameraState] = useState<"starting" | "ready" | "error">(
    "starting"
  );
  const [cameraError, setCameraError] = useState<string>("");
  const [manualCode, setManualCode] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);
  const [feedback, setFeedback] = useState<BarcodeScanResult | null>(null);

  const stopCameraTracks = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {
      // ignore cleanup errors
    }
    controlsRef.current = null;
    const videoEl = videoRef.current;
    if (videoEl && videoEl.srcObject) {
      const stream = videoEl.srcObject as MediaStream;
      try {
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore track stop errors
      }
      videoEl.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopCameraTracks();
    onClose();
  }, [stopCameraTracks, onClose]);

  const processCode = useCallback(async (raw: string, fromCamera: boolean) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned || processingRef.current) return;

    if (fromCamera) {
      const now = Date.now();
      const prev = lastScannedRef.current;
      if (prev && prev.code === cleaned && now - prev.at < COOLDOWN_MS) {
        return;
      }
      lastScannedRef.current = { code: cleaned, at: now };
    }

    processingRef.current = true;
    try {
      const result = await onDetectRef.current(cleaned);
      setFeedback(result);
      if (result.ok && typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate?.(80);
        } catch {
          // ignore vibrate unsupported
        }
      }
    } finally {
      processingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const videoEl = videoRef.current;

    const startScanner = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        if (!cancelled) {
          setCameraState("error");
          setCameraError(
            "카메라 권한이 없거나 기기에서 카메라를 사용할 수 없습니다. 아래에 체크인 코드를 직접 입력해 출석 처리할 수 있어요."
          );
        }
        return;
      }

      if (!videoEl) return;

      try {
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.CODE_128,
          BarcodeFormat.QR_CODE,
        ]);
        const reader = new BrowserMultiFormatReader(hints);

        const controls = await reader.decodeFromConstraints(
          {
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          videoEl,
          (result) => {
            if (cancelled || !result) return;
            const text = result.getText();
            if (text) {
              void processCode(text, true);
            }
          }
        );

        if (cancelled) {
          controls.stop();
          stopCameraTracks();
          return;
        }
        controlsRef.current = controls;
        setCameraState("ready");
      } catch {
        if (!cancelled) {
          setCameraState("error");
          setCameraError(
            "카메라 권한이 없거나 기기에서 카메라를 사용할 수 없습니다. 아래에 체크인 코드를 직접 입력해 출석 처리할 수 있어요."
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      stopCameraTracks();
    };
  }, [processCode, stopCameraTracks]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned || submittingManual) return;
    setSubmittingManual(true);
    try {
      await processCode(cleaned, false);
      setManualCode("");
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="바코드 카메라 스캔 출석"
      data-testid="barcode-scanner-modal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#121F18]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-[26px] border border-[#121F18]/[0.12] bg-[#FAFBF9] shadow-[0_28px_64px_-20px_rgba(18,31,24,0.42)] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-[#1B4332] px-5 py-4 text-[#FAFBF9]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
              <ScanBarcode className="h-4 w-4 text-[#FAFBF9]" />
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-extrabold leading-tight">
                바코드 스캔 출석
              </p>
              <p className="mt-0.5 truncate text-[11.5px] text-white/75">
                {sessionTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="barcode-scanner-close"
            onClick={handleClose}
            aria-label="스캐너 닫기"
            className="rounded-full bg-white/12 p-1.5 text-white/90 transition-colors hover:bg-white/22 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Camera Viewfinder */}
        <div className="p-4 sm:p-5">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] border border-[#121F18]/[0.12] bg-[#121F18]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full object-cover ${
                cameraState === "error" ? "opacity-0" : "opacity-100"
              }`}
            />

            {/* Viewfinder Frame Overlay */}
            {cameraState !== "error" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-7">
                <div className="relative h-32 w-full max-w-[270px] rounded-[14px] border-2 border-[#9FD3B8]/80 shadow-[0_0_0_9999px_rgba(18,31,24,0.36)]">
                  <div className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#9FD3B8] shadow-[0_0_10px_rgba(159,211,184,0.9)]" />
                </div>
              </div>
            )}

            {/* Starting overlay */}
            {cameraState === "starting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#121F18]/85 px-5 text-center text-[#FAFBF9]">
                <Loader2 className="h-6 w-6 animate-spin text-[#9FD3B8]" />
                <p className="text-[13px] font-semibold">카메라를 연결하는 중...</p>
              </div>
            )}

            {/* Error / Fallback Overlay */}
            {cameraState === "error" && (
              <div
                data-testid="barcode-scanner-camera-fallback"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#F3F7F4] px-6 text-center"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
                  <Camera className="h-5 w-5" />
                </span>
                <p className="text-[13px] font-bold text-[#121F18]">
                  카메라를 사용할 수 없어요
                </p>
                <p className="text-[12px] leading-relaxed text-[#53635A] break-keep">
                  {cameraError}
                </p>
              </div>
            )}

            {/* Ready hint badge */}
            {cameraState === "ready" && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
                <span className="rounded-full bg-[#121F18]/75 px-3 py-1 text-[11px] font-semibold text-[#FAFBF9] backdrop-blur-xs">
                  패스의 바코드를 가로선에 맞춰 비춰주세요 · 연속 스캔 가능
                </span>
              </div>
            )}
          </div>

          {/* Instant Scan Feedback Banner */}
          {feedback && (
            <div
              data-testid="barcode-scan-feedback"
              data-ok={feedback.ok ? "true" : "false"}
              className={`mt-3 flex items-center gap-2 rounded-[14px] border px-3.5 py-2.5 text-[12.5px] font-bold ${
                feedback.ok
                  ? "border-[#1B4332]/25 bg-[#EEF4F0] text-[#1B4332]"
                  : "border-[#B84A32]/25 bg-[#FDF2EF] text-[#B84A32]"
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 break-keep">{feedback.message}</span>
            </div>
          )}

          {/* Always-Available Direct Code Input Fallback */}
          <form
            onSubmit={handleManualSubmit}
            className="mt-3.5 flex items-center gap-1.5 rounded-[14px] border border-[#121F18]/[0.10] bg-white p-1.5 pl-3.5"
          >
            <input
              type="text"
              data-testid="scanner-manual-input"
              aria-label="체크인 코드 직접 입력"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="직접 입력 (예: RAW-4821)"
              className="h-9 min-w-0 flex-1 bg-transparent font-mono text-[13px] font-semibold uppercase text-[#121F18] placeholder:font-sans placeholder:font-medium placeholder:text-[#7C8C83] focus:outline-none"
            />
            <button
              type="submit"
              data-testid="scanner-manual-submit"
              disabled={submittingManual || !manualCode.trim()}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-45"
            >
              {submittingManual ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                "출석 처리"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
