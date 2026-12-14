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
        <h1 className="text-lg font-bold text-white">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/studio"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-4 py-2 text-xs font-extrabold text-[#080808]"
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-[#111211] text-white hover:border-white/30"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
              HOST 1-CLICK CONSOLE · {formatSessionDate(session.startsAt)}
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              {session.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyHostLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#111211] px-3.5 py-2 text-[12px] font-bold text-white hover:border-white/30"
          >
            <Copy className="h-3.5 w-3.5" /> 신청 링크
          </button>
          <button
            type="button"
            onClick={copyConfirmedRoster}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-4 py-2 text-[12px] font-extrabold text-[#080808]"
          >
            <ClipboardList className="h-3.5 w-3.5" /> 확정자 명단 복사
          </button>
          <Link
            href={`/s/${session.slug}`}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-2 text-[12px] font-bold text-white"
          >
            세션 페이지 <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Live KPI Chips */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-white/[0.09] bg-[#111211] p-4">
          <p className="font-mono text-[10px] font-bold text-[#6C706A]">확정</p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">
            {counts.confirmed}
            <span className="text-sm font-normal text-[#6C706A]">/{session.capacity}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4">
          <p className="font-mono text-[10px] font-bold text-amber-300">입금 대기</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-200">{counts.pending}</p>
        </div>
        <div className="rounded-2xl border border-white/[0.09] bg-[#111211] p-4">
          <p className="font-mono text-[10px] font-bold text-[#6C706A]">대기자</p>
          <p className="mt-1 font-mono text-2xl font-bold text-sky-400">{counts.waitlisted}</p>
        </div>
        <div className="rounded-2xl border border-[#CCFF00]/35 bg-[#CCFF00]/10 p-4">
          <p className="font-mono text-[10px] font-bold text-[#CCFF00]">현장 출석</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#CCFF00]">{counts.attended}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/[0.09] bg-[#111211] p-4">
          <p className="font-mono text-[10px] font-bold text-[#6C706A]">노쇼</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#FF5C35]">{counts.noshow}</p>
        </div>
      </div>

      {/* Host Live Announcement Box */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="flex flex-col gap-2.5 rounded-2xl border border-white/[0.09] bg-[#111211] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2 shrink-0 text-[12px] font-bold text-[#CCFF00]">
          <Megaphone className="h-4 w-4" />
          전체 공지:
        </div>
        <input
          type="text"
          value={announcementDraft}
          onChange={(e) => setAnnouncementDraft(e.target.value)}
          placeholder="참가자들에게 띄울 현장 공지(우천 여부, 집결 팁 등)를 입력하세요..."
          className="flex-1 rounded-xl border border-white/12 bg-[#080808] px-3.5 py-2 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-[#CCFF00]"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-white px-4 py-2 text-[12px] font-bold text-[#080808] hover:bg-[#CCFF00]"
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
            className={`shrink-0 rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
              filter === t.id
                ? "bg-[#CCFF00] text-[#080808]"
                : "border border-white/[0.1] bg-[#111211] text-[#A0A49E] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Participant Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-[#111211] p-10 text-center text-sm text-[#A0A49E]">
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
                className="flex flex-col gap-4 rounded-[22px] border border-white/[0.09] bg-[#111211] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#080808] font-mono text-[11px] font-bold text-[#CCFF00]">
                      {reg.applicantInitials}
                    </span>
                    <span className="text-[15px] font-bold text-white">
                      {reg.applicantName}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        st.tone === "volt"
                          ? "bg-[#CCFF00] text-[#080808]"
                          : st.tone === "amber"
                            ? "border border-amber-400/35 bg-amber-400/15 text-amber-200"
                            : st.tone === "blue"
                              ? "border border-sky-400/35 bg-sky-400/15 text-sky-300"
                              : st.tone === "dark"
                                ? "border border-[#CCFF00]/45 bg-[#CCFF00]/15 text-[#CCFF00]"
                                : st.tone === "red"
                                  ? "border border-red-400/35 bg-red-400/15 text-red-300"
                                  : "bg-white/10 text-[#A0A49E]"
                      }`}
                    >
                      {st.label}
                    </span>

                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        reg.applicantNoshowCount === 0
                          ? "border border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                          : "border border-orange-400/30 bg-orange-400/10 text-orange-300"
                      }`}
                    >
                      출석 {reg.applicantAttendanceRate}% · 노쇼 {reg.applicantNoshowCount}
                    </span>

                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#A0A49E]">
                      {reg.refType === "host_link" ? "내 링크 유입" : "앱 탐색 유입"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[12px] text-[#A0A49E]">
                    <span>
                      옵션: <strong className="text-white">{reg.selectedOption}</strong>
                    </span>
                    {reg.customAnswer && (
                      <span>
                        응답: <strong className="text-white">{reg.customAnswer}</strong>
                      </span>
                    )}
                    <span className="font-mono">비상: {reg.emergencyContact}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" /> 면책 동의 ✓
                    </span>
                    <span className="font-mono font-bold text-[#CCFF00]">
                      {reg.checkinCode}
                    </span>
                  </div>
                </div>

                {/* 1-Click Controls */}
                <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0">
                  {reg.status === "pending_payment" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-2 text-[12px] font-extrabold text-[#080808] hover:bg-[#B8EB00]"
                    >
                      <Check className="h-3.5 w-3.5" /> 입금 확인 → 확정
                    </button>
                  )}

                  {reg.status === "waitlisted" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00] px-3.5 py-2 text-[12px] font-extrabold text-[#080808]"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" /> 대기자 즉시 승격
                    </button>
                  )}

                  {(reg.status === "confirmed" || reg.status === "noshow") && (
                    <button
                      type="button"
                      onClick={() => setStatus("attended")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-bold text-[#080808] hover:bg-[#CCFF00]"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> 현장 출석 체크
                    </button>
                  )}

                  {reg.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => setStatus("noshow")}
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 px-3 py-2 text-[12px] font-semibold text-[#A0A49E] hover:border-red-400 hover:text-red-400"
                    >
                      <UserX className="h-3.5 w-3.5" /> 노쇼
                    </button>
                  )}

                  {reg.status === "attended" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-2 text-[12px] font-semibold text-[#A0A49E]"
                    >
                      출석 취소
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStatus("cancelled")}
                    className="rounded-full border border-white/10 px-3 py-2 text-[12px] font-semibold text-[#6C706A] hover:border-red-400 hover:text-red-400"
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
