"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Loader2, Share2, X } from "lucide-react";
import { COVER_GALLERY_PRESETS, HostProfile, SessionItem } from "@/lib/types";
import { formatPriceLabel, getEffectiveSessionStart } from "@/lib/format";
import { useApp } from "@/lib/store";

interface StoryPosterModalProps {
  session: SessionItem;
  host?: HostProfile;
  onClose: () => void;
}

function formatPosterDateStampKst(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      month: "short",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? "";
    const month = get("month").toUpperCase();
    const day = get("day").padStart(2, "0");
    const weekday = get("weekday").toUpperCase();
    const rawHour = get("hour");
    const hour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");
    const minute = get("minute").padStart(2, "0");
    return `${month} ${day} · ${weekday} · ${hour}:${minute}`;
  } catch {
    return "";
  }
}

function drawSpacedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    letterSpacing * Math.max(0, chars.length - 1);

  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  let cursorX = centerX - totalWidth / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
  ctx.textAlign = prevAlign;
}

function drawCenteredWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return startY;

  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushTruncatedLast = (base: string) => {
    let trimmed = base.trim();
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    lines.push(`${trimmed}…`);
  };

  for (let wIdx = 0; wIdx < words.length; wIdx++) {
    const word = words[wIdx];
    const candidate = current ? `${current} ${word}` : word;

    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      if (lines.length + 1 >= maxLines) {
        pushTruncatedLast(`${current} ${word}`);
        current = "";
        break;
      }
      lines.push(current);
      current = "";
    }

    // Word itself exceeds maxWidth — break by character
    if (ctx.measureText(word).width > maxWidth) {
      const chars = Array.from(word);
      let chunk = "";
      for (let cIdx = 0; cIdx < chars.length; cIdx++) {
        const test = chunk + chars[cIdx];
        if (ctx.measureText(test).width > maxWidth && chunk.length > 0) {
          if (lines.length + 1 >= maxLines) {
            pushTruncatedLast(chunk);
            chunk = "";
            break;
          }
          lines.push(chunk);
          chunk = chars[cIdx];
        } else {
          chunk = test;
        }
      }
      if (lines.length >= maxLines) {
        current = "";
        break;
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  const prevAlign = ctx.textAlign;
  ctx.textAlign = "center";
  let cursorY = startY;
  for (const line of lines) {
    ctx.fillText(line, centerX, cursorY);
    cursorY += lineHeight;
  }
  ctx.textAlign = prevAlign;
  return cursorY;
}

function drawCenteredSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  maxWidth: number
) {
  let out = text.trim();
  if (ctx.measureText(out).width > maxWidth) {
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
      out = out.slice(0, -1);
    }
    out = `${out}…`;
  }
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "center";
  ctx.fillText(out, centerX, y);
  ctx.textAlign = prevAlign;
}

