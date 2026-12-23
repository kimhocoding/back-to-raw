"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  Copy,
  MapPin,
  MessageSquare,
  Plus,
  Share2,
  Users,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { EditorialSessionCard } from "@/components/EditorialSessionCard";
import { getEffectiveSessionStart, isPastSingleSession } from "@/lib/format";

const PREVIEW_SCENES = [
  {
    id: "move",
    tab: "움직임",
    tag: "RUN · SEOUL",
    title: "성수 · 서울숲 선라이즈 7K 템포 & 모빌리티",
    date: "토 07:00 · 90분",
    place: "서울숲 가족마당 · 서울·성동",
    host: "RAW RUN LAB",
    handle: "@raw_run_lab",
    price: "보증금 5,000원",
    feeNote: "추가 수수료 0원 · 토스 송금 링크",
    poster: "/posters/run-club.jpg",
    attendees: ["HJ", "SY", "MJ", "JW", "DH"],
    count: 18,
    capacity: 20,
    kakaoCopy: "[러닝] 성수 선라이즈 7K\n토 07:00 · 서울숲 가족마당\n참여(카카오 1초): backtoraw.kr/s/...",
  },
  {
    id: "restore",
    tab: "회복 · 마음",
    tag: "MIND · JEJU",
    title: "애월 선셋 브레스워크 & 싱잉볼 사운드배스",
    date: "일 17:30 · 75분",
    place: "애월 오션 스튜디오 · 제주·제주시",
    host: "BREATH JEJU",
    handle: "@breath_jeju",
    price: "25,000원",
    feeNote: "추가 수수료 0원 · 호스트 직접 정산",
    poster: "/posters/wellness.jpg",
    attendees: ["YJ", "SR", "HN", "KM"],
    count: 11,
    capacity: 14,
    kakaoCopy: "[명상·호흡] 애월 선셋 사운드배스\n일 17:30 · 애월 오션 스튜디오\n참여(카카오 1초): backtoraw.kr/s/...",
  },
  {
    id: "ritual",
    tab: "라이프 · 리추얼",
    tag: "RITUAL · BUSAN",
    title: "광안리 해변 맨발 어싱 & 모닝 말차 티 세레모니",
    date: "토 08:00 · 80분",
    place: "광안리 수변공원 · 부산·수영",
    host: "MORNING RITUAL BUSAN",
    handle: "@ritual_busan",
    price: "무료",
    feeNote: "카카오 1초 RSVP · 면책 동의 OFF",
    poster: "/posters/shoe-trial.jpg",
    attendees: ["SH", "EJ", "DW", "AR"],
    count: 14,
    capacity: 16,
    kakaoCopy: "[리추얼] 광안리 어싱 & 모닝 티\n토 08:00 · 광안리 수변공원\n참여(카카오 1초): backtoraw.kr/s/...",
  },
];

