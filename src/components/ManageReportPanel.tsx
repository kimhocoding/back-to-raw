"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Download,
  Loader2,
  Printer,
  RefreshCw,
  Star,
} from "lucide-react";

interface ReportDistributionRow {
  label: string;
  count: number;
  pct: number;
}

interface ReportReviewItem {
  id: string;
  maskedAuthor: string;
  rating: number;
  content: string;
  createdAt: string;
}

interface SessionReportData {
  session: {
    id: string;
    title: string;
    startsAt: string;
    locationName: string;
    region: string;
  };
  totalConfirmed: number;
  attendedCount: number;
  attendanceRate: number;
  firstTimeCount: number;
  firstTimeRate: number;
  avgRating: number;
  reviewCount: number;
  recentReviews: ReportReviewItem[];
  demographics: {
    genderResponded: number;
    genderUnanswered: number;
    gender: ReportDistributionRow[];
    ageResponded: number;
    ageUnanswered: number;
    age: ReportDistributionRow[];
  };
}

function escapeCsvCell(v: string | number): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

function formatShortReviewDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

export function ManageReportPanel({
  sessionId,
  sessionTitle,
  attendeeCount,
}: {
  sessionId: string;
  sessionTitle: string;
  attendeeCount?: number;
}) {
  const isDefinitelyEmpty = attendeeCount === 0;
  const [data, setData] = useState<SessionReportData | null>(null);
  const [loading, setLoading] = useState(!isDefinitelyEmpty);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(
        `/api/manage/${encodeURIComponent(sessionId)}/report`,
        { cache: "no-store", signal: controller.signal }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
      } & Partial<SessionReportData>;
      if (!res.ok || !json.ok || !json.session) {
        setErrorMsg(json.message || "결과 리포트를 불러오지 못했습니다.");
        return;
      }
      setData(json as SessionReportData);
    } catch {
      setErrorMsg("결과 리포트 조회 중 네트워크 오류가 발생했습니다.");
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (isDefinitelyEmpty) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    const run = async () => {
      try {
        const res = await fetch(
          `/api/manage/${encodeURIComponent(sessionId)}/report`,
          { cache: "no-store", signal: controller.signal }
        );
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
        } & Partial<SessionReportData>;
        if (cancelled) return;
        if (!res.ok || !json.ok || !json.session) {
          setErrorMsg(json.message || "결과 리포트를 불러오지 못했습니다.");
          return;
        }
        setData(json as SessionReportData);
      } catch {
        if (!cancelled) {
          setErrorMsg("결과 리포트 조회 중 네트워크 오류가 발생했습니다.");
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [sessionId, isDefinitelyEmpty]);

  const handleDownloadCsv = () => {
    if (!data) return;
    const rows: string[][] = [
      ["항목", "수치", "비고"],
      ["세션명", data.session.title, data.session.locationName],
      ["총 확정 인원", `${data.totalConfirmed}명`, "확정 및 출석 기준"],
      [
        "실제 바코드 출석",
        `${data.attendedCount}명`,
        `출석률 ${data.attendanceRate}%`,
      ],
      [
        "세션 평균 만족도",
        data.reviewCount > 0 ? `${data.avgRating.toFixed(1)} / 5.0` : "-",
        `후기 ${data.reviewCount}건`,
      ],
      [
        "첫 참여 게스트",
        `${data.firstTimeCount}명`,
        `비율 ${data.firstTimeRate}%`,
      ],
      [],
      ["성별 분포 (익명 집계)", "인원", "비율"],
      ...data.demographics.gender.map((g) => [
        g.label,
        `${g.count}명`,
        `${g.pct}%`,
      ]),
      ["미응답", `${data.demographics.genderUnanswered}명`, "-"],
      [],
      ["연령대 분포 (익명 집계)", "인원", "비율"],
      ...data.demographics.age.map((a) => [
        a.label,
        `${a.count}명`,
        `${a.pct}%`,
      ]),
      ["미응답", `${data.demographics.ageUnanswered}명`, "-"],
      [],
      ["참가자 후기 작성자", "별점", "내용"],
      ...data.recentReviews.map((rev) => [
        rev.maskedAuthor,
        `${rev.rating}.0`,
        rev.content,
      ]),
    ];

    const csv = rows
      .map((line) => line.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sessionTitle.replace(/[^\w가-힣-]+/g, "_")}_결과리포트.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderEmptyReportCard = () => (
    <div
      data-testid="manage-report-empty"
      className="space-y-5 rounded-[22px] border border-[#121F18]/[0.08] bg-white p-6 shadow-[0_10px_28px_-20px_rgba(18,31,24,0.16)] sm:p-7"
    >
      <div className="space-y-1.5 text-center">
        <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#EEF4F0] text-[#1B4332]">
          <BarChart3 className="h-5 w-5" />
        </span>
        <h3 className="pt-1 font-display text-[17px] font-extrabold tracking-[-0.02em] text-[#121F18]">
          아직 집계할 참가 기록이 없어요
        </h3>
        <p className="mx-auto max-w-md text-[13px] leading-relaxed text-[#53635A] break-keep">
          참가자가 신청·확정되고 현장 체크인이 진행되면 아래 4가지 항목이 자동으로 집계됩니다.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "출석률",
            desc: "확정 인원 대비 바코드 현장 출석률 자동 계산",
          },
          {
            title: "연령 · 성별 분포",
            desc: "참가자 익명 통계 그래프 자동 생성",
          },
          {
            title: "사전 질문 요약",
            desc: "페이스 그룹 · 준비물 응답 및 한줄 후기 정리",
          },
          {
            title: "CSV · PDF 내보내기",
            desc: "운영 회고 및 정산 기록 1클릭 다운로드",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-3.5"
          >
            <p className="text-[12.5px] font-bold text-[#121F18]">{item.title}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-[#7C8C83] break-keep">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  if (isDefinitelyEmpty && !data) {
    return renderEmptyReportCard();
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-[20px] border border-[#121F18]/[0.08] bg-white py-16 text-[13px] font-semibold text-[#53635A]">
        <Loader2 className="h-4 w-4 animate-spin text-[#1B4332]" />
        결과 리포트를 집계하는 중...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-8 text-center">
        <p className="text-[13.5px] font-bold text-[#121F18]">
          {errorMsg || "결과 리포트를 표시할 수 없습니다."}
        </p>
        <button
          type="button"
          onClick={() => void loadReport()}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          다시 불러오기
        </button>
      </div>
    );
  }

  if (data.totalConfirmed === 0 && data.reviewCount === 0) {
    return renderEmptyReportCard();
  }

  return (
    <div
      data-testid="manage-report-panel"
      className="manage-report-printable space-y-5"
    >
      {/* Print-only title header */}
      <div className="hidden print:block print:border-b print:border-[#121F18]/20 print:pb-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B4332]">
          BACK TO RAW · SESSION REPORT
        </p>
        <h2 className="mt-1 text-[20px] font-extrabold text-[#121F18]">
          {data.session.title}
        </h2>
        <p className="text-[12px] text-[#53635A]">
          {data.session.locationName}
          {data.session.region ? ` (${data.session.region})` : ""}
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <p className="text-[12px] font-semibold text-[#7C8C83]">총 확정 인원</p>
          <p className="mt-2 font-display text-[26px] font-extrabold tracking-[-0.03em] tabular-nums text-[#121F18]">
            {data.totalConfirmed}
            <span className="ml-1 text-[13px] font-semibold text-[#53635A]">명</span>
          </p>
        </div>

        <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <p className="text-[12px] font-semibold text-[#7C8C83]">실제 바코드 출석</p>
          <p className="mt-2 font-display text-[26px] font-extrabold tracking-[-0.03em] tabular-nums text-[#121F18]">
            {data.attendedCount}
            <span className="ml-1.5 text-[13px] font-bold text-[#1B4332]">
              {data.attendanceRate}%
            </span>
          </p>
        </div>

        <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <p className="text-[12px] font-semibold text-[#7C8C83]">세션 평균 만족도</p>
          <p className="mt-2 font-display text-[26px] font-extrabold tracking-[-0.03em] tabular-nums text-[#121F18]">
            {data.reviewCount > 0 ? data.avgRating.toFixed(1) : "-"}
            <span className="ml-1 text-[13px] font-semibold text-[#7C8C83]">
              / 5.0
            </span>
          </p>
        </div>

        <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white p-4 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <p className="text-[12px] font-semibold text-[#7C8C83]">첫 참여 게스트</p>
          <p className="mt-2 font-display text-[26px] font-extrabold tracking-[-0.03em] tabular-nums text-[#121F18]">
            {data.firstTimeCount}
            <span className="ml-1.5 text-[13px] font-bold text-[#1B4332]">
              {data.firstTimeRate}%
            </span>
          </p>
        </div>
      </div>

      {/* Anonymous Demographics (Gender & Age Range) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[14.5px] font-extrabold text-[#121F18]">
              성별 분포
            </h3>
            <span className="text-[11.5px] font-medium text-[#7C8C83]">
              카카오 필수 동의 기준
            </span>
          </div>

          {data.demographics.genderResponded === 0 ? (
            <p className="mt-5 rounded-[14px] bg-[#FAFBF9] px-4 py-6 text-center text-[12.5px] text-[#7C8C83] break-keep">
              카카오 필수 동의 연동 이후 신규 참가자부터 자동 집계됩니다.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.demographics.gender.map((row, idx) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-bold text-[#121F18]">{row.label}</span>
                    <span className="font-grotesk font-bold tabular-nums text-[#121F18]">
                      {row.pct}%{" "}
                      <span className="font-medium text-[#7C8C83]">
                        ({row.count}명)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2EF]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        idx === 0 ? "bg-[#1B4332]" : "bg-[#52826B]"
                      }`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[14.5px] font-extrabold text-[#121F18]">
              연령대 분포
            </h3>
            <span className="text-[11.5px] font-medium text-[#7C8C83]">
              응답자 {data.demographics.ageResponded}명 기준
            </span>
          </div>

          {data.demographics.ageResponded === 0 ? (
            <p className="mt-5 rounded-[14px] bg-[#FAFBF9] px-4 py-6 text-center text-[12.5px] text-[#7C8C83] break-keep">
              카카오 필수 동의 연동 이후 신규 참가자부터 자동 집계됩니다.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.demographics.age.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[46px_1fr_54px] items-center gap-2.5 text-[12px]"
                >
                  <span className="font-bold text-[#121F18]">{row.label}</span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2EF]">
                    <div
                      className="h-full rounded-full bg-[#1B4332]"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="text-right font-grotesk font-bold tabular-nums text-[#121F18]">
                    {row.pct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Participant Reviews List */}
      <section className="rounded-[20px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_10px_24px_-20px_rgba(18,31,24,0.16)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-1.5 font-display text-[14.5px] font-extrabold text-[#121F18]">
            <BarChart3 className="h-4 w-4 text-[#1B4332]" />
            참가자 한줄 후기 ({data.reviewCount}건)
          </h3>
          <span className="text-[11.5px] font-medium text-[#7C8C83]">
            세션 종료 후 자동 수집
          </span>
        </div>

        {data.recentReviews.length === 0 ? (
          <p className="mt-4 rounded-[14px] border border-dashed border-[#121F18]/[0.10] bg-[#FAFBF9] py-7 text-center text-[12.5px] text-[#7C8C83]">
            아직 등록된 세션 후기가 없어요. 세션 종료 후 초대장에서 참가자 후기가 자동으로 모입니다.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.recentReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-[14px] border border-[#121F18]/[0.07] bg-[#FAFBF9] p-4"
              >
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-bold text-[#121F18]">
                    {rev.maskedAuthor}
                    {rev.createdAt && (
                      <span className="ml-1.5 font-normal text-[#7C8C83]">
                        · {formatShortReviewDate(rev.createdAt)}
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-grotesk font-bold tabular-nums text-[#1B4332]">
                    <Star className="h-3.5 w-3.5 fill-[#1B4332] text-[#1B4332]" />
                    {rev.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-[1.6] text-[#53635A] break-keep">
                  {rev.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Export Actions */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-[18px] border border-[#121F18]/[0.08] bg-white px-5 py-4 sm:flex-row sm:items-center print:hidden">
        <p className="text-[12.5px] font-medium text-[#53635A] break-keep">
          세션 종료 후 크루 운영 회고 · 정산 요약 리포트로 바로 활용할 수 있습니다.
        </p>
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
          <button
            type="button"
            data-testid="report-download-csv-btn"
            onClick={handleDownloadCsv}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-4 text-[12.5px] font-bold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332] sm:flex-none"
          >
            <Download className="h-3.5 w-3.5" />
            CSV 다운로드
          </button>
          <button
            type="button"
            data-testid="report-print-pdf-btn"
            onClick={() => window.print()}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] sm:flex-none"
          >
            <Printer className="h-3.5 w-3.5" />
            리포트 PDF 인쇄
          </button>
        </div>
      </div>
    </div>
  );
}
