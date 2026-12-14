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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-2xl">
        {/* Soft Luma Gradient Ticket Header */}
        <div
          className="relative border-b border-black/[0.06] p-5"
          style={{
            background:
              "radial-gradient(circle at 20% 0%, rgba(255,206,178,0.45) 0%, transparent 55%), radial-gradient(circle at 85% 0%, rgba(180,232,224,0.45) 0%, transparent 55%), #FAFAFA",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/80 p-1.5 text-[#696D73] hover:bg-white hover:text-[#131517]"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center rounded-full bg-[#131517] px-2.5 py-0.5 text-[11px] font-medium text-white">
            체크인 패스 · {statusInfo.label}
          </span>
          <h3 className="mt-2.5 pr-7 text-[18px] font-semibold leading-snug tracking-tight text-[#131517]">
            {session.title}
          </h3>
          {host && (
            <p className="mt-1 text-[12px] text-[#696D73]">
              호스트 {host.name} (/@{host.handle})
            </p>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2.5 px-5 py-4 text-[13px]">
          <div className="flex items-center gap-2 text-[#131517]">
            <Calendar className="h-4 w-4 shrink-0 text-[#696D73]" />
            <span className="font-medium">{formatSessionDate(session.startsAt)}</span>
          </div>
          <div className="flex items-center gap-2 text-[#474B52]">
            <MapPin className="h-4 w-4 shrink-0 text-[#959AA1]" />
            <span>{session.locationName}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            <div className="rounded-xl bg-[#F7F8F9] p-3">
              <p className="text-[11px] text-[#959AA1]">참가자</p>
              <p className="mt-0.5 text-[13px] font-semibold text-[#131517]">
                {registration.applicantName}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8F9] p-3">
              <p className="text-[11px] text-[#959AA1]">선택 옵션</p>
              <p className="mt-0.5 truncate text-[13px] font-semibold text-[#131517]">
                {registration.selectedOption || "일반 참여"}
              </p>
            </div>
          </div>
        </div>

        {/* Perforated Cut */}
        <div className="luma-ticket-cut my-1 border-t border-dashed border-black/15" />

        {/* QR & Code */}
        <div className="flex flex-col items-center px-5 py-4">
          <div className="rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-3">
            <div className="grid grid-cols-7 gap-1 rounded-xl bg-white p-2.5 shadow-sm">
              {cells.map((on, idx) => (
                <div
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-[3px] ${
                    on ? "bg-[#131517]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-black/[0.06] px-4 py-1.5 font-mono text-[13px] font-semibold tracking-wider text-[#131517] hover:bg-black/[0.11]"
          >
            {registration.checkinCode}
            <Copy className="h-3.5 w-3.5 text-[#696D73]" />
          </button>

          <p className="mt-2 inline-flex items-center gap-1 text-[12px] text-[#696D73]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            안전 면책 동의 완료 · 현장 호스트에게 제시하세요
          </p>

          {isConfirmed && session.openchatUrl && (
            <a
              href={session.openchatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#131517] py-2.5 text-[13px] font-medium text-white transition hover:bg-[#2C2F33]"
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
