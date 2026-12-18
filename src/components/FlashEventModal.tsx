"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Zap, Lock, Globe, Loader2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionItem, SessionVisibility } from "@/lib/types";

interface FlashEventModalProps {
  parentSession: SessionItem;
  onClose: () => void;
}

export function FlashEventModal({ parentSession, onClose }: FlashEventModalProps) {
  const router = useRouter();
  const { createFlashEvent } = useApp();

  const defaultStart = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(8, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}`;
  };

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [locationName, setLocationName] = useState(parentSession.locationName);
  const [startsAtLocal, setStartsAtLocal] = useState(defaultStart);
  const [durationMin, setDurationMin] = useState(80);
  const [capacity, setCapacity] = useState(12);
  const [visibility, setVisibility] = useState<SessionVisibility>("members_only");
  const [openchatUrl, setOpenchatUrl] = useState(parentSession.openchatUrl || "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationName.trim()) return;
    setSubmitting(true);
    try {
      const res = await createFlashEvent({
        parentSessionId: parentSession.id,
        title: title.trim(),
        subtitle: subtitle.trim(),
        locationName: locationName.trim(),
        startsAt: new Date(startsAtLocal).toISOString(),
        durationMin,
        capacity,
        visibility,
        openchatUrl: openchatUrl.trim(),
      });
      if (res.ok) {
        onClose();
        if (res.slug) {
          router.push(`/s/${res.slug}`);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0F10]/55 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[8px] border border-[#0E0F10] bg-white shadow-[0_24px_60px_-20px_rgba(14,15,16,0.35)]">
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#F5F4F0] px-6 py-4">
          <div className="min-w-0 pr-3">
            <p className="inline-flex items-center gap-1.5 truncate text-[11px] font-bold text-[#5A5D62]">
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#E8451E]" />
              <span className="truncate">{parentSession.title} · 추가 이벤트</span>
            </p>
            <h3 className="mt-0.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
              번개 모임 열기
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-[6px] border border-[#DCDAD3] bg-white p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Visibility selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setVisibility("members_only")}
              className={`flex flex-col items-start rounded-[6px] border p-3.5 text-left transition-colors ${
                visibility === "members_only"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                <Lock className="h-3.5 w-3.5" /> 멤버 전용 번개
              </span>
              <span
                className={`mt-1 text-[11px] ${
                  visibility === "members_only" ? "text-white/75" : "text-[#5A5D62]"
                }`}
              >
                이 코스 확정 멤버만 1초 원탭 참석
              </span>
            </button>
            <button
              type="button"
              onClick={() => setVisibility("public")}
              className={`flex flex-col items-start rounded-[6px] border p-3.5 text-left transition-colors ${
                visibility === "public"
                  ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                  : "border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10] hover:border-[#0E0F10] hover:bg-white"
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                <Globe className="h-3.5 w-3.5" /> 외부 오픈 번개
              </span>
              <span
                className={`mt-1 text-[11px] ${
                  visibility === "public" ? "text-white/75" : "text-[#5A5D62]"
                }`}
              >
                메인 이벤트 피드 노출 · 게스트 체험 환영
              </span>
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
              번개 제목
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: [번개] 일요일 아침 남산 업힐 7K & 커피런"
              className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
              한 줄 설명 (선택)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="예: 토요일 고강도 훈련 후 젖산 터는 6:00 회복 조깅"
              className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2.5 text-[13px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                일시
              </label>
              <input
                type="datetime-local"
                required
                value={startsAtLocal}
                onChange={(e) => setStartsAtLocal(e.target.value)}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                정원 (명)
              </label>
              <input
                type="number"
                min={2}
                max={200}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                집결 장소
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
                소요 시간 (분)
              </label>
              <input
                type="number"
                min={30}
                max={360}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#0E0F10]">
              오픈채팅 링크 (선택 · 확정자만 공개)
            </label>
            <input
              type="url"
              value={openchatUrl}
              onChange={(e) => setOpenchatUrl(e.target.value)}
              placeholder="https://open.kakao.com/o/..."
              className="w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3.5 py-2 text-[13px] text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {submitting ? "번개 개설 중..." : "번개 모임 바로 열기"}
          </button>
        </form>
      </div>
    </div>
  );
}
