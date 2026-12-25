"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import {
  getPillarConfig,
  getPillarForCategory,
  HostProfile,
  SessionItem,
  SPORT_META_CONFIG,
} from "@/lib/types";
import {
  formatDurationKo,
  formatPriceLabel,
  formatSessionDateLong,
  getEffectiveSessionStart,
} from "@/lib/format";
import { useApp } from "@/lib/store";

interface StoryPosterModalProps {
  session: SessionItem;
  host?: HostProfile;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const chars = Array.from(text);
  let line = "";
  let lineCount = 0;
  let cursorY = y;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line.slice(0, -1)}…`, x, cursorY);
        return cursorY + lineHeight;
      }
      ctx.fillText(line, x, cursorY);
      line = ch === " " ? "" : ch;
      cursorY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

export function StoryPosterModal({
  session,
  host,
  onClose,
}: StoryPosterModalProps) {
  const { showToast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [rendering, setRendering] = useState(true);
  const [dataUrl, setDataUrl] = useState<string>("");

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

      const isDark = theme === "dark";
      const bg = isDark ? "#12241B" : "#FAFBF9";
      const surface = isDark ? "#1B3528" : "#FFFFFF";
      const ink = isDark ? "#FAFBF9" : "#121F18";
      const sub = isDark ? "#B6C7BD" : "#53635A";
      const hairline = isDark
        ? "rgba(250, 251, 249, 0.14)"
        : "rgba(18, 31, 24, 0.09)";
      const accent = isDark ? "#9FD3B8" : "#1B4332";

      // Porcelain Pine or Deep Pine Night Background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      // Subtle Deep Pine Mist radial glow
      if (!isDark) {
        const g1 = ctx.createRadialGradient(220, 220, 20, 220, 220, 580);
        g1.addColorStop(0, "rgba(27, 67, 50, 0.10)");
        g1.addColorStop(1, "rgba(250, 251, 249, 0)");
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, 1080, 1000);

        const g2 = ctx.createRadialGradient(880, 320, 20, 880, 320, 540);
        g2.addColorStop(0, "rgba(159, 211, 184, 0.18)");
        g2.addColorStop(1, "rgba(250, 251, 249, 0)");
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, 1080, 1000);
      } else {
        const gDark = ctx.createRadialGradient(860, 260, 20, 860, 260, 620);
        gDark.addColorStop(0, "rgba(159, 211, 184, 0.14)");
        gDark.addColorStop(1, "rgba(18, 36, 27, 0)");
        ctx.fillStyle = gDark;
        ctx.fillRect(0, 0, 1080, 1100);
      }

      const pad = 80;

      // Top Masthead (BACK TO RAW + Deep Pine dot)
      ctx.fillStyle = ink;
      ctx.font =
        "800 32px 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif";
      ctx.fillText("BACK TO RAW", pad, 122);

      const brandW = ctx.measureText("BACK TO RAW").width;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(pad + brandW + 20, 111, 7, 0, Math.PI * 2);
      ctx.fill();

      const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
      const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
        tag: "WELLNESS",
        shortLabel: "웰니스",
      };
      const tagText = `${pillar.number} ${pillar.en} · ${sport.shortLabel}`;
      ctx.font =
        "700 22px 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif";
      const tagW = ctx.measureText(tagText).width;
      drawRoundedRect(ctx, 1080 - pad - tagW - 44, 86, tagW + 44, 48, 24);
      ctx.fillStyle = surface;
      ctx.fill();
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillText(tagText, 1080 - pad - tagW - 22, 118);

      // 4:3 Rounded Cover Photography Block (920 x 690)
      const imgX = pad;
      const imgY = 184;
      const imgW = 920;
      const imgH = 690;

      ctx.save();
      drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 28);
      ctx.clip();
      ctx.fillStyle = surface;
      ctx.fillRect(imgX, imgY, imgW, imgH);

      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const src = session.posterUrl || "/posters/print-move-01.jpg";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("img load failed"));
          img.src = src;
        });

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
        ctx.drawImage(img, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
      } catch {
        ctx.fillStyle = sub;
        ctx.font = "700 28px sans-serif";
        ctx.fillText("WELLNESS SESSION", imgX + 40, imgY + imgH / 2);
      }
      ctx.restore();

      drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 28);
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Title
      ctx.fillStyle = ink;
      ctx.font =
        "800 62px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
      const afterTitleY = drawWrappedText(
        ctx,
        session.title,
        pad,
        966,
        920,
        82,
        3
      );

      // Optional Subtitle
      let cursorY = afterTitleY + 12;
      if (session.subtitle) {
        ctx.fillStyle = sub;
        ctx.font =
          "500 30px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
        cursorY = drawWrappedText(ctx, session.subtitle, pad, cursorY, 920, 46, 2);
      }

      // Soft Info Card Container
      const cardY = Math.max(cursorY + 34, 1245);
      const cardH = 385;
      drawRoundedRect(ctx, pad, cardY, 920, cardH, 28);
      ctx.fillStyle = surface;
      ctx.fill();
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Metadata Table (Date / Place / Host / Price)
      const rows: Array<[string, string]> = [
        [
          "DATE",
          `${formatSessionDateLong(getEffectiveSessionStart(session))} (${formatDurationKo(
            session.durationMin
          )})`,
        ],
        [
          "PLACE",
          `${session.locationName}${session.region ? ` · ${session.region}` : ""}`,
        ],
        [
          "HOST",
          host ? `${host.name} (/@${host.handle})` : "Back to Raw 호스트",
        ],
        [
          "ENTRY",
          `${formatPriceLabel(session.pricingType, session.priceKrw)} · 정원 ${
            session.capacity
          }명`,
        ],
      ];

      let rowY = cardY + 76;
      for (const [label, val] of rows) {
        ctx.fillStyle = accent;
        ctx.font = "700 20px 'Plus Jakarta Sans', monospace";
        ctx.fillText(label, pad + 40, rowY);

        ctx.fillStyle = ink;
        ctx.font = "600 30px 'Pretendard Variable', 'SUIT Variable', sans-serif";
        drawWrappedText(ctx, val, pad + 185, rowY, 695, 42, 1);
        rowY += 80;
      }

      // Bottom Footer Strip
      const footerY = 1785;
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, footerY - 48);
      ctx.lineTo(1080 - pad, footerY - 48);
      ctx.stroke();

      ctx.fillStyle = sub;
      ctx.font = "500 25px 'Pretendard Variable', sans-serif";
      ctx.fillText("초대 링크에서 카카오 1초 참여", pad, footerY + 12);

      ctx.fillStyle = ink;
      ctx.font = "700 28px 'Plus Jakarta Sans', monospace";
      const domainStr = "backtoraw.kr";
      const domW = ctx.measureText(domainStr).width;
      ctx.fillText(domainStr, 1080 - pad - domW, footerY + 12);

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
    showToast("9:16 인스타 스토리 포스터 PNG를 저장했습니다!", "volt");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="인스타 스토리 9:16 포스터 생성기"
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
              9:16 에디토리얼 포스터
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
        <div className="flex items-center justify-between border-b border-[#121F18]/[0.07] bg-[#FAFBF9] px-5 py-2.5">
          <span className="text-[12px] font-semibold text-[#53635A]">테마 선택</span>
          <div className="inline-flex rounded-full border border-[#121F18]/[0.08] bg-[#EEF2EF] p-0.5 text-[11.5px] font-semibold">
            <button
              type="button"
              data-testid="poster-theme-light"
              onClick={() => setTheme("light")}
              className={`rounded-full px-3 py-1 transition-all ${
                theme === "light"
                  ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                  : "text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              Porcelain Pine
            </button>
            <button
              type="button"
              data-testid="poster-theme-dark"
              onClick={() => setTheme("dark")}
              className={`rounded-full px-3 py-1 transition-all ${
                theme === "dark"
                  ? "bg-[#1B4332] font-bold text-[#FAFBF9]"
                  : "text-[#53635A] hover:text-[#121F18]"
              }`}
            >
              Deep Pine Night
            </button>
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
              alt="9:16 인스타 스토리 포스터 미리보기"
              className="h-[420px] w-auto rounded-[14px] border border-[#121F18]/[0.10] object-contain shadow-sm"
            />
          )}
        </div>

        {/* Download CTA */}
        <div className="border-t border-[#121F18]/[0.07] bg-white p-4">
          <button
            type="button"
            data-testid="poster-download-btn"
            disabled={rendering || !dataUrl}
            onClick={handleDownload}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            1080×1920 PNG 저장하기
          </button>
        </div>
      </div>
    </div>
  );
}
