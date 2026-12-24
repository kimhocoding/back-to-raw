"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Camera,
  Check,
  Copy,
  Download,
  Heart,
  MapPin,
  MessageCircle,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";

type OsStepId = "create" | "share" | "manage" | "alimtalk" | "checkin" | "photos";

interface OsStep {
  id: OsStepId;
  number: string;
  en: string;
  label: string;
  title: string;
  description: string;
}

const OS_STEPS: readonly OsStep[] = [
  {
    id: "create",
    number: "01",
    en: "CREATE",
    label: "생성",
    title: "필수 5항목으로 30초 완성",
    description:
      "제목·일시·장소·정원·참가비만 넣으면 초대장 페이지가 즉시 만들어집니다.",
  },
  {
    id: "share",
    number: "02",
    en: "SHARE",
    label: "공유",
    title: "링크 · 카톡 · 스토리 1초 공유",
    description:
      "생성 직후 초대 링크, 9:16 인스타 포스터, 단톡방 공지가 한 번에 준비됩니다.",
  },
  {
    id: "manage",
    number: "03",
    en: "MANAGE",
    label: "참가자 관리",
    title: "0% 송금 확인과 자동 대기 승격",
    description:
      "계좌·토스 송금 링크로 수수료 없이 받고, 취소 시 대기 1순위가 자동 승격됩니다.",
  },
  {
    id: "alimtalk",
    number: "04",
    en: "ALIMTALK",
    label: "알림톡",
    title: "놓침 없는 카카오 알림톡 발송",
    description:
      "확정 안내, D-1 리마인더, 우천·집결지 긴급 공지를 카카오톡으로 바로 보냅니다.",
  },
  {
    id: "checkin",
    number: "05",
    en: "CHECK-IN",
    label: "현장 출석",
    title: "한 손 원터치 · QR 현장 체크인",
    description:
      "야외나 스튜디오에서 스마트폰 한 손으로 출석 체크와 노쇼 관리를 끝냅니다.",
  },
  {
    id: "photos",
    number: "06",
    en: "PHOTOS",
    label: "사진 공유",
    title: "세션 후 공유 포토 앨범으로 여운까지",
    description:
      "단체사진을 한곳에 올리고 원본 저장·재공유하며 다음 세션 참여로 이어집니다.",
  },
] as const;

const QR_MATRIX = [
  1, 1, 1, 0, 1, 1, 1,
  1, 0, 1, 1, 1, 0, 1,
  1, 1, 1, 0, 1, 1, 1,
  0, 1, 0, 1, 0, 1, 0,
  1, 0, 1, 1, 1, 0, 1,
  1, 0, 0, 1, 0, 1, 1,
  1, 1, 1, 0, 1, 0, 1,
] as const;

