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
      const bg = isDark ? "#141618" : "#FCFCFB";
      const surface = isDark ? "#1D2023" : "#FFFFFF";
      const ink = isDark ? "#FFFFFF" : "#141618";
      const sub = isDark ? "#A6ADB5" : "#5E646B";
      const hairline = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,22,24,0.09)";
      const sage = isDark ? "#5CA783" : "#3B7A5E";

      // Porcelain or Graphite Background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      // Subtle Dawn Mist radial glows on Light theme
      if (!isDark) {
        const g1 = ctx.createRadialGradient(220, 220, 20, 220, 220, 560);
        g1.addColorStop(0, "rgba(206, 232, 219, 0.55)");
        g1.addColorStop(1, "rgba(252, 252, 251, 0)");
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, 1080, 1000);

        const g2 = ctx.createRadialGradient(880, 320, 20, 880, 320, 540);
        g2.addColorStop(0, "rgba(249, 226, 204, 0.48)");
        g2.addColorStop(1, "rgba(252, 252, 251, 0)");
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, 1080, 1000);
      }

      const pad = 80;

      // Top Masthead (BACK TO RAW + Sage round dot)
      ctx.fillStyle = ink;
      ctx.font = "800 32px 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif";
      ctx.fillText("BACK TO RAW", pad, 122);

      const brandW = ctx.measureText("BACK TO RAW").width;
      ctx.fillStyle = sage;
      ctx.beginPath();
      ctx.arc(pad + brandW + 20, 111, 7, 0, Math.PI * 2);
      ctx.fill();

      const pillar = getPillarConfig(getPillarForCategory(session.sportCategory));
      const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
        tag: "WELLNESS",
        shortLabel: "웰니스",
      };
      const tagText = `${pillar.number} ${pillar.en} · ${sport.shortLabel}`;
      ctx.font = "700 22px 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif";
      const tagW = ctx.measureText(tagText).width;
      drawRoundedRect(ctx, 1080 - pad - tagW - 44, 86, tagW + 44, 48, 24);
      ctx.fillStyle = surface;
      ctx.fill();
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = sage;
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
        const src = session.posterUrl || "/posters/run-club.jpg";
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
      ctx.font = "700 62px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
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
        ctx.font = "500 30px 'Pretendard Variable', 'SUIT Variable', -apple-system, sans-serif";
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
        ctx.fillStyle = sage;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141618]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-[20px] border border-[#141618]/[0.1] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#141618]/[0.07] px-5 py-3.5">
          <div>
            <p className="font-jakarta text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#3B7A5E]">
              INSTAGRAM STORY · 1080×1920
            </p>
            <h2 className="font-display text-[16px] font-bold text-[#141618]">
              9:16 에디토리얼 포스터
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-full border border-[#141618]/[0.1] p-1.5 text-[#5E646B] hover:border-[#141618] hover:text-[#141618]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Theme Switcher */}
        <div className="flex items-center justify-between border-b border-[#141618]/[0.07] bg-[#FCFCFB] px-5 py-2.5">
          <span className="text-[12px] font-semibold text-[#5E646B]">테마 선택</span>
          <div className="inline-flex rounded-full border border-[#141618]/[0.1] bg-white p-0.5 text-[12px] font-semibold">
            <button
              type="button"
              data-testid="poster-theme-light"
              onClick={() => setTheme("light")}
              className={`rounded-full px-3.5 py-1 transition-colors ${
                theme === "light" ? "bg-[#141618] text-white" : "text-[#5E646B]"
              }`}
            >
              Dawn Mist
            </button>
            <button
              type="button"
              data-testid="poster-theme-dark"
              onClick={() => setTheme("dark")}
              className={`rounded-full px-3.5 py-1 transition-colors ${
                theme === "dark" ? "bg-[#141618] text-white" : "text-[#5E646B]"
              }`}
            >
              Graphite
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="flex flex-1 justify-center overflow-y-auto bg-[#F4F5F4] p-4">
          <canvas ref={canvasRef} className="hidden" />
          {rendering ? (
            <div className="flex h-[380px] items-center justify-center text-sm text-[#5E646B]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              포스터 렌더링 중...
            </div>
          ) : (
            <img
              src={dataUrl}
              alt="9:16 인스타 스토리 포스터 미리보기"
              className="h-[420px] w-auto rounded-[12px] border border-[#141618]/[0.1] object-contain shadow-sm"
            />
          )}
        </div>

        {/* Download CTA */}
        <div className="border-t border-[#141618]/[0.07] bg-white p-4">
          <button
            type="button"
            data-testid="poster-download-btn"
            disabled={rendering || !dataUrl}
            onClick={handleDownload}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#141618] text-[13.5px] font-semibold text-white transition-colors hover:bg-[#3B7A5E] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            1080×1920 PNG 저장하기
          </button>
        </div>
      </div>
    </div>
  );
}
