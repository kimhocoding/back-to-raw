"use client";

import React from "react";
import { X, ShieldCheck, ExternalLink, Calendar, MapPin, Copy } from "lucide-react";
import { RegistrationItem, SessionItem, HostProfile } from "@/lib/types";
import { formatSessionDate, getStatusLabel } from "@/lib/format";
import { useApp } from "@/lib/store";

interface CheckinPassModalProps {
  session: SessionItem;
  host?: HostProfile;
  registration: RegistrationItem;
  onClose: () => void;
}

export function CheckinPassModal({
  session,
  host,
  registration,
  onClose,
}: CheckinPassModalProps) {
  const { showToast } = useApp();
  const statusInfo = getStatusLabel(registration.status);
  const isConfirmed =
    registration.status === "confirmed" || registration.status === "attended";

  const seed = registration.checkinCode
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cells = Array.from({ length: 49 }, (_, i) => {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const isCorner =
      (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
    if (isCorner) return true;
    return (seed * (i + 3) + row * 17 + col * 31) % 5 < 2;
  });

  const copyCode = () => {
    navigator.clipboard?.writeText(registration.checkinCode);
    showToast(`체크인 코드 ${registration.checkinCode} 복사 완료`, "dark");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0F10]/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-[8px] border border-[#0E0F10] bg-white shadow-[0_24px_60px_-20px_rgba(14,15,16,0.35)]">
        {/* Swiss Race Bib / Boarding Pass Dark Header */}
        <div className="relative bg-[#0E0F10] px-5 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="체크인 패스 닫기"
            className="absolute right-4 top-4 rounded-[6px] border border-white/15 bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 pr-8">
            <span className="h-[5px] w-[5px] shrink-0 bg-[#E8451E]" aria-hidden="true" />
            <span className="font-grotesk text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/80">
              BACK TO RAW PASS
            </span>
            <span className="rounded-[4px] border border-white/20 bg-white/10 px-2 py-0.5 text-[10.5px] font-semibold text-white">
              {statusInfo.label}
            </span>
          </div>

          <h3 className="mt-3 pr-7 font-display text-[18px] font-extrabold leading-snug tracking-[-0.025em] text-white break-keep">
            {session.title}
          </h3>
          {host && (
            <p className="mt-1 font-grotesk text-[12px] text-white/65">
              호스트 {host.name} (/@{host.handle})
            </p>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2.5 px-5 py-4 text-[13px]">
          <div className="flex items-center gap-2 font-medium tabular-nums text-[#0E0F10]">
            <Calendar className="h-4 w-4 shrink-0 text-[#5A5D62]" />
            <span>{formatSessionDate(session.startsAt)}</span>
          </div>
          <div className="flex items-center gap-2 text-[#5A5D62]">
            <MapPin className="h-4 w-4 shrink-0 text-[#8E9298]" />
            <span className="truncate">{session.locationName}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
              <p className="text-[11px] text-[#8E9298]">참가자</p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-[#0E0F10]">
                {registration.applicantName}
              </p>
            </div>
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
              <p className="text-[11px] text-[#8E9298]">선택 옵션</p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-[#0E0F10]">
                {registration.selectedOption || "일반 참여"}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Dashed Tear Line */}
        <div className="border-t border-dashed border-[#DCDAD3]" />

        {/* QR & Oversized Check-in Code */}
        <div className="flex flex-col items-center px-5 py-5">
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
            <div className="grid grid-cols-7 gap-1 rounded-[4px] border border-[#E6E5E0] bg-white p-2.5">
              {cells.map((on, idx) => (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-[2px] ${
                    on ? "bg-[#0E0F10]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-4 inline-flex items-center gap-2.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-4 py-2 font-mono text-[17px] font-bold tracking-[0.14em] tabular-nums text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            {registration.checkinCode}
            <Copy className="h-3.5 w-3.5 text-[#5A5D62]" />
          </button>

          <p className="mt-2.5 inline-flex items-center gap-1 text-[12px] text-[#5A5D62]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0E0F10]" />
            안전 면책 동의 완료 · 현장 호스트에게 제시하세요
          </p>

          {isConfirmed && session.openchatUrl && (
            <a
              href={session.openchatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-3 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              확정자 전용 오픈채팅 입장
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