function StageArtifact({ stepId }: { stepId: OsStepId }) {
  switch (stepId) {
    case "create":
      return (
        <div className="w-full rounded-[16px] border border-[#141618]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-16px_rgba(17,19,21,0.14)] sm:p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#141618]/[0.06] pb-2.5">
            <span className="font-grotesk text-[10.5px] font-bold tracking-[0.06em] text-[#6B7280]">
              30S SESSION BUILDER
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3B7A5E]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2B6B50]">
              <Check className="h-3 w-3" strokeWidth={2.5} />
              발행 완료 28s
            </span>
          </div>

          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between rounded-[10px] border border-[#141618]/[0.07] bg-[#FCFCFB] px-3 py-2">
              <span className="text-[11px] font-semibold text-[#6B7280]">제목</span>
              <span className="text-[12.5px] font-bold text-[#111315]">
                한강 선라이즈 5K
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-[10px] border border-[#141618]/[0.07] bg-[#FCFCFB] px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#6B7280]">일시</span>
                <span className="font-grotesk text-[12px] font-bold text-[#111315]">
                  토 07:00
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] border border-[#141618]/[0.07] bg-[#FCFCFB] px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#6B7280]">장소</span>
                <span className="truncate text-[12px] font-bold text-[#111315]">
                  반포한강공원
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-[10px] border border-[#141618]/[0.07] bg-[#FCFCFB] px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#6B7280]">정원</span>
                <span className="font-grotesk text-[12px] font-bold text-[#111315]">
                  20명
                </span>
              </div>
              <div className="flex items-center justify-between rounded-[10px] border border-[#141618]/[0.07] bg-[#FCFCFB] px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#6B7280]">참가비</span>
                <span className="text-[12px] font-bold text-[#2B6B50]">무료</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-semibold">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#111315]">
                <span className="inline-flex h-3.5 w-6 items-center justify-end rounded-full bg-[#3B7A5E] p-0.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                </span>
                공개 피드 ON
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
                <span className="inline-flex h-3.5 w-6 items-center justify-start rounded-full bg-[#E5E7EB] p-0.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                </span>
                승인제 OFF
              </span>
            </div>
            <span className="font-grotesk text-[10.5px] font-bold text-[#9CA3AF]">
              5 / 5 READY
            </span>
          </div>
        </div>
      );

    case "share":
      return (
        <div className="grid w-full grid-cols-12 items-stretch gap-3">
          <div className="col-span-7 flex flex-col justify-between rounded-[16px] border border-[#141618]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-16px_rgba(17,19,21,0.14)]">
            <div>
              <span className="font-grotesk text-[10px] font-bold tracking-[0.06em] text-[#3B7A5E]">
                1-CLICK SHARE KIT
              </span>
              <p className="mt-1 text-[12.5px] font-bold text-[#111315]">
                초대 링크 · 단톡 공지 준비 완료
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-[#141618]/[0.09] bg-[#FCFCFB] px-2.5 py-2">
                <span className="truncate font-mono text-[11px] font-medium text-[#111315]">
                  backtoraw.kr/s/sunrise-5k
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-[7px] bg-[#111315] px-2 py-0.5 text-[10.5px] font-bold text-white">
                  <Copy className="h-2.5 w-2.5" />
                  복사
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE500]/80 px-2.5 py-1 text-[11px] font-bold text-[#191919]">
                <MessageCircle className="h-3 w-3" />
                카톡 공유
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#141618]/[0.1] bg-[#FCFCFB] px-2.5 py-1 text-[11px] font-bold text-[#111315]">
                단톡 복붙
              </span>
            </div>
          </div>

          <div className="col-span-5 flex items-center justify-center">
            <div className="relative flex h-[184px] w-[116px] flex-col justify-between overflow-hidden rounded-[16px] border border-[#141618]/[0.09] bg-gradient-to-br from-[#D6EFE3] via-[#FBF8F3] to-[#FADCC2] p-3 text-left shadow-[0_14px_30px_-16px_rgba(17,19,21,0.22)]">
              <div className="flex items-center justify-between">
                <span className="font-grotesk text-[9px] font-bold tracking-[0.06em] text-[#2B6B50]">
                  01 MOVE
                </span>
                <span className="rounded-full bg-white/75 px-1.5 py-0.5 font-grotesk text-[8.5px] font-bold text-[#111315]">
                  9:16
                </span>
              </div>

              <div>
                <p className="font-grotesk text-[9.5px] font-bold tracking-[0.04em] text-[#3A3F45]">
                  SAT 07:00
                </p>
                <p className="mt-1 font-display text-[13.5px] font-extrabold leading-[1.2] tracking-[-0.03em] text-[#111315] break-keep">
                  한강 선라이즈 5K
                </p>
                <p className="mt-1 inline-flex items-center gap-0.5 text-[9.5px] font-semibold text-[#4B5563]">
                  <MapPin className="h-2.5 w-2.5 text-[#3B7A5E]" />
                  반포한강공원
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-[#141618]/[0.08] pt-1.5">
                <span className="font-jakarta text-[8px] font-extrabold tracking-[0.08em] text-[#111315]">
                  BACK TO RAW
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#3B7A5E]" />
              </div>
            </div>
          </div>
        </div>
      );

    case "manage":
      return (
        <div className="w-full rounded-[16px] border border-[#141618]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-16px_rgba(17,19,21,0.14)] sm:p-4">
          <div className="flex items-center justify-between border-b border-[#141618]/[0.06] pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#111315]">
              <Users className="h-3.5 w-3.5 text-[#3B7A5E]" />
              참가자 운영 명단
            </span>
            <span className="font-grotesk text-[11px] font-bold text-[#2B6B50]">
              확정 18 / 20 · 수수료 0원
            </span>
          </div>

          <div className="mt-2 divide-y divide-[#141618]/[0.06]">
            <div className="flex items-center justify-between gap-2 py-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E6F4EC] text-[11px] font-bold text-[#236147]">
                  서
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-[#111315]">김서연</p>
                  <p className="text-[10.5px] font-medium text-[#6B7280]">
                    계좌·토스 송금 확인
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#3B7A5E]/10 px-2 py-0.5 text-[11px] font-bold text-[#2B6B50]">
                  입금확인 ✓
                </span>
                <p className="mt-0.5 text-[10px] font-semibold text-[#6B7280]">
                  수수료 0원
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 py-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F4F6] text-[11px] font-bold text-[#111315]">
                  도
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-[#111315]">박도윤</p>
                  <p className="text-[10.5px] font-medium text-[#6B7280]">
                    카카오 1초 신청
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#111315] px-2.5 py-0.5 text-[11px] font-bold text-white">
                확정
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FEF3E6] text-[11px] font-bold text-[#9A5B25]">
                  지
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-[#111315]">이지수</p>
                  <p className="text-[10.5px] font-medium text-[#6B7280]">
                    취소 발생 시 순번 반영
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#3B7A5E]/25 bg-[#F3FAF6] px-2.5 py-0.5 text-[11px] font-bold text-[#2B6B50]">
                대기 1번 → 자동 승격
              </span>
            </div>
          </div>
        </div>
      );

    case "alimtalk":
      return (
        <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[16px] border border-[#141618]/[0.08] bg-white shadow-[0_12px_30px_-16px_rgba(17,19,21,0.16)]">
          <div className="h-[4px] w-full bg-[#FEE500]" aria-hidden="true" />
          <div className="p-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FEE500] text-[#191919]">
                  <Bell className="h-3 w-3" strokeWidth={2.3} />
                </span>
                <span className="text-[11.5px] font-bold text-[#111315]">
                  카카오 알림톡
                </span>
              </div>
              <span className="font-grotesk text-[10.5px] font-semibold text-[#9CA3AF]">
                D-1 · 19:00
              </span>
            </div>

            <div className="mt-3 rounded-[12px] border border-[#141618]/[0.06] bg-[#FCFCFB] p-3">
              <p className="text-[13px] font-bold leading-snug text-[#111315] break-keep">
                [Back to Raw] 내일 07:00 반포한강공원 집결 안내
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5E646B]">
                달빛광장 수변무대 앞 집결 · 러닝화와 가벼운 바람막이를 준비해 주세요.
              </p>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[#3B7A5E]/10 px-2.5 py-1 text-[11.5px] font-bold text-[#2B6B50]">
                확정자 18명 발송 완료 ✓
              </span>
              <span className="text-[11px] font-semibold text-[#6B7280]">
                리마인더 자동
              </span>
            </div>
          </div>
        </div>
      );

    case "checkin":
      return (
        <div className="w-full rounded-[16px] border border-[#141618]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-16px_rgba(17,19,21,0.14)] sm:p-4">
          <div className="flex items-center gap-3.5">
            <div
              aria-hidden="true"
              className="grid h-[58px] w-[58px] shrink-0 grid-cols-7 gap-[2px] rounded-[11px] border border-[#141618]/[0.1] bg-[#FCFCFB] p-2"
            >
              {QR_MATRIX.map((cell, idx) => (
                <span
                  key={idx}
                  className={`rounded-[1px] ${
                    cell ? "bg-[#111315]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12px] font-bold text-[#111315]">
                  현장 출석
                </span>
                <span className="font-grotesk text-[12.5px] font-bold tabular-nums text-[#2B6B50]">
                  17 / 18명 (94%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECEFED]">
                <div className="h-full w-[94%] rounded-full bg-[#3B7A5E]" />
              </div>
              <p className="mt-1.5 text-[11px] font-medium text-[#6B7280]">
                QR 스캔 · 한 손 원터치 출석 체크
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-[#141618]/[0.06] pt-2.5">
            <div className="flex items-center justify-between rounded-[10px] bg-[#FCFCFB] px-3 py-1.5">
              <span className="text-[12px] font-bold text-[#111315]">
                김서연{" "}
                <span className="ml-1 font-grotesk text-[10.5px] font-medium text-[#6B7280]">
                  06:54
                </span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#3B7A5E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                출석 ✓
              </span>
            </div>

            <div className="flex items-center justify-between rounded-[10px] bg-[#FCFCFB] px-3 py-1.5">
              <span className="text-[12px] font-bold text-[#111315]">
                박도윤{" "}
                <span className="ml-1 font-grotesk text-[10.5px] font-medium text-[#6B7280]">
                  06:57
                </span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#3B7A5E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                출석 ✓
              </span>
            </div>
          </div>
        </div>
      );

    case "photos":
      return (
        <div className="w-full rounded-[16px] border border-[#141618]/[0.08] bg-white p-3.5 shadow-[0_10px_28px_-16px_rgba(17,19,21,0.14)] sm:p-4">
          <div className="flex items-center justify-between gap-2 pb-3">
            <div className="inline-flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-[#3B7A5E]" />
              <span className="text-[12px] font-bold text-[#111315]">
                한강 선라이즈 5K · 사진 24장
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#111315] px-2.5 py-1 text-[10.5px] font-bold text-white">
              <Download className="h-2.5 w-2.5" />
              원본 다운로드
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="flex h-[118px] flex-col justify-between rounded-[12px] border border-[#141618]/[0.06] bg-gradient-to-br from-[#D9EFE4] via-[#ECF7F1] to-[#F6FAF8] p-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#2B6B50]">
                <Sun className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-grotesk text-[10px] font-bold text-[#2B6B50]">
                  07:04 AM
                </p>
                <p className="text-[11px] font-bold text-[#111315]">워밍업</p>
              </div>
            </div>

            <div className="flex h-[118px] flex-col justify-between rounded-[12px] border border-[#141618]/[0.06] bg-gradient-to-br from-[#FCE5CF] via-[#FDF2E7] to-[#FAF8F4] p-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#9A5B25]">
                <Heart className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-grotesk text-[10px] font-bold text-[#9A5B25]">
                  GROUP
                </p>
                <p className="text-[11px] font-bold text-[#111315]">단체샷</p>
              </div>
            </div>

            <div className="flex h-[118px] flex-col justify-between rounded-[12px] border border-[#141618]/[0.06] bg-gradient-to-br from-[#E7EBE8] via-[#F2F4F2] to-[#E2F0E9] p-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-[#111315]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="font-grotesk text-[10px] font-bold text-[#3B7A5E]">
                  +21장
                </p>
                <p className="text-[11px] font-bold text-[#111315]">원본 앨범</p>
              </div>
            </div>
          </div>
        </div>
      );
  }
}

export function HomeOsStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (isHovered || isLocked) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % OS_STEPS.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [isHovered, isLocked]);

  const activeStep = OS_STEPS[activeIndex];

  return (
    <section
      aria-label="올인원 6단계 세션 운영 스테이지"
      className="relative z-10 mx-auto max-w-[1040px] px-4 sm:px-6"
    >
      {/* Top 1-Line Caption */}
      <div className="mb-3.5 flex items-center justify-between gap-2 px-1">
        <p className="text-[13px] font-semibold text-[#3A3F45] sm:text-[13.5px]">
          단 한 번의 생성으로 운영·관리·애프터까지 한 번에
        </p>
        <span className="hidden font-grotesk text-[12px] font-semibold tabular-nums text-[#3B7A5E] sm:inline">
          {activeStep.number} / 06
        </span>
      </div>

      {/* Frosted Architectural Frame */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="overflow-hidden rounded-[24px] border border-[#141618]/[0.08] bg-white/84 shadow-[0_24px_64px_-28px_rgba(17,19,21,0.14),0_2px_6px_rgba(17,19,21,0.03),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl sm:rounded-[28px]"
      >
        {/* Top 6-Step Hairline Rail (Zero Pill Boxes) */}
        <div
          data-testid="all-in-one-flow-bar"
          role="tablist"
          aria-label="세션 운영 6단계"
          className="grid grid-cols-3 border-b border-[#141618]/[0.07] sm:grid-cols-6 [&>button:nth-child(-n+3)]:border-b [&>button:nth-child(-n+3)]:border-[#141618]/[0.05] sm:[&>button:nth-child(-n+3)]:border-b-0"
        >
          {OS_STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`flow-step-${step.id}`}
                onClick={() => {
                  setActiveIndex(idx);
                  setIsLocked(true);
                }}
                onMouseEnter={() => {
                  if (!isLocked) {
                    setActiveIndex(idx);
                  }
                }}
                className="relative px-3 py-3 text-left transition-colors hover:bg-[#141618]/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#141618] sm:px-4 sm:py-3.5"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`font-grotesk text-[10.5px] font-bold tabular-nums transition-colors ${
                      isActive ? "text-[#3B7A5E]" : "text-[#9CA3AF]"
                    }`}
                  >
                    {step.number}
                  </span>
                  {isActive && (
                    <span
                      className="h-[5px] w-[5px] rounded-full bg-[#3B7A5E]"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span
                  className={`mt-0.5 block text-[12.5px] font-bold tracking-[-0.02em] transition-colors sm:text-[13.5px] ${
                    isActive
                      ? "text-[#111315]"
                      : "text-[#5E646B] hover:text-[#111315]"
                  }`}
                >
                  {step.label}
                </span>
                {isActive && (
                  <span
                    className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#3B7A5E] sm:inset-x-4"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Stage Content: Left Copy / Right Real Korean Wellness UI Miniature */}
        <div
          role="tabpanel"
          className="grid grid-cols-1 items-center gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8 lg:p-8"
        >
          <div
            key={`copy-${activeStep.id}`}
            className="stage-reveal text-left lg:col-span-5"
          >
            <p className="font-grotesk text-[11.5px] font-bold tracking-[0.06em] text-[#3B7A5E]">
              STEP {activeStep.number} · {activeStep.en}
            </p>
            <h2 className="mt-2 font-display text-[20px] font-bold leading-[1.25] tracking-[-0.035em] text-[#111315] break-keep sm:text-[23px]">
              {activeStep.title}
            </h2>
            <p
              data-testid="flow-dock-caption"
              className="mt-2.5 text-[14px] leading-relaxed text-[#4B5563] break-keep"
            >
              {activeStep.description}
            </p>
            <Link
              href="/new"
              className="group mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#111315] transition-colors hover:text-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] rounded-md"
            >
              <span>30초 만에 시작하기</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="flex min-h-[258px] items-center justify-center rounded-[18px] border border-[#141618]/[0.06] bg-[#F6F7F5]/85 p-3 sm:min-h-[264px] sm:p-4">
              <div key={activeStep.id} className="stage-reveal w-full">
                <StageArtifact stepId={activeStep.id} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
