"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Sparkles, X } from "lucide-react";
import {
  HostProfile,
  PILLAR_CONFIG,
  SPORT_META_CONFIG,
  SessionItem,
} from "@/lib/types";
import {
  formatPriceLabel,
  formatSessionDate,
  getEffectiveSessionStart,
} from "@/lib/format";
import { useApp } from "@/lib/store";

type PosterTheme = "light" | "dark";

export interface StoryPosterModalProps {
  mode: "session" | "host";
  session?: SessionItem;
  host?: HostProfile;
  onClose: () => void;
}

const CANVAS_W = 1080;
const CANVAS_H = 1920;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current.trim());
      current = ch === " " ? "" : ch;
      if (lines.length === maxLines - 1) {
        let rest = current + clean.slice(i + 1);
        while (rest.length > 1 && ctx.measureText(`${rest}…`).width > maxWidth) {
          rest = rest.slice(0, -1);
        }
        lines.push(
          ctx.measureText(rest).width > maxWidth ? `${rest.trim()}…` : rest.trim()
        );
        return lines;
      }
    } else {
      current = test;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines.slice(0, maxLines);
}

function loadCoverImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getSessionPriceDisplay(session: SessionItem): string {
  if (
    session.pillar === "class" &&
    session.pricingType === "paid" &&
    session.ticketTiers &&
    session.ticketTiers.length > 0
  ) {
    const minPrice = Math.min(...session.ticketTiers.map((t) => t.priceKrw));
    return `${minPrice.toLocaleString("ko-KR")}원~`;
  }
  return formatPriceLabel(session.pricingType, session.priceKrw);
}

