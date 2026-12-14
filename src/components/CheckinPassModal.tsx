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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-[#0A0A0A] p-2.5 shadow-2xl">
        <div className="overflow-hidden border border-[#0A0A0A] bg-white">
          {/* Top Header */}
          <div className="relative border-b border-[#0A0A0A] bg-[#0A0A0A] p-5 text-white">
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 border border-white/25 p-1 text-white hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 bg-[#FF4500] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
              RAW PASS // {statusInfo.label}
            </span>
            <h3 className="mt-3 pr-7 text-lg font-black leading-snug tracking-tight">
              {session.title}
            </h3>
            {host && (
              <p className="mt-1 font-mono text-[11px] text-white/65">
                {host.name} // /@{host.handle}
              </p>
            )}
          </div>

          {/* Session Details */}
          <div className="space-y-2.5 px-5 py-4 text-[12px]">
            <div className="flex items-center gap-2 text-[#0A0A0A]">
              <Calendar className="h-4 w-4 shrink-0 text-[#FF4500]" />
              <span className="font-mono font-bold">
                {formatSessionDate(session.startsAt)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#0A0A0A]">
              <MapPin className="h-4 w-4 shrink-0 text-[#52544F]" />
              <span className="font-semibold">{session.locationName}</span>
            </div>
            <div className="grid grid-cols-2 border border-[#0A0A0A] mt-2">
              <div className="border-r border-[#0A0A0A] bg-[#F6F6F2] p-2.5">
                <p className="font-mono text-[9px] font-bold text-[#52544F]">PARTICIPANT</p>
                <p className="mt-0.5 text-[13px] font-black text-[#0A0A0A]">
                  {registration.applicantName}
                </p>
              </div>
              <div className="bg-[#F6F6F2] p-2.5">
                <p className="font-mono text-[9px] font-bold text-[#52544F]">OPTION</p>
                <p className="mt-0.5 truncate text-[12px] font-black text-[#0A0A0A]">
                  {registration.selectedOption || "일반 참여"}
                </p>
              </div>
            </div>
          </div>

          {/* Perforated Cut */}
          <div className="btr-ticket-cut my-1 border-t-2 border-dashed border-[#0A0A0A]/25" />

          {/* QR & Code */}
          <div className="flex flex-col items-center px-5 py-4">
            <div className="border border-[#0A0A0A] bg-[#F6F6F2] p-3">
              <div className="grid grid-cols-7 gap-1 bg-white p-2 border border-[#0A0A0A]/15">
                {cells.map((on, idx) => (
                  <div
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      on ? "bg-[#0A0A0A]" : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={copyCode}
              className="mt-3.5 inline-flex items-center gap-2 bg-[#0A0A0A] px-4 py-1.5 font-mono text-sm font-black tracking-widest text-white hover:bg-[#FF4500]"
            >
              {registration.checkinCode}
              <Copy className="h-3.5 w-3.5" />
            </button>

            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#52544F]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
              안전 면책 동의 완료 · 현장 호스트에게 제시하세요
            </p>

            {isConfirmed && session.openchatUrl && (
              <a
                href={session.openchatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-1.5 bg-[#FF4500] py-2.5 font-mono text-[12px] font-bold text-white transition hover:bg-[#E03D00]"
              >
                확정자 전용 오픈채팅 입장
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
