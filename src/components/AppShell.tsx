"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Users,
  Ticket,
  Plus,
  ChevronDown,
  Sparkles,
  Check,
  UserPlus,
  X,
  RotateCcw,
  Calendar,
  LogOut,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { AuthForm } from "./AuthForm";
import { BUSINESS_INFO } from "@/lib/business";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    isLiveMode,
    isAuthenticated,
    authModalOpen,
    authModalReason,
    openAuthModal,
    closeAuthModal,
    currentUser,
    users,
    myHostProfile,
    toast,
    switchUser,
    signOut,
    resetDemoData,
  } = useApp();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const isExplore =
    pathname === "/" ||
    pathname.startsWith("/sessions") ||
    pathname.startsWith("/s/");
  const isHosts =
    pathname.startsWith("/hosts") ||
    pathname.startsWith("/host/") ||
    pathname.startsWith("/@");
  const isMy = pathname.startsWith("/my");
  const isStudio = pathname.startsWith("/studio");

  const desktopNavItems = [
    { href: "/", label: "탐색", active: isExplore },
    { href: "/hosts", label: "크루 · 호스트", active: isHosts },
    { href: "/my", label: "내 일정", active: isMy },
  ];

  const mobileNavItems = [
    { href: "/", label: "탐색", icon: Compass, active: isExplore },
    { href: "/hosts", label: "크루", icon: Users, active: isHosts },
    { href: "/my", label: "내 일정", icon: Ticket, active: isMy },
    { href: "/studio/new", label: "개설", icon: Plus, active: pathname === "/studio/new" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0E0F10]">
      {/* Swiss Track Editorial Top Masthead Header */}
      <header className="sticky top-0 z-40 border-b border-[#E6E5E0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6">
          {/* Left: Solid Typographic Wordmark + Underline Nav */}
          <div className="flex h-full items-center gap-9">
            <Link
              href="/"
              translate="no"
              className="group inline-flex items-baseline gap-1.5 font-display text-[15px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] focus-visible:ring-offset-2 rounded-[4px]"
            >
              <span>BACK TO RAW</span>
              <span
                aria-hidden="true"
                className="inline-block h-[5px] w-[5px] bg-[#E8451E]"
              />
            </Link>

            <nav aria-label="주요 메뉴" className="hidden md:flex h-full items-center gap-6">
              {desktopNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex h-full items-center text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E0F10] ${
                    item.active
                      ? "font-bold text-[#0E0F10]"
                      : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0E0F10]"
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Clean Text Host Action + Sharp Login Button */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/studio"
              className={`rounded-[6px] px-2.5 py-1.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
                isStudio
                  ? "font-bold text-[#0E0F10] underline underline-offset-4"
                  : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              {myHostProfile ? "스튜디오" : "호스트 시작"}
            </Link>

            {isLiveMode && !isAuthenticated ? (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="rounded-[6px] bg-[#0E0F10] px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#E8451E] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] focus-visible:ring-offset-2"
              >
                로그인
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-[6px] border border-[#DCDAD3] bg-white py-1 pl-1.5 pr-2.5 text-left transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                  aria-label="계정 메뉴"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.displayName}
                      width={24}
                      height={24}
                      className="h-6 w-6 rounded-[4px] object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[10px] font-bold text-white"
                      style={{ backgroundColor: currentUser.avatarBg }}
                    >
                      {currentUser.avatarInitials}
                    </span>
                  )}
                  <span className="hidden sm:inline text-[12.5px] font-semibold text-[#0E0F10]">
                    {currentUser.displayName}
                  </span>
                  <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-[#8E9298]" />
                </button>

                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAccountMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-[8px] border border-[#DCDAD3] bg-white shadow-[0_12px_32px_-12px_rgba(14,15,16,0.18)]">
                      <div className="border-b border-[#E6E5E0] bg-[#F5F4F0] p-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#5A5D62]">
                            {isLiveMode ? "LIVE · SUPABASE" : "DEMO MODE"}
                          </span>
                          <span className="rounded-[4px] bg-white px-2 py-0.5 font-grotesk text-[11px] font-bold tabular-nums text-[#0E0F10] border border-[#E6E5E0]">
                            출석률 {currentUser.attendanceRate}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] font-bold text-[#0E0F10]">
                          {currentUser.displayName}
                        </p>
                        <p className="text-[12px] text-[#5A5D62]">{currentUser.email}</p>
                        {myHostProfile && (
                          <Link
                            href={`/@${myHostProfile.handle}`}
                            onClick={() => setAccountMenuOpen(false)}
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3 py-1.5 font-mono text-[11px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
                          >
                            /@{myHostProfile.handle}
                          </Link>
                        )}
                      </div>

                      {!isLiveMode && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-[#8E9298]">
                            역할 전환 (호스트 ↔ 참가자 테스트)
                          </p>
                          {users.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                switchUser(u.id);
                                setAccountMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                                u.id === currentUser.id
                                  ? "bg-[#F5F4F0] font-semibold"
                                  : "hover:bg-[#F5F4F0]/60"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[11px] font-bold text-white"
                                  style={{ backgroundColor: u.avatarBg }}
                                >
                                  {u.avatarInitials}
                                </span>
                                <div>
                                  <p className="text-[13px] leading-tight text-[#0E0F10]">
                                    {u.displayName}
                                  </p>
                                  <p className="text-[11px] text-[#5A5D62]">
                                    {u.ownedHostId ? "호스트 · 참가자" : "일반 참가자"}
                                  </p>
                                </div>
                              </div>
                              {u.id === currentUser.id && (
                                <Check aria-hidden="true" className="h-4 w-4 text-[#0E0F10]" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="border-t border-[#E6E5E0] p-2 space-y-0.5">
                        {isLiveMode ? (
                          <>
                            <Link
                              href="/my"
                              onClick={() => setAccountMenuOpen(false)}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[12.5px] font-medium text-[#0E0F10] hover:bg-[#F5F4F0]"
                            >
                              <Ticket aria-hidden="true" className="h-3.5 w-3.5 text-[#5A5D62]" />
                              내 일정 · 프로필 설정
                            </Link>
                            <Link
                              href="/studio"
                              onClick={() => setAccountMenuOpen(false)}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[12.5px] font-medium text-[#0E0F10] hover:bg-[#F5F4F0]"
                            >
                              <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#5A5D62]" />
                              호스트 스튜디오 열기
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setAccountMenuOpen(false);
                                void signOut();
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[12.5px] font-medium text-[#E8451E] hover:bg-[#F5F4F0]"
                            >
                              <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                              로그아웃
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setAccountMenuOpen(false);
                                openAuthModal();
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[12.5px] font-medium text-[#0E0F10] hover:bg-[#F5F4F0]"
                            >
                              <UserPlus aria-hidden="true" className="h-3.5 w-3.5 text-[#5A5D62]" />
                              5초 간편 가입 / 로그인
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                resetDemoData();
                                setAccountMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[12.5px] font-medium text-[#5A5D62] hover:bg-[#F5F4F0]"
                            >
                              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                              데모 데이터 초기화
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content (Clearance for Flat Full-Width Mobile Bar) */}
      <main className="flex-1 pb-24 md:pb-16">{children}</main>

      {/* Swiss Editorial Limestone Footer (Desktop + Compact Mobile Clearance) */}
      <footer className="border-t border-[#E6E5E0] bg-[#F5F4F0] pb-20 md:pb-0">
        <div className="mx-auto max-w-[1240px] px-4 py-7 sm:px-6 space-y-5 text-[12px] text-[#5A5D62]">
          <div className="flex flex-col gap-4 border-b border-[#E6E5E0] pb-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                translate="no"
                className="inline-flex items-baseline gap-1 font-display text-[13px] font-extrabold uppercase tracking-[0.06em] text-[#0E0F10]"
              >
                BACK TO RAW
                <span aria-hidden="true" className="inline-block h-[4px] w-[4px] bg-[#E8451E]" />
              </span>
              <span aria-hidden="true" className="text-[#DCDAD3]">
                /
              </span>
              <span>Return to Raw Energy</span>
              <span aria-hidden="true" className="hidden text-[#DCDAD3] sm:inline">
                /
              </span>
              <span className="hidden sm:inline">호스트 월 0원 스포츠 커뮤니티 OS</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold">
              <Link href="/terms" className="text-[#0E0F10] transition-colors hover:text-[#E8451E]">
                이용약관
              </Link>
              <Link href="/privacy" className="text-[#0E0F10] transition-colors hover:text-[#E8451E]">
                개인정보처리방침
              </Link>
              <Link href="/refund-policy" className="text-[#0E0F10] transition-colors hover:text-[#E8451E]">
                취소·환불 규정
              </Link>
              <Link href="/studio" className="text-[#5A5D62] transition-colors hover:text-[#0E0F10]">
                호스트 시작
              </Link>
              <Link href="/hosts" className="text-[#5A5D62] transition-colors hover:text-[#0E0F10]">
                크루 · 호스트
              </Link>
            </div>
          </div>

          <div className="space-y-1.5 text-[11px] leading-relaxed text-[#8E9298]">
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              <span>
                <strong className="font-semibold text-[#5A5D62]">상호명:</strong>{" "}
                {BUSINESS_INFO.name} (서비스명: {BUSINESS_INFO.serviceName})
              </span>
              <span>
                <strong className="font-semibold text-[#5A5D62]">대표:</strong>{" "}
                {BUSINESS_INFO.owner}
              </span>
              <span className="tabular-nums">
                <strong className="font-semibold text-[#5A5D62]">사업자등록번호:</strong>{" "}
                {BUSINESS_INFO.regNo}
              </span>
              <span className="tabular-nums">
                <strong className="font-semibold text-[#5A5D62]">통신판매업신고:</strong>{" "}
                {BUSINESS_INFO.ecommerceNo}
              </span>
            </p>
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              <span>
                <strong className="font-semibold text-[#5A5D62]">사업장 소재지:</strong>{" "}
                {BUSINESS_INFO.address}
              </span>
              <span>
                <strong className="font-semibold text-[#5A5D62]">고객센터:</strong>{" "}
                {BUSINESS_INFO.supportEmail}
                {BUSINESS_INFO.supportPhone ? ` · ${BUSINESS_INFO.supportPhone}` : ""}
              </span>
            </p>
            <p className="pt-1 text-[10.5px] text-[#8E9298] break-keep">
              {BUSINESS_INFO.name}({BUSINESS_INFO.serviceName})는 통신판매중개자이며 통신판매의 당사자가 아닙니다. 개별 스포츠·아웃도어 세션의 기획, 진행, 현장 안전 및 환불 의무에 관한 책임은 각 호스트에게 있습니다.
            </p>
          </div>
        </div>
      </footer>

      {/* Solid Full-Width Flat Mobile Bottom Bar (Zero Floating Pill Dock) */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#E6E5E0] bg-white/96 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {mobileNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 py-2 text-[11px] transition-colors ${
              item.active
                ? "font-bold text-[#0E0F10]"
                : "font-medium text-[#8E9298] hover:text-[#0E0F10]"
            }`}
          >
            {item.active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-4 top-0 h-[2px] bg-[#E8451E]"
              />
            )}
            <item.icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Real Supabase Auth Modal */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="로그인 / 시작하기"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs overscroll-contain"
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[8px] border border-[#DCDAD3] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E6E5E0] px-6 py-5">
              <div>
                <div
                  translate="no"
                  className="inline-flex items-baseline gap-1 font-display text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#0E0F10]"
                >
                  <span>BACK TO RAW</span>
                  <span aria-hidden="true" className="inline-block h-[4px] w-[4px] bg-[#E8451E]" />
                </div>
                <h3 className="mt-1 font-display text-[19px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
                  로그인 / 5초 시작하기
                </h3>
              </div>
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="닫기"
                className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              <AuthForm
                initialTab="signin"
                reason={authModalReason}
                nextPath={pathname}
                onSuccess={closeAuthModal}
              />
            </div>
          </div>
        </div>
      )}

      {/* Clean Architectural Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          <div
            className={`flex items-center gap-2.5 rounded-[6px] border px-4 py-3 text-[13px] font-medium shadow-lg ${
              toast.tone === "error"
                ? "border-[#E8451E] bg-[#E8451E] text-white"
                : "border-[#0E0F10] bg-[#0E0F10] text-white"
            }`}
          >
            <Calendar aria-hidden="true" className="h-4 w-4 shrink-0 opacity-80" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