export function StoryPosterModal({
  mode,
  session,
  host,
  onClose,
}: StoryPosterModalProps) {
  const { showToast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<PosterTheme>("light");
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl =
    mode === "session" && session
      ? `https://backtoraw.kr/s/${session.slug}?ref=host`
      : host
        ? `https://backtoraw.kr/@${host.handle}?ref=host`
        : "https://backtoraw.kr";

  const displayShortUrl =
    mode === "session" && session
      ? `backtoraw.kr/s/${session.slug}`
      : host
        ? `backtoraw.kr/@${host.handle}`
        : "backtoraw.kr";

  useEffect(() => {
    let cancelled = false;

    async function renderCanvas() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const isDark = theme === "dark";
      const bg = isDark ? "#0E0F10" : "#FFFFFF";
      const surface = isDark ? "#181A1D" : "#F5F4F0";
      const ink = isDark ? "#FFFFFF" : "#0E0F10";
      const secondary = isDark ? "#B4B8C0" : "#5A5D62";
      const muted = isDark ? "#767B84" : "#8E9298";
      const hairline = isDark ? "#2A2D32" : "#E6E5E0";
      const signal = "#E8451E";

      const fontSans =
        '"SUIT Variable", "Pretendard", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif';
      const fontDisplay =
        '"Bricolage Grotesque", "Space Grotesk", "SUIT Variable", -apple-system, sans-serif';
      const fontMono =
        '"Space Grotesk", ui-monospace, SFMono-Regular, Menlo, monospace';

      // Clear background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      const padX = 72;
      const innerW = CANVAS_W - padX * 2;

      // 1. Top Masthead Bar
      const topY = 96;
      ctx.fillStyle = ink;
      ctx.font = `800 32px ${fontDisplay}`;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      const brandLabel = "BACK TO RAW";
      ctx.fillText(brandLabel, padX, topY);
      const brandWidth = ctx.measureText(brandLabel).width;

      // Signature 10px track signal square
      ctx.fillStyle = signal;
      ctx.fillRect(padX + brandWidth + 14, topY - 12, 12, 12);

      // Right micro kicker
      const rightTag =
        mode === "session" && session
          ? `${PILLAR_CONFIG[session.pillar].label.toUpperCase()} · ${SPORT_META_CONFIG[session.sportCategory].label}`
          : host?.hostType === "coach"
            ? "OFFICIAL COACH"
            : "OFFICIAL CREW";
      ctx.fillStyle = secondary;
      ctx.font = `700 22px ${fontMono}`;
      ctx.textAlign = "right";
      ctx.fillText(rightTag, CANVAS_W - padX, topY - 2);
      ctx.textAlign = "left";

      // Masthead strong rule
      ctx.fillStyle = isDark ? "#FFFFFF" : "#0E0F10";
      ctx.fillRect(padX, topY + 26, innerW, 3);

      // 2. 4:3 Sticker-Free Athletic Cover Photo (936 × 702)
      const imgX = padX;
      const imgY = topY + 62;
      const imgW = innerW;
      const imgH = Math.round((imgW * 3) / 4); // 702px
      const coverUrl =
        mode === "session" && session
          ? session.posterUrl
          : host?.coverUrl || "/posters/run-club.jpg";

      const img = await loadCoverImage(coverUrl);
      if (cancelled) return;

      ctx.save();
      drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 14);
      ctx.clip();

      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = imgW / imgH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgAspect > boxAspect) {
          sw = img.naturalHeight * boxAspect;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / boxAspect;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
      } else {
        // Editorial Swiss Typographic Fallback (zero broken image icon)
        ctx.fillStyle = surface;
        ctx.fillRect(imgX, imgY, imgW, imgH);
        ctx.strokeStyle = hairline;
        ctx.lineWidth = 2;
        for (let gx = imgX + 120; gx < imgX + imgW; gx += 120) {
          ctx.beginPath();
          ctx.moveTo(gx, imgY);
          ctx.lineTo(gx, imgY + imgH);
          ctx.stroke();
        }
        ctx.fillStyle = ink;
        ctx.font = `800 54px ${fontDisplay}`;
        ctx.fillText("RETURN TO RAW ENERGY", imgX + 56, imgY + imgH / 2);
        ctx.fillStyle = signal;
        ctx.fillRect(imgX + 56, imgY + imgH / 2 + 24, 96, 8);
      }
      ctx.restore();

      // Thin 1.5px frame border around photo
      ctx.save();
      drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 14);
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 3. Headline & Subcopy
      let cursorY = imgY + imgH + 74;

      if (mode === "session" && session) {
        ctx.fillStyle = ink;
        ctx.font = `800 60px ${fontSans}`;
        const titleLines = wrapTextLines(ctx, session.title, innerW, 3);
        for (const line of titleLines) {
          ctx.fillText(line, padX, cursorY);
          cursorY += 78;
        }

        if (session.subtitle) {
          cursorY += 4;
          ctx.fillStyle = secondary;
          ctx.font = `500 30px ${fontSans}`;
          const subLines = wrapTextLines(ctx, session.subtitle, innerW, 2);
          for (const line of subLines) {
            ctx.fillText(line, padX, cursorY);
            cursorY += 42;
          }
        }
      } else if (host) {
        ctx.fillStyle = ink;
        ctx.font = `800 68px ${fontSans}`;
        const nameLines = wrapTextLines(ctx, host.name, innerW, 2);
        for (const line of nameLines) {
          ctx.fillText(line, padX, cursorY);
          cursorY += 84;
        }

        const sub = host.tagline || host.bio;
        if (sub) {
          cursorY += 6;
          ctx.fillStyle = secondary;
          ctx.font = `500 31px ${fontSans}`;
          const subLines = wrapTextLines(ctx, sub, innerW, 2);
          for (const line of subLines) {
            ctx.fillText(line, padX, cursorY);
            cursorY += 44;
          }
        }
      }

      // 4. Structured Swiss Spec Box
      const boxY = Math.max(cursorY + 34, 1270);
      const rows: Array<{ label: string; value: string; highlight?: boolean }> =
        mode === "session" && session
          ? [
              {
                label: "WHEN",
                value: `${formatSessionDate(getEffectiveSessionStart(session))}${
                  session.recurrenceLabel ? ` · ${session.recurrenceLabel}` : ""
                }`,
              },
              {
                label: "WHERE",
                value: `${session.locationName} (${session.region})`,
              },
              {
                label: "ENTRY",
                value: getSessionPriceDisplay(session),
                highlight: true,
              },
              {
                label: "HOST",
                value: host?.name || "Back to Raw 호스트",
              },
            ]
          : [
              {
                label: "HUB",
                value: host?.homeRegion || "서울 핵심 러닝·아웃도어 거점",
              },
              {
                label: "SCHEDULE",
                value: host?.regularSchedule || "정기 세션 · 원데이 이벤트 운영",
              },
              {
                label: "PACE / SPEC",
                value:
                  host?.paceRange ||
                  host?.coachCredentials?.[0] ||
                  "초보자 · 러너 누구나 환영",
              },
              {
                label: "STATUS",
                value: host?.isRecruitingMembers
                  ? "신입 정회원 모집 중"
                  : "오픈 세션 참여 가능",
                highlight: Boolean(host?.isRecruitingMembers),
              },
            ];

      const rowH = 92;
      const boxH = rows.length * rowH + 24;

      ctx.save();
      drawRoundedRectPath(ctx, padX, boxY, innerW, boxH, 12);
      ctx.fillStyle = surface;
      ctx.fill();
      ctx.strokeStyle = hairline;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      rows.forEach((row, idx) => {
        const ry = boxY + 12 + idx * rowH;
        if (idx > 0) {
          ctx.fillStyle = hairline;
          ctx.fillRect(padX + 36, ry, innerW - 72, 1.5);
        }
        ctx.fillStyle = muted;
        ctx.font = `700 22px ${fontMono}`;
        ctx.fillText(row.label, padX + 36, ry + 54);

        const valueX = padX + 245;
        const maxValW = innerW - 280;
        if (row.highlight) {
          ctx.fillStyle = signal;
          ctx.fillRect(valueX, ry + 41, 10, 10);
        }
        ctx.fillStyle = ink;
        ctx.font = `700 30px ${fontSans}`;
        const valText =
          wrapTextLines(ctx, row.value, maxValW - (row.highlight ? 24 : 0), 1)[0] ??
          row.value;
        ctx.fillText(valText, valueX + (row.highlight ? 22 : 0), ry + 56);
      });

      // 5. Bottom Link Sticker Footer Bar
      const footerY = CANVAS_H - 132;
      ctx.fillStyle = hairline;
      ctx.fillRect(padX, footerY - 38, innerW, 2);

      ctx.fillStyle = muted;
      ctx.font = `700 22px ${fontMono}`;
      ctx.fillText(
        mode === "session" ? "TAP LINK STICKER TO RSVP" : "TAP LINK STICKER TO JOIN",
        padX,
        footerY + 4
      );

      ctx.fillStyle = ink;
      ctx.font = `800 32px ${fontMono}`;
      ctx.fillText(displayShortUrl, padX, footerY + 52);

      // Right pill badge indicator
      ctx.save();
      drawRoundedRectPath(ctx, CANVAS_W - padX - 180, footerY - 4, 180, 62, 8);
      ctx.fillStyle = isDark ? "#FFFFFF" : "#0E0F10";
      ctx.fill();
      ctx.fillStyle = isDark ? "#0E0F10" : "#FFFFFF";
      ctx.font = `800 24px ${fontSans}`;
      ctx.textAlign = "center";
      ctx.fillText("5초 신청 →", CANVAS_W - padX - 90, footerY + 36);
      ctx.restore();
    }

    void renderCanvas();
    return () => {
      cancelled = true;
    };
  }, [mode, session, host, theme, displayShortUrl]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const filename =
      mode === "session" && session
        ? `backtoraw-story-${session.slug}-${theme}.png`
        : `backtoraw-story-${host?.handle || "crew"}-${theme}.png`;

    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          showToast("PNG 파일 생성에 실패했습니다.", "error");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("1080×1920 인스타 스토리 포스터가 다운로드되었습니다!", "volt");
      }, "image/png");
    } catch {
      showToast("이미지 보안 정책으로 다운로드할 수 없습니다. 기본 커버로 시도해 주세요.", "error");
    }
  };

  const handleCopyStickerLink = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopiedLink(true);
    showToast("스토리 링크 스티커 URL(?ref=host)이 복사되었습니다!", "volt");
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="인스타 스토리 9:16 포스터 생성기"
      data-testid="story-poster-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs overscroll-contain"
      onClick={onClose}
    >
      <div
        className="max-h-[94vh] w-full max-w-[780px] overflow-y-auto rounded-[8px] border border-[#DCDAD3] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E5E0] px-5 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              INSTAGRAM STORY GENERATOR · 1080 × 1920
            </p>
            <h2 className="mt-0.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              인스타 스토리 9:16 공유 포스터
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid gap-6 p-5 md:grid-cols-12 md:items-start">
          {/* Left: Live 9:16 Canvas Preview */}
          <div className="md:col-span-6 flex justify-center">
            <div className="w-full max-w-[290px] overflow-hidden rounded-[8px] border border-[#DCDAD3] bg-[#F5F4F0] shadow-sm">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                className="block h-auto w-full aspect-[9/16]"
              />
            </div>
          </div>

          {/* Right: Theme Switcher + Export Controls */}
          <div className="md:col-span-6 space-y-5">
            <div className="space-y-2">
              <p className="text-[12px] font-bold text-[#0E0F10]">테마 선택</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="poster-theme-light"
                  onClick={() => setTheme("light")}
                  className={`rounded-[6px] border px-3.5 py-2.5 text-left transition-colors ${
                    theme === "light"
                      ? "border-[#0E0F10] bg-[#F5F4F0]"
                      : "border-[#DCDAD3] bg-white hover:border-[#0E0F10]"
                  }`}
                >
                  <p className="text-[12.5px] font-bold text-[#0E0F10]">
                    Light Editorial
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5A5D62]">
                    화이트 · 라임스톤 매거진
                  </p>
                </button>
                <button
                  type="button"
                  data-testid="poster-theme-dark"
                  onClick={() => setTheme("dark")}
                  className={`rounded-[6px] border px-3.5 py-2.5 text-left transition-colors ${
                    theme === "dark"
                      ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                      : "border-[#DCDAD3] bg-white text-[#0E0F10] hover:border-[#0E0F10]"
                  }`}
                >
                  <p className="text-[12.5px] font-bold">Dark Track</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      theme === "dark" ? "text-white/70" : "text-[#5A5D62]"
                    }`}
                  >
                    아스팔트 블랙 · 시그널
                  </p>
                </button>
              </div>
            </div>

            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 space-y-2 text-[12px] leading-relaxed text-[#5A5D62]">
              <p className="inline-flex items-center gap-1.5 font-bold text-[#0E0F10]">
                <Sparkles className="h-3.5 w-3.5 text-[#E8451E]" /> 스토리 업로드 팁
              </p>
              <ol className="list-decimal space-y-1 pl-4 break-keep">
                <li>아래 버튼으로 고해상도 PNG(1080×1920)를 저장하세요.</li>
                <li>인스타그램 스토리에 이미지를 올린 뒤 링크 스티커를 추가하세요.</li>
                <li>
                  <strong className="font-semibold text-[#0E0F10]">
                    ?ref=host 공유 링크
                  </strong>
                  를 붙이면 유료 세션 게스트 우대 수수료(7%)가 자동 적용됩니다.
                </li>
              </ol>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                data-testid="poster-download-png"
                onClick={handleDownloadPng}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3.5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E] active:scale-[0.99]"
              >
                <Download className="h-4 w-4" />
                PNG 다운로드 (1080×1920)
              </button>

              <button
                type="button"
                data-testid="poster-copy-link"
                onClick={handleCopyStickerLink}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] border border-[#DCDAD3] bg-white py-3 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-[#E8451E]" /> 링크 스티커 URL 복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#5A5D62]" /> 스토리 링크 스티커 복사 (?ref=host)
                  </>
                )}
              </button>

              <p className="truncate text-center font-mono text-[11px] text-[#8E9298]">
                {shareUrl}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
