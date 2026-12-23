"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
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
    title: "성수 · 서울숲 선라이즈 7K 템포",
    date: "토 07:00 · 90분",
    place: "서울숲 가족마당 · 서울·성동",
    handle: "@raw_run_lab",
    price: "보증금 5,000원",
    poster: "/posters/run-club.jpg",
    attendees: ["HJ", "SY", "MJ", "JW", "DH"],
    count: 18,
    capacity: 20,
    kakaoCopy:
      "[러닝] 성수 선라이즈 7K\n토 07:00 · 서울숲 가족마당\n참여: backtoraw.kr/s/...",
  },
  {
    id: "restore",
    tab: "회복 · 마음",
    tag: "MIND · JEJU",
    title: "애월 선셋 브레스워크 & 사운드배스",
    date: "일 17:30 · 75분",
    place: "애월 오션 스튜디오 · 제주·제주시",
    handle: "@breath_jeju",
    price: "25,000원",
    poster: "/posters/wellness.jpg",
    attendees: ["YJ", "SR", "HN", "KM"],
    count: 11,
    capacity: 14,
    kakaoCopy:
      "[명상] 애월 선셋 사운드배스\n일 17:30 · 애월 오션 스튜디오\n참여: backtoraw.kr/s/...",
  },
  {
    id: "ritual",
    tab: "라이프 · 리추얼",
    tag: "RITUAL · BUSAN",
    title: "광안리 맨발 어싱 & 모닝 티",
    date: "토 08:00 · 80분",
    place: "광안리 수변공원 · 부산·수영",
    handle: "@ritual_busan",
    price: "무료",
    poster: "/posters/shoe-trial.jpg",
    attendees: ["SH", "EJ", "DW", "AR"],
    count: 14,
    capacity: 16,
    kakaoCopy:
      "[리추얼] 광안리 어싱 & 모닝 티\n토 08:00 · 광안리 수변공원\n참여: backtoraw.kr/s/...",
  },
];