export function StoryPosterModal({
  session,
  host,
  onClose,
}: StoryPosterModalProps) {
  const { showToast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasCustomCoverPhoto = Boolean(
    session.posterUrl &&
      !session.posterUrl.startsWith("/posters/") &&
      !COVER_GALLERY_PRESETS.some((p) => p.url === session.posterUrl)
  );
  const [theme, setTheme] = useState<"light" | "dark" | "photo">(() =>
    session.posterUrl?.includes("-02.jpg") ? "dark" : "light"
  );
  const [rendering, setRendering] = useState(true);
  const [dataUrl, setDataUrl] = useState<string>("");
  const [sharing, setSharing] = useState(false);
  const [canNativeShare] = useState(() =>
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function"
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      setRendering(true);
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      if (typeof document !== "undefined" && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font readiness failures
        }
      }
      if (cancelled) return;

      const isDark = theme === "dark";
      const isPhoto = theme === "photo";
      const bgHex = isPhoto ? "#0E1813" : isDark ? "#152F23" : "#F5F2EA";
      const bgRgb = isDark ? "21, 47, 35" : "245, 242, 234";

      // 1. Base background
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 1080, 1920);

      // 2. Cover artwork (full 1080x1920 for "photo" theme, top 1080x1190 for light/dark)
      const imgW = 1080;
      const imgH = isPhoto ? 1920 : 1190;
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const src = session.posterUrl || "/posters/print-move-01.jpg";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("img load failed"));
          img.src = src;
        });

        if (cancelled) return;

        const targetRatio = imgW / imgH;
        const srcRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, imgW, imgH);
      } catch {
        // Keep solid background when image fails to load
      }

      if (cancelled) return;

      if (isPhoto) {
        // 3-photo. Editorial dark scrim overlay for full-bleed photo readability
        const topScrim = ctx.createLinearGradient(0, 0, 0, 340);
        topScrim.addColorStop(0.0, "rgba(14, 24, 19, 0.56)");
        topScrim.addColorStop(1.0, "rgba(14, 24, 19, 0)");
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, 1080, 340);

        const bottomScrim = ctx.createLinearGradient(0, 860, 0, 1920);
        bottomScrim.addColorStop(0.0, "rgba(14, 24, 19, 0)");
        bottomScrim.addColorStop(0.42, "rgba(14, 24, 19, 0.64)");
        bottomScrim.addColorStop(0.78, "rgba(14, 24, 19, 0.88)");
        bottomScrim.addColorStop(1.0, "rgba(14, 24, 19, 0.94)");
        ctx.fillStyle = bottomScrim;
        ctx.fillRect(0, 860, 1080, 1920 - 860);
      } else {
        // 3. Seamless vertical fade gradient (y = 740 -> y = 1230)
        const fadeGrad = ctx.createLinearGradient(0, 740, 0, 1230);
        fadeGrad.addColorStop(0.0, `rgba(${bgRgb}, 0)`);
        fadeGrad.addColorStop(0.45, `rgba(${bgRgb}, 0.55)`);
        fadeGrad.addColorStop(0.8, `rgba(${bgRgb}, 0.94)`);
        fadeGrad.addColorStop(1.0, `rgba(${bgRgb}, 1)`);
        ctx.fillStyle = fadeGrad;
        ctx.fillRect(0, 740, 1080, 1230 - 740);

        // Solid cotton bottom fill (y = 1228 -> 1920) to eliminate any seam
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 1228, 1080, 1920 - 1228);
      }

      const useLightInk = isDark || isPhoto;

      // 4. Top centered brand wordmark (y = 88)
      ctx.font =
        "800 24px 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif";
      ctx.fillStyle = useLightInk
        ? "rgba(250, 251, 249, 0.84)"
        : "rgba(27, 67, 50, 0.72)";
      drawSpacedCenteredText(ctx, "BACK TO RAW", 540, 88, 7);

      // 5. Bottom centered editorial typography block
      // 5-1. Serif English date & time stamp (y = 1260)
      const dateStamp = formatPosterDateStampKst(
        getEffectiveSessionStart(session)
      );
      if (dateStamp) {
        ctx.font = "600 42px Georgia, 'Times New Roman', serif";
        ctx.fillStyle = useLightInk ? "#EFE9DB" : "#1B4332";
        ctx.textAlign = "center";
        ctx.fillText(dateStamp, 540, 1260);
      }

      // 5-2. Session title (y = 1352, maxWidth 860, lineHeight 82, max 2 lines)
      ctx.font =
        "800 62px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
      ctx.fillStyle = useLightInk ? "#FAFBF9" : "#121F18";
      const afterTitleY = drawCenteredWrappedText(
        ctx,
        session.title,
        540,
        1352,
        860,
        82,
        2
      );

      // 5-3. Thin centered hairline divider (96px x 2px)
      const hairlineY = afterTitleY + 24;
      ctx.fillStyle = useLightInk
        ? "rgba(239, 233, 219, 0.40)"
        : "rgba(27, 67, 50, 0.30)";
      ctx.fillRect(492, hairlineY, 96, 2);

      // 5-4. Location (+ price if paid/deposit) & Host (2 lines)
      const showPrice =
        session.pricingType === "paid" || session.pricingType === "deposit";
      const placeLine = showPrice
        ? `${session.locationName} · ${formatPriceLabel(
            session.pricingType,
            session.priceKrw
          )}`
        : session.locationName;

      ctx.font =
        "600 32px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
      ctx.fillStyle = useLightInk ? "#DCE7E0" : "#53635A";
      drawCenteredSingleLine(ctx, placeLine, 540, hairlineY + 64, 900);

      const hostLine = `Hosted by ${host?.name || "Back to Raw"}`;
      ctx.font =
        "500 30px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
      ctx.fillStyle = useLightInk ? "#BACBC1" : "#6E7E75";
      drawCenteredSingleLine(ctx, hostLine, 540, hairlineY + 64 + 52, 900);

      // 5-5. Bottom domain signature (y = 1838)
      ctx.font = "700 22px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = useLightInk ? "rgba(239, 233, 219, 0.62)" : "#7C8C83";
      drawSpacedCenteredText(ctx, "BACKTORAW.KR", 540, 1838, 6);

      if (!cancelled) {
        try {
          setDataUrl(canvas.toDataURL("image/png"));
        } catch {
          setDataUrl("");
        }
        setRendering(false);
      }
    };

    void render();
    return () => {
      cancelled = true;
    };
  }, [session, host, theme]);

  const handleDownload = () => {
    if (!dataUrl) {
      showToast("포스터 이미지를 생성하는 중입니다.", "error");
      return;
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `backtoraw-story-${session.slug || "session"}-${theme}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast("9:16 초대장 포스터 PNG를 저장했습니다!", "volt");
  };

  const handleNativeShare = async () => {
    if (!dataUrl || !canNativeShare) return;
    setSharing(true);
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `backtoraw-story-${session.slug || "session"}-${theme}.png`,
        { type: "image/png" }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: session.title,
        });
      } else {
        handleDownload();
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User dismissed share sheet
      } else {
        handleDownload();
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="9:16 초대장 포스터 생성기"
      data-testid="story-poster-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-[24px] border border-[#121F18]/[0.10] bg-white shadow-[0_28px_64px_-20px_rgba(18,31,24,0.38)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#121F18]/[0.07] px-5 py-4">
          <div>
            <p className="font-jakarta text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#1B4332]">
              INSTAGRAM STORY · 1080×1920
            </p>
            <h2 className="mt-0.5 font-display text-[16px] font-extrabold text-[#121F18]">
              9:16 초대장 포스터
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-full border border-[#121F18]/[0.10] p-1.5 text-[#53635A] transition-colors hover:border-[#1B4332]/40 hover:text-[#121F18]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Theme Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#121F18]/[0.07] bg-[#FAFBF9] px-5 py-2.5">
          <span className="text-[12px] font-semibold text-[#53635A]">테마 선택</span>
          <div className="inline-flex rounded-full border border-[#121F18]/[0.08] bg-[#EEF2EF] p-0.5 text-[11.5px] font-semibold">
            <button
              type="button"
              data-testid="poster-theme-light"
              onClick={() => setTheme("light")}
              className={`rounded-full px-2.5 py-1 transition-all ${
                theme === "light"
                  ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                  : "text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              아이보리
            </button>
            <button
              type="button"
              data-testid="poster-theme-dark"
              onClick={() => setTheme("dark")}
              className={`rounded-full px-2.5 py-1 transition-all ${
                theme === "dark"
                  ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                  : "text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              딥파인
            </button>
            {hasCustomCoverPhoto && (
              <button
                type="button"
                data-testid="poster-theme-photo"
                onClick={() => setTheme("photo")}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  theme === "photo"
                    ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                    : "text-[#53635A] hover:text-[#121F18]"
                }`}
              >
                세션 사진
              </button>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="flex flex-1 justify-center overflow-y-auto bg-[#EEF4F0]/60 p-4">
          <canvas ref={canvasRef} className="hidden" />
          {rendering ? (
            <div className="flex h-[380px] items-center justify-center text-sm text-[#53635A]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1B4332]" />
              포스터 렌더링 중...
            </div>
          ) : (
            <img
              src={dataUrl}
              alt="9:16 초대장 포스터 미리보기"
              className="h-[420px] w-auto rounded-[14px] border border-[#121F18]/[0.10] object-contain shadow-sm"
            />
          )}
        </div>

        {/* Download & Share CTA */}
        <div className="flex items-center gap-2 border-t border-[#121F18]/[0.07] bg-white p-4">
          <button
            type="button"
            data-testid="poster-download-btn"
            disabled={rendering || !dataUrl}
            onClick={handleDownload}
            className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[13.5px] font-bold transition-colors disabled:opacity-50 ${
              canNativeShare
                ? "border border-[#121F18]/[0.12] bg-white text-[#121F18] hover:border-[#1B4332]/40 hover:text-[#1B4332]"
                : "bg-[#1B4332] text-[#FAFBF9] hover:bg-[#245741]"
            }`}
          >
            <Download className="h-4 w-4" />
            {canNativeShare ? "PNG 저장" : "1080×1920 PNG 저장하기"}
          </button>
          {canNativeShare && (
            <button
              type="button"
              data-testid="poster-native-share-btn"
              disabled={rendering || !dataUrl || sharing}
              onClick={() => void handleNativeShare()}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
            >
              {sharing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
              바로 공유하기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
