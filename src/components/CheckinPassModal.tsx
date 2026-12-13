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

  // Deterministic mini visual QR pattern from checkinCode
  const seed = registration.checkinCode
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cells = Array.from({ length: 49 }, (_, i) => {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const isCorner =
      (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
    if (isCorner) return true;
    return ((seed * (i + 3) + row * 17 + col * 31) % 5) < 2;
  });

  const copyCode = () => {
    navigator.clipboard?.writeText(registration.checkinCode);
    showToast(`체크인 코드 ${registration.checkinCode} 복사 완료`, "volt");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-sm overflow-hidden rounded-[28px] bg-[#0C0D0C] p-3 shadow-2xl">
        <div className="overflow-hidden rounded-[22px] bg-white">
          {/* Top Header */}
          <div className="btr-kinetic-grid relative p-5 text-white">
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0C0D0C]">
              BACK TO RAW PASS · {statusInfo.label}
            </span>
            <h3 className="mt-2.5 pr-6 text-lg font-bold leading-snug tracking-tight">
              {session.title}
            </h3>
            {host && (
              <p className="mt-1 font-mono text-[11px] text-white/70">
                HOSTED BY {host.name} (@{host.handle})
              </p>
            )}
          </div>

          {/* Session Details */}
          <div className="space-y-2.5 px-5 py-4 text-[12px]">
            <div className="flex items-center gap-2 text-[#0C0D0C]">
              <Calendar className="h-4 w-4 shrink-0 text-[#5C5F5A]" />
              <span className="font-mono font-semibold">
                {formatSessionDate(session.startsAt)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#0C0D0C]">
              <MapPin className="h-4 w-4 shrink-0 text-[#5C5F5A]" />
              <span className="font-medium">{session.locationName}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-xl bg-[#F4F4F0] p-2.5">
                <p className="font-mono text-[10px] text-[#5C5F5A]">PARTICIPANT</p>
                <p className="mt-0.5 text-[13px] font-bold text-[#0C0D0C]">
                  {registration.applicantName}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4F4F0] p-2.5">
                <p className="font-mono text-[10px] text-[#5C5F5A]">OPTION</p>
                <p className="mt-0.5 truncate text-[12px] font-bold text-[#0C0D0C]">
                  {registration.selectedOption || "일반 참여"}
                </p>
              </div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="btr-ticket-cut my-1 border-t-2 border-dashed border-black/15" />

          {/* QR & Code Section */}
          <div className="flex flex-col items-center px-5 py-4">
            <div className="rounded-2xl border border-black/10 bg-[#F4F4F0] p-3">
              <div className="grid grid-cols-7 gap-1 bg-white p-2 rounded-lg">
                {cells.map((on, idx) => (
                  <div
                    key={idx}
                    className={`h-3.5 w-3.5 rounded-[2px] ${
                      on ? "bg-[#0C0D0C]" : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={copyCode}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0C0D0C] px-4 py-1.5 font-mono text-sm font-bold tracking-widest text-[#CCFF00]"
            >
              {registration.checkinCode}
              <Copy className="h-3.5 w-3.5" />
            </button>

            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5F5A]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
              안전 면책 동의 완료 · 현장 호스트에게 제시하세요
            </p>

            {isConfirmed && session.openchatUrl && (
              <a
                href={session.openchatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#CCFF00] py-2.5 text-[13px] font-bold text-[#0C0D0C] transition hover:bg-[#B8EB00]"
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