export default function ProductHomePage() {
  const {
    hydrated,
    loadingLive,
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

  const showFeedSkeleton =
    !hydrated || (loadingLive && publicExploreSessions.length === 0);

  const handleCopyPreviewText = () => {
    navigator.clipboard?.writeText(activeScene.kakaoCopy);
    showToast("단톡방 요약 복사 완료", "dark");
  };

  return (
    <div className="bg-white">
      {/* HERO: RADICAL COPY ECONOMY */}
      <section className="border-b border-[#E6E5E0]">
        <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-[32px] font-extrabold leading-[1.15] tracking-[-0.035em] text-[#0E0F10] break-keep [text-wrap:balance] sm:text-[44px] lg:text-[50px]">
                본래의 에너지는 함께 움직이고, 숨 쉬고, 회복할 때 깨어난다.
              </h1>

              <p className="text-[15px] font-medium text-[#5A5D62] sm:text-[16px]">
                30초 세션 개설 · 수수료 0% · 카카오 1초 참여
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  href="/new"
                  data-testid="hero-create-session-cta"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-6 text-[14.5px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                >
                  <Plus className="h-4 w-4" />
                  세션 만들기
                </Link>

                <Link
                  href="/explore"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-5 text-[14px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] hover:bg-[#F5F4F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                >
                  둘러보기
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {isAuthenticated && myHostProfile && (
                <div>
                  <Link
                    href="/my?tab=host"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5A5D62] underline underline-offset-4 hover:text-[#E8451E]"
                  >
                    /@{myHostProfile.handle} 관리
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            {/* Right: Interactive Invite & Share Kit Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 sm:p-5">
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
                            {activeScene.count}/{activeScene.capacity}명
                          </span>
                        </div>
                        <span className="font-grotesk text-[12.5px] font-bold tabular-nums text-[#0E0F10]">
                          {activeScene.price}
                        </span>
                      </div>

                      <Link
                        href="/new"
                        className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#E8451E]"
                      >
                        이 초대장으로 세션 열기 →
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[6px] border border-[#E6E5E0] bg-white p-4">
                    <div className="grid grid-cols-2 gap-2 text-[12px]">
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Share2 className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-1.5 font-bold text-[#0E0F10]">9:16 포스터</p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <MessageSquare className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-1.5 font-bold text-[#0E0F10]">카카오 알림톡</p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Camera className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-1.5 font-bold text-[#0E0F10]">포토 앨범</p>
                      </div>
                      <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-3">
                        <Users className="h-4 w-4 text-[#0E0F10]" />
                        <p className="mt-1.5 font-bold text-[#0E0F10]">/@handle</p>
                      </div>
                    </div>

                    <div className="rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#5A5D62]">단톡 복사</span>
                        <button
                          type="button"
                          onClick={handleCopyPreviewText}
                          className="inline-flex items-center gap-1 rounded-[4px] border border-[#DCDAD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0E0F10] hover:border-[#0E0F10]"
                        >
                          <Copy className="h-3 w-3" />
                          복사
                        </button>
                      </div>
                      <p className="mt-1.5 whitespace-pre-line font-mono text-[11px] leading-relaxed text-[#0E0F10]">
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

      {/* SECTION 2: ULTRA-SLIM 3-COLUMN 1-LINE STRIP */}
      <section className="border-b border-[#E6E5E0] bg-[#F5F4F0]/55">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="grid grid-cols-1 divide-y divide-[#E6E5E0] md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="flex items-baseline gap-3 py-5 md:pr-6">
              <span className="font-mono text-[12px] font-bold text-[#E8451E]">01</span>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
                  30초 개설 · 공유
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#5A5D62]">
                  링크 · 9:16 포스터 · 단톡 복사
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-3 py-5 md:px-6">
              <span className="font-mono text-[12px] font-bold text-[#E8451E]">02</span>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
                  0% 정산 · 알림톡
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#5A5D62]">
                  계좌·송금 링크 · 원터치 출석
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-3 py-5 md:pl-6">
              <span className="font-mono text-[12px] font-bold text-[#E8451E]">03</span>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-extrabold text-[#0E0F10]">
                  포토 앨범 · /@handle
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#5A5D62]">
                  현장 사진 공유 · 캘린더 구독
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: NATIONWIDE PUBLIC SESSIONS FEED */}
      <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 flex items-baseline justify-between gap-3 border-b border-[#0E0F10] pb-4">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[#0E0F10] sm:text-[26px]">
            전국 공개 세션{" "}
            <span className="font-grotesk text-[17px] font-semibold tabular-nums text-[#8E9298]">
              {showFeedSkeleton ? "" : publicExploreSessions.length}
            </span>
          </h2>

          <Link
            href="/explore"
            data-testid="home-explore-all-link"
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0E0F10] transition-colors hover:text-[#E8451E]"
          >
            전체 보기 →
          </Link>
        </div>

        {showFeedSkeleton ? (
          <div
            data-testid="home-sessions-skeleton"
            className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] w-full rounded-[6px] bg-[#F5F4F0]" />
                <div className="h-3 w-2/3 rounded bg-[#F5F4F0]" />
                <div className="h-5 w-4/5 rounded bg-[#F5F4F0]" />
                <div className="h-3 w-1/2 rounded bg-[#F5F4F0]" />
              </div>
            ))}
          </div>
        ) : publicExploreSessions.length === 0 ? (
          <div className="rounded-[8px] border border-[#E6E5E0] bg-[#F5F4F0] px-6 py-12 text-center">
            <p className="text-[14px] font-bold text-[#0E0F10]">
              공개된 세션이 없습니다.
            </p>
            <Link
              href="/new"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-4 text-[13px] font-bold text-white hover:bg-[#E8451E]"
            >
              <Plus className="h-4 w-4" />
              첫 세션 열기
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
      </section>
    </div>
  );
}