export default function ProductHomePage() {
  const {
    sessions,
    myHostProfile,
    isAuthenticated,
    getHostById,
    getSessionCounts,
    showToast,
  } = useApp();

  const [sceneIdx, setSceneIdx] = useState(0);
  const [previewMode, setPreviewMode] = useState<"invite" | "kit">("invite");
  const [nowMs] = useState(() => Date.now());
  const activeScene = PREVIEW_SCENES[sceneIdx];

  const publicExploreSessions = useMemo(() => {
    const visible = sessions.filter(
      (s) =>
        s.status === "open" &&
        s.visibility !== "members_only" &&
        s.isPublicExplore !== false
    );
    const upcoming = visible
      .filter((s) => !isPastSingleSession(s, nowMs))
      .sort((a, b) =>
        getEffectiveSessionStart(a, nowMs).localeCompare(
          getEffectiveSessionStart(b, nowMs)
        )
      );
    const recentPast = visible
      .filter((s) => isPastSingleSession(s, nowMs))
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    return [...upcoming, ...recentPast];
  }, [sessions, nowMs]);

  const handleCopyPreviewText = () => {
    navigator.clipboard?.writeText(activeScene.kakaoCopy);
    showToast("단톡방 공지 요약 텍스트를 복사했습니다.", "dark");
  };

  return (
    <div className="bg-white">
      {/* SECTION 1: HOST-FIRST EDITORIAL HERO */}
      <section className="border-b border-[#E6E5E0]">
        <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy & Primary Host CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
                <span className="h-[6px] w-[6px] bg-[#E8451E]" aria-hidden="true" />
                <span>WELLNESS COMMUNITY OS · NATIONWIDE</span>
              </div>

              <h1 className="font-display text-[32px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#0E0F10] break-keep [text-wrap:balance] sm:text-[44px] lg:text-[48px]">
                본래의 에너지는 함께 움직이고, 숨 쉬고, 회복할 때 깨어난다.
              </h1>

              <p className="max-w-xl text-[15px] leading-[1.68] text-[#5A5D62] break-keep sm:text-[16px]">
                러닝·트레일·요가·명상·리커버리·티 세레모니까지.
                전국 어느 도시에서나 <strong className="font-bold text-[#0E0F10]">30초 만에 세션을 열고</strong>,
                카카오 1초 신청·알림톡·0% 직접 정산·공유 포토 앨범으로 커뮤니티를 운영하세요.
              </p>

              {/* Primary CTA + Secondary Link */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/new"
                  data-testid="hero-create-session-cta"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] px-6 text-[14.5px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                >
                  <Plus className="h-4 w-4" />
                  30초 만에 무료로 세션 열기
                </Link>

                <Link
                  href="/explore"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-5 text-[14px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] hover:bg-[#F5F4F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                >
                  전국 캘린더 보기
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {isAuthenticated && myHostProfile && (
                <div className="pt-1">
                  <Link
                    href="/my?tab=host"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5A5D62] underline underline-offset-4 transition-colors hover:text-[#E8451E]"
                  >
                    호스트 공간 바로가기 (/@{myHostProfile.handle})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              {/* Crisp Swiss Numbers Strip */}
              <div className="grid grid-cols-3 gap-4 border-t border-[#E6E5E0] pt-6">
                <div>
                  <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
                    30초
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5A5D62]">필수 5항목 개설</p>
                </div>
                <div>
                  <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
                    0%
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5A5D62]">결제·송금 수수료</p>
                </div>
                <div>
                  <p className="font-grotesk text-[22px] font-bold tabular-nums tracking-[-0.03em] text-[#0E0F10]">
                    1초
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#5A5D62]">카카오 RSVP · 알림톡</p>
                </div>
              </div>
            </div>

            {/* Right: Interactive Live Invite & Share Kit Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 sm:p-5">
                {/* Interactive Spectrum Switcher + Mode Toggle */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {PREVIEW_SCENES.map((scene, idx) => (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => setSceneIdx(idx)}
                        className={`rounded-[4px] px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                          sceneIdx === idx
                            ? "bg-[#0E0F10] text-white"
                            : "bg-white text-[#5A5D62] border border-[#DCDAD3] hover:text-[#0E0F10]"
                        }`}
                      >
                        {scene.tab}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex rounded-[4px] border border-[#DCDAD3] bg-white p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("invite")}
                      className={`rounded-[3px] px-2 py-0.5 transition-colors ${
                        previewMode === "invite"
                          ? "bg-[#0E0F10] text-white"
                          : "text-[#5A5D62]"
                      }`}
                    >
                      초대장
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("kit")}
                      className={`rounded-[3px] px-2 py-0.5 transition-colors ${
                        previewMode === "kit"
                          ? "bg-[#0E0F10] text-white"
                          : "text-[#5A5D62]"
                      }`}
                    >
                      공유 키트
                    </button>
                  </div>
                </div>

                {/* Preview Canvas */}
                {previewMode === "invite" ? (
                  <div className="overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-white">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F4F0]">
                      <img
                        src={activeScene.poster}
                        alt={activeScene.title}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="space-y-3 p-4">
                      <div className="flex items-center justify-between font-mono text-[10.5px] text-[#5A5D62]">
                        <span>{activeScene.tag}</span>
                        <span>{activeScene.handle}</span>
                      </div>

                      <h2 className="font-display text-[17px] font-extrabold leading-snug tracking-[-0.025em] text-[#0E0F10] break-keep">
                        {activeScene.title}
                      </h2>

                      <div className="space-y-1 text-[12px] text-[#5A5D62] tabular-nums">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#8E9298]" />
                          {activeScene.date}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#8E9298]" />
                          {activeScene.place}
                        </p>
                      </div>

                      {/* Attendees Social Proof Row */}
                      <div className="flex items-center justify-between border-t border-[#E6E5E0] pt-3">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-1.5">
                            {activeScene.attendees.map((init) => (
                              <span
                                key={init}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-white bg-[#0E0F10] font-grotesk text-[9.5px] font-bold text-white"
                              >
                                {init}
                              </span>
                            ))}
                          </div>
                          <span className="text-[11.5px] font-semibold tabular-nums text-[#5A5D62]">
                            {activeScene.count}/{activeScene.capacity}명 함께 참여
                          </span>
                        </div>
                        <span className="font-grotesk text-[12.5px] font-bold tabular-nums text-[#0E0F10]">
                          {activeScene.price}
                        </span>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <Link
                          href="/new"
                          className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#FEE500] py-2.5 text-[13px] font-bold text-[#191919] transition-colors hover:bg-[#F5DC00]"
                        >
                          카카오로 1초 참여하기
                        </Link>
                        <p className="text-center text-[11px] text-[#8E9298]">
                          {activeScene.feeNote}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[6px] border border-[#E6E5E0] bg-white p-4">
                    <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-2.5">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#0E0F10]">
                        1초 바이럴 공유 키트
                      </span>
                      <span className="text-[11px] text-[#E8451E] font-semibold">
                        발행 즉시 자동 생성
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[12px]">
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Share2 className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-2 font-bold text-[#0E0F10]">인스타 9:16 포스터</p>
                        <p className="mt-0.5 text-[11px] text-[#5A5D62]">
                          Light/Dark PNG 즉시 저장
                        </p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <MessageSquare className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-2 font-bold text-[#0E0F10]">카카오 알림톡 Blast</p>
                        <p className="mt-0.5 text-[11px] text-[#5A5D62]">
                          확정·입금·D-1 원클릭 공지
                        </p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Camera className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-2 font-bold text-[#0E0F10]">세션 공유 포토 앨범</p>
                        <p className="mt-0.5 text-[11px] text-[#5A5D62]">
                          단체사진 업로드·원본 저장
                        </p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Users className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-2 font-bold text-[#0E0F10]">/@handle 캘린더</p>
                        <p className="mt-0.5 text-[11px] text-[#5A5D62]">
                          인스타 바이오 영구 링크
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#5A5D62]">
                          단톡방 복붙용 요약
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyPreviewText}
                          className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                        >
                          <Copy className="h-3 w-3" />
                          복사 테스트
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-line font-mono text-[11px] leading-relaxed text-[#0E0F10]">
                        {activeScene.kakaoCopy}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 3 HOST VALUE BLOCKS (CLEAN 1PX HAIRLINES, ZERO NESTED BOXES) */}
      <section className="border-b border-[#E6E5E0] bg-[#F5F4F0]/55">
        <div className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
                HOST WORKFLOW · SINGLE-PLAYER UTILITY
              </p>
              <h2 className="mt-1.5 font-display text-[24px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep sm:text-[28px]">
                구글폼·엑셀·단톡방 정리를 링크 하나로 끝냅니다
              </h2>
            </div>
            <Link
              href="/new"
              className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0E0F10] hover:text-[#E8451E]"
            >
              지금 바로 만들기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#E6E5E0] border-y border-[#E6E5E0] md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="py-6 md:pr-8">
              <p className="font-mono text-[12px] font-bold text-[#E8451E]">01</p>
              <h3 className="mt-2.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
                30초 생성 &amp; 1초 공유 키트
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                제목·일시·장소·정원·참가비 5항목만 입력하면 에디토리얼 초대장이 즉시 완성됩니다.
                발행과 동시에 인스타 스토리 9:16 포스터와 단톡방 공지 텍스트를 1탭으로 뽑아 쓰세요.
              </p>
              <ul className="mt-4 space-y-1.5 text-[12px] font-medium text-[#0E0F10]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  전국 모든 시·군·구 카카오 장소 검색 자동 핀
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  지난 세션 1클릭 복제 · 모듈형 토글(승인/면책/공개)
                </li>
              </ul>
            </div>

            <div className="py-6 md:px-8">
              <p className="font-mono text-[12px] font-bold text-[#E8451E]">02</p>
              <h3 className="mt-2.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
                카카오 알림톡 &amp; 0% 송금 원터치 운영
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                참가비·보증금 수수료는 0원입니다. 계좌번호와 토스·카카오페이 송금 링크를 한 번만 저장해
                재사용하고, 입금 확인부터 현장 출석·카카오 알림톡 공지까지 1화면에서 처리합니다.
              </p>
              <ul className="mt-4 space-y-1.5 text-[12px] font-medium text-[#0E0F10]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  확정·입금대기·대기승격·D-1 리마인더 알림톡 연동
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  대기자 자동 승격 · 확정자 전용 상세 집결지 보호
                </li>
              </ul>
            </div>

            <div className="py-6 md:pl-8">
              <p className="font-mono text-[12px] font-bold text-[#E8451E]">03</p>
              <h3 className="mt-2.5 font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
                세션 포토 앨범 &amp; /@handle 구독 캘린더
              </h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#5A5D62] break-keep">
                세션 후 카톡방에서 흩어지던 단체사진을 공유 포토 앨범에 모아 원본으로 저장하세요.
                모든 일정과 사진은 호스트 전용 <code className="font-mono text-[12px]">/@handle</code> 캘린더에
                자동 아카이빙됩니다.
              </p>
              <ul className="mt-4 space-y-1.5 text-[12px] font-medium text-[#0E0F10]">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  호스트·확정 참여자 현장 사진 업로드 &amp; 원본 저장
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#E8451E]" />
                  인스타 바이오 링크 1개로 캘린더 구독·단골 관리
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: NATIONWIDE PUBLIC SESSIONS FEED */}
      <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-[#0E0F10] pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
              PUBLIC SESSIONS · NATIONWIDE
            </p>
            <h2 className="mt-1 font-display text-[24px] font-extrabold tracking-[-0.03em] text-[#0E0F10] sm:text-[28px]">
              전국 공개 웰니스 세션{" "}
              <span className="font-grotesk text-[18px] font-semibold tabular-nums text-[#8E9298]">
                {publicExploreSessions.length}
              </span>
            </h2>
          </div>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#0E0F10] transition-colors hover:text-[#E8451E]"
          >
            전체 캘린더 보기
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {publicExploreSessions.length === 0 ? (
          <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-14 text-center">
            <p className="font-display text-[18px] font-bold text-[#0E0F10]">
              지금 공개된 전국 웰니스 세션이 준비 중입니다
            </p>
            <p className="mt-1.5 text-[13.5px] text-[#5A5D62]">
              우리 동네 러닝·요가·명상·리커버리 모임의 첫 호스트가 되어보세요.
            </p>
            <Link
              href="/new"
              className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
            >
              <Plus className="h-4 w-4" />
              30초 만에 첫 세션 열기
            </Link>
          </div>
        ) : (
          <div
            data-testid="home-public-sessions-grid"
            className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3"
          >
            {publicExploreSessions.map((session) => {
              const host = getHostById(session.hostId);
              const counts = getSessionCounts(session.id);
              return (
                <EditorialSessionCard
                  key={session.id}
                  session={session}
                  host={host}
                  confirmedCount={counts.confirmed}
                  spotsLeft={counts.spotsLeft}
                />
              );
            })}
          </div>
        )}

        {/* Bottom Restrained Viral Host Hook */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#E6E5E0] pt-8 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-[18px] font-extrabold tracking-[-0.025em] text-[#0E0F10] break-keep">
              전국 어디서나, 나만의 웰니스 커뮤니티를 시작하세요
            </p>
            <p className="mt-1 text-[13px] text-[#5A5D62]">
              평생 무료 개설 · 호스트 결제 수수료 0% · 카카오 1초 신청 · 공유 포토 앨범
            </p>
          </div>
          <Link
            href="/new"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            <Plus className="h-4 w-4" />
            세션 만들기
          </Link>
        </div>
      </section>
    </div>
  );
}
