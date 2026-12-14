"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  UserCheck,
  UserX,
  ClipboardList,
  Megaphone,
  Copy,
  ExternalLink,
  ArrowUpCircle,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatSessionDate, getStatusLabel } from "@/lib/format";
import { RegistrationStatus } from "@/lib/types";

type TabFilter = "all" | "pending_payment" | "confirmed" | "waitlisted" | "attended";

export default function HostSessionConsolePage() {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;

  const {
    registrations,
    getSessionById,
    getSessionCounts,
    updateRegistrationStatus,
    updateSessionAnnouncement,
    showToast,
  } = useApp();

  const session = getSessionById(sessionId);
  const [filter, setFilter] = useState<TabFilter>("all");
  const [announcementDraft, setAnnouncementDraft] = useState(
    session?.hostAnnouncement ?? ""
  );

  const sessionRegs = useMemo(
    () =>
      registrations
        .filter((r) => r.sessionId === sessionId && r.status !== "cancelled")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [registrations, sessionId]
  );

  if (!session) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-lg font-black">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/studio"
          className="mt-4 inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> 스튜디오로 돌아가기
        </Link>
      </div>
    );
  }

  const counts = getSessionCounts(session.id);

  const filtered = sessionRegs.filter((r) => {
    if (filter === "all") return true;
    if (filter === "confirmed") {
      return r.status === "confirmed" || r.status === "attended";
    }
    return r.status === filter;
  });

  const copyConfirmedRoster = () => {
    const confirmedList = sessionRegs.filter(
      (r) => r.status === "confirmed" || r.status === "attended"
    );
    const lines = [
      `[Back to Raw] ${session.title}`,
      `일시: ${formatSessionDate(session.startsAt)} | 확정 ${confirmedList.length}명`,
      "──────────────────",
      ...confirmedList.map(
        (r, i) =>
          `${i + 1}. ${r.applicantName} (${r.selectedOption}) · ${r.emergencyContact}${
            r.customAnswer ? ` · ${r.customAnswer}` : ""
          } [${r.checkinCode}]`
      ),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    showToast(`확정자 ${confirmedList.length}명 명단이 카톡 공유용으로 복사되었습니다!`, "volt");
  };

  const copyHostLink = () => {
    const url = `${window.location.origin}/s/${session.slug}?ref=host`;
    navigator.clipboard?.writeText(url);
    showToast("호스트 직결 신청 링크(?ref=host) 복사 완료!", "volt");
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    updateSessionAnnouncement(session.id, announcementDraft);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 border-b border-[#0A0A0A] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#0A0A0A] bg-white hover:bg-[#ECECE6]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF4500]">
              HOST 1-CLICK CONSOLE · {formatSessionDate(session.startsAt)}
            </p>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#0A0A0A]">
              {session.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyHostLink}
            className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-3.5 py-2 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#F6F6F2]"
          >
            <Copy className="h-3.5 w-3.5" /> 신청 링크
          </button>
          <button
            type="button"
            onClick={copyConfirmedRoster}
            className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
          >
            <ClipboardList className="h-3.5 w-3.5" /> 확정자 명단 복사
          </button>
          <Link
            href={`/s/${session.slug}`}
            className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2 font-mono text-[11px] font-bold text-[#0A0A0A]"
          >
            세션 페이지 <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Live KPI Grid */}
      <div className="grid grid-cols-2 border border-[#0A0A0A] bg-white font-mono sm:grid-cols-5">
        <div className="border-b border-r border-[#0A0A0A] p-4 sm:border-b-0">
          <p className="text-[10px] font-bold text-[#52544F]">확정</p>
          <p className="mt-1 text-2xl font-black text-[#0A0A0A]">
            {counts.confirmed}
            <span className="text-sm font-normal text-[#7C7F78]">/{session.capacity}</span>
          </p>
        </div>
        <div className="border-b border-[#0A0A0A] bg-amber-50 p-4 sm:border-b-0 sm:border-r">
          <p className="text-[10px] font-bold text-amber-800">입금 대기</p>
          <p className="mt-1 text-2xl font-black text-[#FF4500]">{counts.pending}</p>
        </div>
        <div className="border-b border-r border-[#0A0A0A] p-4 sm:border-b-0">
          <p className="text-[10px] font-bold text-[#52544F]">대기자</p>
          <p className="mt-1 text-2xl font-black text-[#2563EB]">{counts.waitlisted}</p>
        </div>
        <div className="border-b border-[#0A0A0A] bg-[#0A0A0A] p-4 text-white sm:border-b-0 sm:border-r">
          <p className="text-[10px] font-bold text-white/70">현장 출석</p>
          <p className="mt-1 text-2xl font-black text-white">{counts.attended}</p>
        </div>
        <div className="col-span-2 p-4 sm:col-span-1">
          <p className="text-[10px] font-bold text-[#52544F]">노쇼</p>
          <p className="mt-1 text-2xl font-black text-[#FF4500]">{counts.noshow}</p>
        </div>
      </div>

      {/* Announcement Box */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="flex flex-col gap-2.5 border border-[#0A0A0A] bg-white p-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] font-bold text-[#FF4500]">
          <Megaphone className="h-4 w-4" />
          전체 공지:
        </div>
        <input
          type="text"
          value={announcementDraft}
          onChange={(e) => setAnnouncementDraft(e.target.value)}
          placeholder="참가자들에게 띄울 현장 공지(우천 여부, 집결 팁 등)를 입력하세요..."
          className="flex-1 border border-[#0A0A0A]/30 bg-[#F6F6F2] px-3.5 py-2 text-[13px] outline-none focus:border-[#0A0A0A] focus:bg-white"
        />
        <button
          type="submit"
          className="shrink-0 bg-[#0A0A0A] px-4 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
        >
          공지 반영
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: "all", label: `전체 (${sessionRegs.length})` },
            { id: "pending_payment", label: `입금 대기 (${counts.pending})` },
            { id: "confirmed", label: `참여 확정 (${counts.confirmed})` },
            { id: "waitlisted", label: `대기자 (${counts.waitlisted})` },
            { id: "attended", label: `현장 출석 (${counts.attended})` },
          ] as Array<{ id: TabFilter; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`shrink-0 border border-[#0A0A0A] px-3.5 py-1.5 font-mono text-[11px] font-bold transition ${
              filter === t.id
                ? "bg-[#0A0A0A] text-white"
                : "bg-white text-[#52544F] hover:text-[#0A0A0A]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Participant Rows */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="border border-dashed border-[#0A0A0A] bg-white p-10 text-center text-sm text-[#52544F]">
            해당 상태의 참가자가 없습니다.
          </div>
        ) : (
          filtered.map((reg) => {
            const st = getStatusLabel(reg.status);
            const setStatus = (next: RegistrationStatus) =>
              updateRegistrationStatus(reg.id, next);

            return (
              <div
                key={reg.id}
                className="flex flex-col gap-4 border border-[#0A0A0A] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center bg-[#0A0A0A] font-mono text-[11px] font-black text-white">
                      {reg.applicantInitials}
                    </span>
                    <span className="text-[15px] font-black text-[#0A0A0A]">
                      {reg.applicantName}
                    </span>

                    <span
                      className={`px-2 py-0.5 font-mono text-[10px] font-bold ${
                        st.tone === "volt"
                          ? "bg-[#0A0A0A] text-white"
                          : st.tone === "amber"
                            ? "border border-amber-500 bg-amber-50 text-amber-900"
                            : st.tone === "blue"
                              ? "border border-blue-500 bg-blue-50 text-blue-900"
                              : st.tone === "dark"
                                ? "bg-emerald-700 text-white"
                                : st.tone === "red"
                                  ? "bg-[#FF4500] text-white"
                                  : "bg-[#F6F6F2] text-[#52544F]"
                      }`}
                    >
                      {st.label}
                    </span>

                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        reg.applicantNoshowCount === 0
                          ? "border-emerald-600/30 bg-emerald-50 text-emerald-800"
                          : "border-orange-500/40 bg-orange-50 text-orange-800"
                      }`}
                    >
                      출석 {reg.applicantAttendanceRate}% · 노쇼 {reg.applicantNoshowCount}
                    </span>

                    <span className="border border-[#0A0A0A]/20 bg-[#F6F6F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52544F]">
                      {reg.refType === "host_link" ? "내 링크 유입" : "앱 탐색 유입"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[12px] text-[#52544F]">
                    <span>
                      옵션: <strong className="text-[#0A0A0A]">{reg.selectedOption}</strong>
                    </span>
                    {reg.customAnswer && (
                      <span>
                        응답: <strong className="text-[#0A0A0A]">{reg.customAnswer}</strong>
                      </span>
                    )}
                    <span className="font-mono">비상: {reg.emergencyContact}</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> 면책 동의 ✓
                    </span>
                    <span className="font-mono font-black text-[#0A0A0A]">
                      {reg.checkinCode}
                    </span>
                  </div>
                </div>

                {/* 1-Click Host Controls */}
                <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0">
                  {reg.status === "pending_payment" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 bg-[#FF4500] px-3.5 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#E03D00]"
                    >
                      <Check className="h-3.5 w-3.5" /> 입금 확인 → 확정
                    </button>
                  )}

                  {reg.status === "waitlisted" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-3.5 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" /> 대기자 즉시 승격
                    </button>
                  )}

                  {(reg.status === "confirmed" || reg.status === "noshow") && (
                    <button
                      type="button"
                      onClick={() => setStatus("attended")}
                      className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-3.5 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#FF4500]"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> 현장 출석 체크
                    </button>
                  )}

                  {reg.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => setStatus("noshow")}
                      className="inline-flex items-center gap-1 border border-[#0A0A0A]/30 bg-white px-3 py-2 font-mono text-[11px] font-bold text-[#52544F] hover:border-red-500 hover:text-red-600"
                    >
                      <UserX className="h-3.5 w-3.5" /> 노쇼
                    </button>
                  )}

                  {reg.status === "attended" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="border border-[#0A0A0A]/30 bg-[#F6F6F2] px-3 py-2 font-mono text-[11px] font-bold text-[#52544F]"
                    >
                      출석 취소
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStatus("cancelled")}
                    className="border border-[#0A0A0A]/20 px-3 py-2 font-mono text-[11px] font-bold text-[#7C7F78] hover:border-red-500 hover:text-red-600"
                  >
                    제외
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
