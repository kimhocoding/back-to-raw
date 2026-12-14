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
        <h1 className="text-lg font-semibold">세션을 찾을 수 없습니다.</h1>
        <Link
          href="/studio"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-xs font-medium text-white"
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
    showToast(`확정자 ${confirmedList.length}명 명단이 카톡 공유용으로 복사되었습니다.`, "dark");
  };

  const copyHostLink = () => {
    const url = `${window.location.origin}/s/${session.slug}?ref=host`;
    navigator.clipboard?.writeText(url);
    showToast("호스트 직결 신청 링크(?ref=host) 복사 완료!", "dark");
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    updateSessionAnnouncement(session.id, announcementDraft);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#131517] hover:bg-black/[0.1]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[12px] text-[#696D73]">
              참여자 관리 · {formatSessionDate(session.startsAt)}
            </p>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#131517]">
              {session.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyHostLink}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black/[0.05] px-3.5 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
          >
            <Copy className="h-3.5 w-3.5" /> 신청 링크
          </button>
          <button
            type="button"
            onClick={copyConfirmedRoster}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
          >
            <ClipboardList className="h-3.5 w-3.5" /> 확정자 명단 복사
          </button>
          <Link
            href={`/s/${session.slug}`}
            className="inline-flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white px-3.5 py-2 text-[12px] font-medium text-[#474B52] hover:text-[#131517]"
          >
            세션 페이지 <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Soft KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="text-[12px] text-[#696D73]">확정</p>
          <p className="mt-1 text-[22px] font-semibold text-[#131517]">
            {counts.confirmed}
            <span className="text-[14px] font-normal text-[#959AA1]">/{session.capacity}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
          <p className="text-[12px] text-amber-800">입금 대기</p>
          <p className="mt-1 text-[22px] font-semibold text-amber-900">{counts.pending}</p>
        </div>
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="text-[12px] text-[#696D73]">대기자</p>
          <p className="mt-1 text-[22px] font-semibold text-sky-600">{counts.waitlisted}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
          <p className="text-[12px] text-emerald-800">현장 출석</p>
          <p className="mt-1 text-[22px] font-semibold text-emerald-900">{counts.attended}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-black/[0.06] bg-white p-4">
          <p className="text-[12px] text-[#696D73]">노쇼</p>
          <p className="mt-1 text-[22px] font-semibold text-rose-600">{counts.noshow}</p>
        </div>
      </div>

      {/* Live Announcement Box */}
      <form
        onSubmit={handleSaveAnnouncement}
        className="flex flex-col gap-2.5 rounded-2xl border border-black/[0.06] bg-white p-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-2 shrink-0 text-[13px] font-medium text-[#131517]">
          <Megaphone className="h-4 w-4 text-[#696D73]" />
          전체 공지
        </div>
        <input
          type="text"
          value={announcementDraft}
          onChange={(e) => setAnnouncementDraft(e.target.value)}
          placeholder="참가자들에게 띄울 현장 공지(우천 여부, 집결 팁 등)를 입력하세요..."
          className="flex-1 rounded-xl border border-black/[0.08] bg-[#FAFAFA] px-3.5 py-2 text-[13px] outline-none focus:border-black/25 focus:bg-white"
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-[#131517] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
        >
          공지 반영
        </button>
      </form>

      {/* Filter Pills */}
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
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              filter === t.id
                ? "bg-[#131517] text-white"
                : "border border-black/[0.07] bg-white text-[#696D73] hover:text-[#131517]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Participant List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-sm text-[#696D73]">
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
                className="flex flex-col gap-4 rounded-[20px] border border-black/[0.06] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#131517] text-[11px] font-semibold text-white">
                      {reg.applicantInitials}
                    </span>
                    <span className="text-[15px] font-semibold text-[#131517]">
                      {reg.applicantName}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        st.tone === "volt"
                          ? "bg-emerald-50 text-emerald-700"
                          : st.tone === "amber"
                            ? "bg-amber-50 text-amber-800"
                            : st.tone === "blue"
                              ? "bg-sky-50 text-sky-700"
                              : st.tone === "dark"
                                ? "bg-[#131517] text-white"
                                : st.tone === "red"
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-black/[0.05] text-[#696D73]"
                      }`}
                    >
                      {st.label}
                    </span>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        reg.applicantNoshowCount === 0
                          ? "bg-emerald-50/70 text-emerald-700"
                          : "bg-orange-50 text-orange-700"
                      }`}
                    >
                      출석 {reg.applicantAttendanceRate}% · 노쇼 {reg.applicantNoshowCount}
                    </span>

                    <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] text-[#696D73]">
                      {reg.refType === "host_link" ? "내 링크 유입" : "탐색 유입"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 text-[12px] text-[#696D73]">
                    <span>
                      옵션: <strong className="font-medium text-[#131517]">{reg.selectedOption}</strong>
                    </span>
                    {reg.customAnswer && (
                      <span>
                        응답: <strong className="font-medium text-[#131517]">{reg.customAnswer}</strong>
                      </span>
                    )}
                    <span className="font-mono">비상: {reg.emergencyContact}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> 면책 동의 ✓
                    </span>
                    <span className="font-mono text-[#131517]">{reg.checkinCode}</span>
                  </div>
                </div>

                {/* 1-Click Actions */}
                <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0">
                  {reg.status === "pending_payment" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                    >
                      <Check className="h-3.5 w-3.5" /> 입금 확인 → 확정
                    </button>
                  )}

                  {reg.status === "waitlisted" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" /> 대기자 승격
                    </button>
                  )}

                  {(reg.status === "confirmed" || reg.status === "noshow") && (
                    <button
                      type="button"
                      onClick={() => setStatus("attended")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2C2F33]"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> 현장 출석
                    </button>
                  )}

                  {reg.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => setStatus("noshow")}
                      className="inline-flex items-center gap-1 rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#474B52] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <UserX className="h-3.5 w-3.5" /> 노쇼
                    </button>
                  )}

                  {reg.status === "attended" && (
                    <button
                      type="button"
                      onClick={() => setStatus("confirmed")}
                      className="rounded-xl bg-black/[0.05] px-3 py-2 text-[12px] font-medium text-[#696D73]"
                    >
                      출석 취소
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStatus("cancelled")}
                    className="rounded-xl px-3 py-2 text-[12px] font-medium text-[#959AA1] hover:bg-rose-50 hover:text-rose-600"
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
