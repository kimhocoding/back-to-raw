"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CREW_ROLE_LABELS,
  CREW_STATUS_LABELS,
  CrewMember,
  CrewMemberRole,
} from "@/lib/types";
import { formatDateShort } from "@/lib/format";
import { StudioSubNav } from "@/components/StudioSubNav";

type MemberFilter = "all" | "pending" | "staff_pacer" | "zero_month" | "two_plus_month";

const FILTER_TABS: Array<{ id: MemberFilter; label: string }> = [
  { id: "all", label: "전체" },
  { id: "pending", label: "가입 대기" },
  { id: "staff_pacer", label: "페이서·운영진" },
  { id: "zero_month", label: "이번 달 미출석" },
  { id: "two_plus_month", label: "이번 달 2회+" },
];

const ROLE_OPTIONS: CrewMemberRole[] = ["leader", "staff", "pacer", "member"];

function CrewMemberRow({
  member,
  stats,
  onReview,
}: {
  member: CrewMember;
  stats: {
    thisMonthAttended: number;
    totalAttended: number;
    totalNoshow: number;
    lastAttendedAt: string | null;
  };
  onReview: (
    memberId: string,
    patch: {
      status: CrewMember["status"];
      role?: CrewMemberRole;
      cohortLabel?: string;
    }
  ) => Promise<void>;
}) {
  const [cohortDraft, setCohortDraft] = useState(member.cohortLabel);
  const [saving, setSaving] = useState(false);

  const cohortChanged = cohortDraft.trim() !== member.cohortLabel;

  const handleAction = async (patch: {
    status: CrewMember["status"];
    role?: CrewMemberRole;
    cohortLabel?: string;
  }) => {
    setSaving(true);
    try {
      await onReview(member.id, patch);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      data-testid="crew-member-row"
      className="flex flex-col gap-4 rounded-[8px] border border-[#E6E5E0] bg-white p-4 sm:p-5 transition-colors hover:border-[#0E0F10] lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-[#0E0F10] font-display text-[11px] font-bold text-white">
            {member.memberInitials}
          </span>
          <span className="text-[15px] font-bold text-[#0E0F10]">
            {member.memberName}
          </span>
          <span
            className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${
              member.status === "active"
                ? "border-[#0E0F10] bg-[#0E0F10] text-white"
                : member.status === "pending"
                  ? "border-[#E8451E]/35 bg-[#E8451E]/[0.08] text-[#E8451E]"
                  : "border-[#DCDAD3] bg-[#F5F4F0] text-[#5A5D62]"
            }`}
          >
            {CREW_STATUS_LABELS[member.status]}
          </span>
          {member.cohortLabel && (
            <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2 py-0.5 font-grotesk text-[11px] font-semibold text-[#0E0F10]">
              {member.cohortLabel}
            </span>
          )}
          <span className="rounded-[4px] border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5A5D62]">
            {CREW_ROLE_LABELS[member.role]}
          </span>
        </div>

        {/* Monthly & Total Attendance Stats */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-10 font-grotesk text-[12px] tabular-nums text-[#5A5D62]">
          <span>
            이번 달{" "}
            <strong
              className={`font-bold ${
                stats.thisMonthAttended > 0 ? "text-[#0E0F10]" : "text-[#8E9298]"
              }`}
            >
              {stats.thisMonthAttended}회
            </strong>
          </span>
          <span>
            누적 출석{" "}
            <strong className="font-bold text-[#0E0F10]">
              {stats.totalAttended}회
            </strong>
          </span>
          <span>
            노쇼{" "}
            <strong
              className={`font-bold ${
                stats.totalNoshow > 0 ? "text-[#E8451E]" : "text-[#5A5D62]"
              }`}
            >
              {stats.totalNoshow}회
            </strong>
          </span>
          <span>
            최근 참여:{" "}
            <strong className="font-medium text-[#0E0F10]">
              {stats.lastAttendedAt ? formatDateShort(stats.lastAttendedAt) : "기록 없음"}
            </strong>
          </span>
          {member.emergencyContact && (
            <span className="font-mono text-[#5A5D62]">
              비상: {member.emergencyContact}
            </span>
          )}
        </div>

        {member.joinAnswer && (
          <p className="pl-10 text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
            <span className="font-semibold text-[#0E0F10]">가입 답변:</span>{" "}
            {member.joinAnswer}
          </p>
        )}
      </div>

      {/* Inline Controls: Cohort + Role + Approve / Reject / Inactive */}
      <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0 shrink-0">
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={cohortDraft}
            onChange={(e) => setCohortDraft(e.target.value)}
            placeholder="기수 (예: 4기)"
            aria-label={`${member.memberName} 기수`}
            className="h-8 w-24 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 text-[12px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
          />
          {cohortChanged && (
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void handleAction({
                  status: member.status,
                  cohortLabel: cohortDraft.trim(),
                })
              }
              className="h-8 rounded-[6px] bg-[#0E0F10] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
            >
              저장
            </button>
          )}
        </div>

        <select
          value={member.role}
          disabled={saving}
          aria-label={`${member.memberName} 역할`}
          onChange={(e) =>
            void handleAction({
              status: member.status,
              role: e.target.value as CrewMemberRole,
            })
          }
          className="h-8 rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#0E0F10] focus:border-[#0E0F10] focus:outline-none"
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {CREW_ROLE_LABELS[r]}
            </option>
          ))}
        </select>

        {member.status === "pending" ? (
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void handleAction({
                  status: "active",
                  cohortLabel: cohortDraft.trim(),
                })
              }
              className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[#0E0F10] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" /> 승인
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAction({ status: "rejected" })}
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#5A5D62] transition-colors hover:border-[#E8451E] hover:text-[#E8451E] disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" /> 거절
            </button>
          </>
        ) : member.status === "active" ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAction({ status: "inactive" })}
            className="inline-flex h-8 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12px] font-semibold text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10] disabled:opacity-50"
          >
            휴면 전환
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAction({ status: "active" })}
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#0E0F10] bg-white px-3 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:bg-[#0E0F10] hover:text-white disabled:opacity-50"
          >
            <UserCheck className="h-3.5 w-3.5" /> 정회원 복구
          </button>
        )}
      </div>
    </div>
  );
}

export default function StudioMembersPage() {
  const {
    isLiveMode,
    isAuthenticated,
    openAuthModal,
    myHostProfile,
    crewMembers,
    getCrewMemberStats,
    reviewCrewMember,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<MemberFilter>("all");
  const [query, setQuery] = useState("");

  const hostMembers = useMemo(() => {
    if (!myHostProfile) return [];
    return crewMembers
      .filter((m) => m.hostId === myHostProfile.id)
      .map((member) => ({
        member,
        stats: getCrewMemberStats(myHostProfile.id, member.userId),
      }));
  }, [myHostProfile, crewMembers, getCrewMemberStats]);

  const activeItems = useMemo(
    () => hostMembers.filter((x) => x.member.status === "active"),
    [hostMembers]
  );
  const pendingItems = useMemo(
    () => hostMembers.filter((x) => x.member.status === "pending"),
    [hostMembers]
  );
  const attendedThisMonthCount = useMemo(
    () => activeItems.filter((x) => x.stats.thisMonthAttended >= 1).length,
    [activeItems]
  );
  const zeroThisMonthCount = useMemo(
    () => activeItems.filter((x) => x.stats.thisMonthAttended === 0).length,
    [activeItems]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hostMembers
      .filter(({ member, stats }) => {
        if (filter === "pending" && member.status !== "pending") return false;
        if (
          filter === "staff_pacer" &&
          !(
            member.status === "active" &&
            (member.role === "leader" ||
              member.role === "staff" ||
              member.role === "pacer")
          )
        ) {
          return false;
        }
        if (
          filter === "zero_month" &&
          !(member.status === "active" && stats.thisMonthAttended === 0)
        ) {
          return false;
        }
        if (
          filter === "two_plus_month" &&
          !(member.status === "active" && stats.thisMonthAttended >= 2)
        ) {
          return false;
        }
        if (q) {
          const hay =
            `${member.memberName} ${member.cohortLabel} ${member.joinAnswer} ${member.adminMemo} ${CREW_ROLE_LABELS[member.role]}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.member.status === "pending" && b.member.status !== "pending") return -1;
        if (b.member.status === "pending" && a.member.status !== "pending") return 1;
        if (a.member.status === "active" && b.member.status !== "active") return -1;
        if (b.member.status === "active" && a.member.status !== "active") return 1;
        return b.stats.thisMonthAttended - a.stats.thisMonthAttended;
      });
  }, [hostMembers, filter, query]);

  if (isLiveMode && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            CREW OS · 멤버 관리
          </p>
          <h1 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            먼저 5초 로그인해 주세요
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
            로그인 후 크루 정회원 승인, 역할·기수 관리, 월간 출석부를 한눈에 운영할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={() =>
              openAuthModal("크루 멤버와 월간 출석부를 관리하려면 로그인해 주세요.")
            }
            className="mt-6 inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            5초 로그인 / 시작하기
          </button>
        </div>
      </div>
    );
  }

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10">
          <h1 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
            먼저 크루 · 호스트 캘린더를 개설해 주세요
          </h1>
          <p className="mt-2 text-[13.5px] text-[#5A5D62] break-keep">
            30초 호스트 등록을 마치면 정회원 모집과 월간 출석부 기능이 바로 열립니다.
          </p>
          <Link
            href="/studio"
            className="mt-6 inline-flex items-center justify-center rounded-[6px] bg-[#0E0F10] px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            30초 호스트 등록하러 가기
          </Link>
        </div>
      </div>
    );
  }

  const copyCrewLink = () => {
    const url = `${window.location.origin}/@${myHostProfile.handle}`;
    navigator.clipboard?.writeText(url);
    showToast(`크루 홈 링크가 복사되었습니다: /@${myHostProfile.handle}`, "dark");
  };

  const handleExportCsv = () => {
    const headers = [
      "이름",
      "상태",
      "역할",
      "기수",
      "이번달출석",
      "누적출석",
      "노쇼",
      "최근참여일",
      "비상연락처",
      "가입답변",
    ];
    const rows = hostMembers.map(({ member, stats }) => [
      member.memberName,
      CREW_STATUS_LABELS[member.status],
      CREW_ROLE_LABELS[member.role],
      member.cohortLabel,
      String(stats.thisMonthAttended),
      String(stats.totalAttended),
      String(stats.totalNoshow),
      stats.lastAttendedAt ? formatDateShort(stats.lastAttendedAt) : "",
      member.emergencyContact,
      member.joinAnswer,
    ]);
    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((cols) =>
          cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
        )
        .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${myHostProfile.handle}-crew-members.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("크루 멤버 · 월간 출석부가 CSV 파일로 다운로드되었습니다.", "volt");
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 pt-6 pb-24 sm:px-6 md:pb-12 space-y-6">
      <StudioSubNav active="members" />

      {/* Header + 4 KPI Cards */}
      <section className="rounded-[8px] border border-[#E6E5E0] bg-white p-6 sm:p-7 space-y-6">
        <div className="flex flex-col gap-4 border-b border-[#E6E5E0] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
              <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              CREW OS · 정회원 & 월간 출석 대시보드
            </p>
            <h1 className="mt-2 font-display text-[24px] sm:text-[30px] font-extrabold tracking-[-0.035em] text-[#0E0F10]">
              {myHostProfile.name} 멤버 관리
            </h1>
            <p className="mt-1 text-[13px] text-[#5A5D62] break-keep">
              신입 가입 승인, 기수·역할 부여, 이번 달 출석/미출석 현황을 엑셀 없이 한눈에 확인하세요.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyCrewLink}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 font-mono text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              <Copy className="h-3.5 w-3.5 text-[#5A5D62]" />
              /@{myHostProfile.handle}
            </button>
            <Link
              href={`/@${myHostProfile.handle}`}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCDAD3] bg-white px-3 py-2 text-[12px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              크루 홈 <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={hostMembers.length === 0}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> CSV 내보내기
            </button>
          </div>
        </div>

        {/* 4 Core Tabular KPIs */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
            <p className="text-[11.5px] font-medium text-[#5A5D62]">전체 정회원</p>
            <p className="mt-1 font-display text-[24px] font-extrabold tabular-nums text-[#0E0F10]">
              {activeItems.length}명
            </p>
          </div>
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
            <p className="text-[11.5px] font-medium text-[#5A5D62]">가입 승인 대기</p>
            <p
              className={`mt-1 font-display text-[24px] font-extrabold tabular-nums ${
                pendingItems.length > 0 ? "text-[#E8451E]" : "text-[#0E0F10]"
              }`}
            >
              {pendingItems.length}명
            </p>
          </div>
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
            <p className="text-[11.5px] font-medium text-[#5A5D62]">이번 달 1회+ 출석</p>
            <p className="mt-1 font-display text-[24px] font-extrabold tabular-nums text-[#0E0F10]">
              {attendedThisMonthCount}명
            </p>
          </div>
          <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4">
            <p className="text-[11.5px] font-medium text-[#5A5D62]">이번 달 미출석 (0회)</p>
            <p
              className={`mt-1 font-display text-[24px] font-extrabold tabular-nums ${
                zeroThisMonthCount > 0 ? "text-[#5A5D62]" : "text-[#0E0F10]"
              }`}
            >
              {zeroThisMonthCount}명
            </p>
          </div>
        </div>
      </section>

      {/* Filter Tabs + Search Bar */}
      <div className="flex flex-col gap-3 border-b border-[#E6E5E0] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {FILTER_TABS.map((t) => {
            const active = filter === t.id;
            const badge = t.id === "pending" ? pendingItems.length : undefined;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`relative shrink-0 inline-flex items-center gap-1.5 pb-1.5 text-[13px] transition-colors ${
                  active
                    ? "font-bold text-[#0E0F10]"
                    : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
                }`}
              >
                <span>{t.label}</span>
                {badge !== undefined && badge > 0 && (
                  <span className="font-grotesk text-[11px] font-bold tabular-nums text-[#E8451E]">
                    {badge}
                  </span>
                )}
                {active && (
                  <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E9298]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름·기수·역할 검색"
            className="h-9 w-full rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] pl-8 pr-3 text-[12.5px] text-[#0E0F10] placeholder:text-[#8E9298] focus:border-[#0E0F10] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Member List / Empty State */}
      {hostMembers.length === 0 ? (
        <div
          data-testid="crew-members-empty"
          className="rounded-[8px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/50 p-12 text-center space-y-3"
        >
          <Users className="mx-auto h-7 w-7 text-[#0E0F10]" />
          <h2 className="font-display text-[18px] font-extrabold text-[#0E0F10]">
            아직 등록된 크루 멤버가 없습니다
          </h2>
          <p className="mx-auto max-w-md text-[13px] leading-relaxed text-[#5A5D62] break-keep">
            크루 홈(<code className="font-mono text-[#0E0F10]">/@{myHostProfile.handle}</code>) 링크를 인스타 바이오나 단톡방에 공유해 신입 가입을 받아보세요.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={copyCrewLink}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Copy className="h-3.5 w-3.5" /> 크루 홈 링크 복사
            </button>
            <Link
              href="/studio/profile"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
            >
              크루 운영 정보 설정
            </Link>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-10 text-center">
          <p className="text-[14px] font-bold text-[#0E0F10]">
            선택한 조건에 해당하는 멤버가 없습니다.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setQuery("");
            }}
            className="mt-3 rounded-[6px] border border-[#DCDAD3] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(({ member, stats }) => (
            <CrewMemberRow
              key={`${member.id}-${member.updatedAt}`}
              member={member}
              stats={stats}
              onReview={async (id, patch) => {
                await reviewCrewMember(id, patch);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
