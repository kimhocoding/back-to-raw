"use client";

import React from "react";
import {
  Calendar,
  Copy,
  ExternalLink,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { HostProfile, RegistrationItem, SessionItem } from "@/lib/types";
import { formatSessionDate, getStatusLabel } from "@/lib/format";
import { useApp } from "@/lib/store";
import { RawPebbleLogoMark } from "@/components/RawPebbleCharacter";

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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="디지털 체크인 패스"
      data-testid="checkin-pass-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-[24px] border border-[#121F18]/[0.12] bg-white shadow-[0_28px_64px_-20px_rgba(18,31,24,0.38)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Deep Pine Digital Boarding Pass Header */}
        <div className="relative bg-[#1B4332] px-5 py-5 text-[#FAFBF9]">
          <button
            type="button"
            onClick={onClose}
            aria-label="체크인 패스 닫기"
            className="absolute right-4 top-4 rounded-full bg-white/12 p-1.5 text-white/85 transition-colors hover:bg-white/22 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 pr-8">
            <RawPebbleLogoMark size={20} className="shrink-0" />
            <span className="font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-white/90">
              BACK TO RAW PASS
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
              {statusInfo.label}
            </span>
          </div>

          <h3 className="mt-3 pr-7 font-display text-[18px] font-extrabold leading-snug tracking-[-0.025em] text-[#FAFBF9] break-keep">
            {session.title}
          </h3>
          {host && (
            <p className="mt-1 font-grotesk text-[12px] text-white/75">
              호스트 {host.name} (/@{host.handle})
            </p>
          )}
        </div>

        {/* Session & Guest Details */}
        <div className="space-y-2.5 px-5 py-4 text-[13px]">
          <div className="flex items-center gap-2 font-semibold tabular-nums text-[#121F18]">
            <Calendar className="h-4 w-4 shrink-0 text-[#1B4332]" />
            <span>{formatSessionDate(session.startsAt)}</span>
          </div>
          <div className="flex items-center gap-2 text-[#53635A]">
            <MapPin className="h-4 w-4 shrink-0 text-[#53635A]" />
            <span className="truncate">{session.locationName}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            <div className="rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-3">
              <p className="text-[11px] font-medium text-[#7C8C83]">참가자</p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-[#121F18]">
                {registration.applicantName}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-3">
              <p className="text-[11px] font-medium text-[#7C8C83]">선택 옵션</p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-[#121F18]">
                {registration.selectedOption || "일반 참여"}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Dashed Tear Line */}
        <div className="border-t border-dashed border-[#121F18]/[0.12]" />

        {/* QR & Oversized Check-in Code */}
        <div className="flex flex-col items-center px-5 py-5">
          <div className="rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9] p-3">
            <div className="grid grid-cols-7 gap-1 rounded-[10px] border border-[#121F18]/[0.06] bg-white p-2.5">
              {cells.map((on, idx) => (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-[3px] ${
                    on ? "bg-[#1B4332]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-4 inline-flex items-center gap-2.5 rounded-full border border-[#121F18]/[0.12] bg-[#EEF4F0] px-5 py-2 font-mono text-[17px] font-bold tracking-[0.14em] tabular-nums text-[#121F18] transition-colors hover:border-[#1B4332]"
          >
            {registration.checkinCode}
            <Copy className="h-3.5 w-3.5 text-[#1B4332]" />
          </button>

          <p className="mt-2.5 inline-flex items-center gap-1 text-[12px] text-[#53635A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
            안전 면책 동의 완료 · 현장 호스트에게 제시하세요
          </p>

          {isConfirmed && session.openchatUrl && (
            <a
              href={session.openchatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] py-3 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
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
