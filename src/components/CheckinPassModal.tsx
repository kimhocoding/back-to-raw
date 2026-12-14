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
    showToast(`체크인 코드 ${registration.checkinCode} 복사 완료`, "volt");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-sm overflow-hidden rounded-[28px] border border-white/[0.14] bg-[#111211] shadow-[0_30px_90px_rgba(0,0,0,0.9)]">
        {/* Top Dark Pass Header */}
        <div className="btr-dark-grid relative border-b border-white/[0.08] p-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/50 p-1.5 text-white hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-[#080808]">
            DIGITAL PASS · {statusInfo.label}
          </span>
          <h3 className="mt-3 pr-7 text-lg font-bold leading-snug tracking-tight">
            {session.title}
          </h3>
          {host && (
            <p className="mt-1 font-mono text-[11px] text-[#A0A49E]">
              {host.name} // /@{host.handle}
            </p>
          )}
        </div>

        {/* Session Details */}
        <div className="space-y-2.5 px-5 py-4 text-[12px]">
          <div className="flex items-center gap-2 text-white">
            <Calendar className="h-4 w-4 shrink-0 text-[#CCFF00]" />
            <span className="font-mono font-semibold">
              {formatSessionDate(session.startsAt)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-white/85">
            <MapPin className="h-4 w-4 shrink-0 text-[#6C706A]" />
            <span>{session.locationName}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            <div className="rounded-xl border border-white/[0.08] bg-[#080808] p-2.5">
              <p className="font-mono text-[9px] text-[#6C706A]">PARTICIPANT</p>
              <p className="mt-0.5 text-[13px] font-bold text-white">
                {registration.applicantName}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#080808] p-2.5">
              <p className="font-mono text-[9px] text-[#6C706A]">OPTION</p>
              <p className="mt-0.5 truncate text-[12px] font-bold text-white">
                {registration.selectedOption || "일반 참여"}
              </p>
            </div>
          </div>
        </div>

        {/* Perforated Ticket Cut */}
        <div className="btr-ticket-cut my-1 border-t border-dashed border-white/15" />

        {/* QR & Code Section */}
        <div className="flex flex-col items-center px-5 py-4">
          <div className="rounded-2xl border border-white/15 bg-white p-3">
            <div className="grid grid-cols-7 gap-1">
              {cells.map((on, idx) => (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-[2px] ${
                    on ? "bg-[#080808]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080808] px-4 py-1.5 font-mono text-sm font-bold tracking-widest text-[#CCFF00] hover:border-[#CCFF00]/50"
          >
            {registration.checkinCode}
            <Copy className="h-3.5 w-3.5" />
          </button>

          <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#A0A49E]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#CCFF00]" />
            안전 면책 동의 완료 · 현장 호스트에게 제시하세요
          </p>

          {isConfirmed && session.openchatUrl && (
            <a
              href={session.openchatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] py-2.5 text-[13px] font-extrabold text-[#080808] transition hover:bg-[#B8EB00]"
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
