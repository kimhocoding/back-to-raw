"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import { HostProfile, SessionItem, SPORT_META_CONFIG } from "@/lib/types";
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
      const bg = isDark ? "#0E0F10" : "#FFFFFF";
      const stone = isDark ? "#181A1C" : "#F5F4F0";
      const ink = isDark ? "#FFFFFF" : "#0E0F10";
      const sub = isDark ? "#A6ABB2" : "#5A5D62";
      const hairline = isDark ? "#2A2D31" : "#E6E5E0";
      const signal = "#E8451E";

      // Background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      // Top 14px Architectural Accent Bar
      ctx.fillStyle = isDark ? "#FFFFFF" : "#0E0F10";
      ctx.fillRect(0, 0, 1080, 14);

      const pad = 80;

      // Top Masthead
      ctx.fillStyle = ink;
      ctx.font = "800 32px 'Space Grotesk', 'SUIT Variable', sans-serif";
      ctx.fillText("BACK TO RAW", pad, 118);

      const brandW = ctx.measureText("BACK TO RAW").width;
      ctx.fillStyle = signal;
      ctx.fillRect(pad + brandW + 14, 96, 14, 14);

      const sport = SPORT_META_CONFIG[session.sportCategory] ?? {
        tag: "WELLNESS",
        shortLabel: "웰니스",
      };
      const tagText = `${sport.tag} · ${session.region || "NATIONWIDE"}`;
      ctx.font = "700 24px monospace";
      const tagW = ctx.measureText(tagText).width;
      ctx.fillStyle = stone;
      ctx.fillRect(1080 - pad - tagW - 36, 82, tagW + 36, 48);
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.strokeRect(1080 - pad - tagW - 36, 82, tagW + 36, 48);
      ctx.fillStyle = ink;
      ctx.fillText(tagText, 1080 - pad - tagW - 18, 114);

      // 4:3 Cover Photography Block (920 x 690)
      const imgX = pad;
      const imgY = 176;
      const imgW = 920;
      const imgH = 690;

      ctx.fillStyle = stone;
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

        // Object-cover crop into 4:3 frame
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
        // Clean Swiss typographic fallback if external CORS blocks image
        ctx.fillStyle = sub;
        ctx.font = "700 28px monospace";
        ctx.fillText("WELLNESS SESSION", imgX + 40, imgY + imgH / 2);
      }

      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.strokeRect(imgX, imgY, imgW, imgH);

      // Title
      ctx.fillStyle = ink;
      ctx.font = "800 64px 'SUIT Variable', -apple-system, sans-serif";
      const afterTitleY = drawWrappedText(
        ctx,
        session.title,
        pad,
        960,
        920,
        84,
        3
      );

      // Optional Subtitle
      let cursorY = afterTitleY + 12;
      if (session.subtitle) {
        ctx.fillStyle = sub;
        ctx.font = "500 32px 'SUIT Variable', -apple-system, sans-serif";
        cursorY = drawWrappedText(ctx, session.subtitle, pad, cursorY, 920, 48, 2);
      }

      // 1px Hairline Divider
      cursorY = Math.max(cursorY + 34, 1260);
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad, cursorY);
      ctx.lineTo(1080 - pad, cursorY);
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

      let rowY = cursorY + 64;
      for (const [label, val] of rows) {
        ctx.fillStyle = signal;
        ctx.font = "700 22px monospace";
        ctx.fillText(label, pad, rowY);

        ctx.fillStyle = ink;
        ctx.font = "700 32px 'SUIT Variable', -apple-system, sans-serif";
        drawWrappedText(ctx, val, pad + 150, rowY, 770, 44, 1);
        rowY += 78;
      }

      // Bottom Footer Strip
      const footerY = 1765;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pad, footerY - 46);
      ctx.lineTo(1080 - pad, footerY - 46);
      ctx.stroke();

      ctx.fillStyle = sub;
      ctx.font = "600 26px 'SUIT Variable', sans-serif";
      ctx.fillText("프로필 링크 또는 초대 링크에서 카카오 1초 참여", pad, footerY + 14);

      ctx.fillStyle = ink;
      ctx.font = "800 30px monospace";
      const domainStr = "backtoraw.kr";
      const domW = ctx.measureText(domainStr).width;
      ctx.fillText(domainStr, 1080 - pad - domW, footerY + 14);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0F10]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-[8px] border border-[#0E0F10] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E5E0] px-5 py-3.5">
          <div>
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#E8451E]">
              INSTAGRAM STORY · 1080×1920
            </p>
            <h2 className="font-display text-[16px] font-extrabold text-[#0E0F10]">
              9:16 에디토리얼 포스터
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-[6px] border border-[#E6E5E0] p-1.5 text-[#5A5D62] hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Theme Switcher */}
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#F5F4F0] px-5 py-2.5">
          <span className="text-[12px] font-semibold text-[#5A5D62]">테마 선택</span>
          <div className="inline-flex rounded-[6px] border border-[#DCDAD3] bg-white p-0.5 text-[12px] font-bold">
            <button
              type="button"
              data-testid="poster-theme-light"
              onClick={() => setTheme("light")}
              className={`rounded-[4px] px-3 py-1 transition-colors ${
                theme === "light" ? "bg-[#0E0F10] text-white" : "text-[#5A5D62]"
              }`}
            >
              Light
            </button>
            <button
              type="button"
              data-testid="poster-theme-dark"
              onClick={() => setTheme("dark")}
              className={`rounded-[4px] px-3 py-1 transition-colors ${
                theme === "dark" ? "bg-[#0E0F10] text-white" : "text-[#5A5D62]"
              }`}
            >
              Dark
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="flex-1 overflow-y-auto bg-[#F5F4F0] p-4 flex justify-center">
          <canvas ref={canvasRef} className="hidden" />
          {rendering ? (
            <div className="flex h-[380px] items-center justify-center text-sm text-[#5A5D62]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              포스터 렌더링 중...
            </div>
          ) : (
            <img
              src={dataUrl}
              alt="9:16 인스타 스토리 포스터 미리보기"
              className="h-[420px] w-auto rounded-[6px] border border-[#DCDAD3] object-contain"
            />
          )}
        </div>

        {/* Download CTA */}
        <div className="border-t border-[#E6E5E0] bg-white p-4">
          <button
            type="button"
            data-testid="poster-download-btn"
            disabled={rendering || !dataUrl}
            onClick={handleDownload}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            1080×1920 PNG 저장하기
          </button>
        </div>
      </div>
    </div>
  );
}
