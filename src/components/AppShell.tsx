"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Home, Plus, User, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { AuthForm } from "@/components/AuthForm";
import { BUSINESS_INFO } from "@/lib/business";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    isAuthenticated,
    currentUser,
    authModalOpen,
    authModalReason,
    authModalNextPath,
    openAuthModal,
    closeAuthModal,
    toast,
  } = useApp();

  const isHome = pathname === "/";
  const isExplore = pathname === "/explore";
  const isNew = pathname === "/new";
  const isMy = pathname === "/my" || pathname.startsWith("/manage");

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFCFB] text-[#141618]">
      {/* TOP PORCELAIN FROSTED GLASS HEADER */}
      <header
        className={`sticky top-0 z-40 border-b ${
          isHome
            ? "border-[#141618]/[0.05] bg-[#FCFCFB]/68 backdrop-blur-xl"
            : "border-[#141618]/[0.07] bg-[#FCFCFB]/75 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-[64px] max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Wordmark (Plus Jakarta Sans + 5px Eucalyptus Sage Round Dot) */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md font-jakarta text-[14.5px] font-extrabold uppercase tracking-[0.08em] text-[#141618] transition-colors hover:text-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
          >
            <span>BACK TO RAW</span>
            <span
              className="h-[5px] w-[5px] rounded-full bg-[#3B7A5E]"
              aria-hidden="true"
            />
          </Link>

          {/* Desktop 4 Restrained Controls */}
          <nav aria-label="주 메뉴" className="hidden sm:flex items-center gap-5">
            <Link
              href="/explore"
              className={`rounded-md text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                isExplore
                  ? "font-semibold text-[#141618]"
                  : "text-[#5E646B] hover:text-[#141618]"
              }`}
            >
              캘린더
            </Link>

            <Link
              href="/my"
              className={`rounded-md text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618] ${
                isMy
                  ? "font-semibold text-[#141618]"
                  : "text-[#5E646B] hover:text-[#141618]"
              }`}
            >
              내 공간
            </Link>

            {!isHome && (
              <Link
                href="/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#141618] px-[18px] text-[13px] font-semibold text-white transition-colors hover:bg-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
              >
                세션 만들기
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label={`${currentUser.displayName} 내 공간`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#141618]/[0.12] bg-white font-grotesk text-[11px] font-bold text-[#141618] transition-colors hover:border-[#141618] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className={
                  isHome
                    ? "inline-flex h-9 items-center rounded-md px-1 text-[13.5px] font-semibold text-[#141618] transition-colors hover:text-[#3B7A5E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
                    : "inline-flex h-9 items-center rounded-full border border-[#141618]/[0.12] bg-white/80 px-3.5 text-[13px] font-medium text-[#141618] transition-colors hover:border-[#141618]/35 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141618]"
                }
              >
                로그인
              </button>
            )}
          </nav>

          {/* Mobile Top Controls: Strictly Avatar or Login Only */}
          <div className="flex sm:hidden items-center">
            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label="내 공간"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#141618]/[0.12] bg-white font-grotesk text-[11px] font-bold text-[#141618]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className={
                  isHome
                    ? "inline-flex h-9 items-center rounded-md px-1 text-[13px] font-semibold text-[#141618] transition-colors hover:text-[#3B7A5E]"
                    : "inline-flex h-9 items-center rounded-full border border-[#141618]/[0.12] bg-white/85 px-3.5 text-[12.5px] font-medium text-[#141618]"
                }
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-[72px] sm:pb-0">{children}</main>

      {/* ULTRA-RESTRAINED SOFT PORCELAIN FOOTER */}
      <footer className="border-t border-[#141618]/[0.07] bg-[#F6F6F4] pb-24 pt-9 text-[#5E646B] sm:pb-10">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <div className="inline-flex items-center gap-1.5 font-jakarta text-[13px] font-extrabold uppercase tracking-[0.08em] text-[#141618]">
                <span>BACK TO RAW</span>
                <span
                  className="h-[5px] w-[5px] rounded-full bg-[#3B7A5E]"
                  aria-hidden="true"
                />
              </div>
              <span className="text-[12px] text-[#5E646B]">
                전국 웰니스 커뮤니티 OS
              </span>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium">
              <Link
                href="/new"
                className="font-semibold text-[#141618] transition-colors hover:text-[#3B7A5E]"
              >
                세션 만들기
              </Link>
              <Link href="/explore" className="transition-colors hover:text-[#141618]">
                캘린더
              </Link>
              <Link href="/terms" className="transition-colors hover:text-[#141618]">
                이용약관
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-[#141618]">
                개인정보처리방침
              </Link>
              <Link
                href="/refund-policy"
                className="transition-colors hover:text-[#141618]"
              >
                환불·취소 안내
              </Link>
            </div>
          </div>

          <div className="mt-6 border-t border-[#141618]/[0.06] pt-4 text-[11px] leading-relaxed text-[#8E949B] space-y-0.5">
            <p>
              상호명: {BUSINESS_INFO.name} | 대표자: {BUSINESS_INFO.owner} |
              사업자등록번호: {BUSINESS_INFO.regNo}
            </p>
            <p>
              주소: {BUSINESS_INFO.address} | 문의: {BUSINESS_INFO.supportEmail}
            </p>
            <p className="pt-1 font-mono text-[10.5px]">
              © {new Date().getFullYear()} BACK TO RAW. ALL RIGHTS RESERVED.
            </p>
          </div>
        </div>
      </footer>

      {/* MOBILE FIXED FLAT 4-TAB BOTTOM BAR */}
      <nav
        aria-label="모바일 하단 메뉴"
        data-testid="mobile-bottom-nav"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#141618]/[0.08] bg-white/90 backdrop-blur-md sm:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4">
          <Link
            href="/"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isHome ? "text-[#141618]" : "text-[#8E949B]"
            }`}
          >
            {isHome && (
              <span
                className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-[#3B7A5E]"
                aria-hidden="true"
              />
            )}
            <Home className="h-[18px] w-[18px]" strokeWidth={isHome ? 2.2 : 1.75} />
            <span>홈</span>
          </Link>

          <Link
            href="/explore"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isExplore ? "text-[#141618]" : "text-[#8E949B]"
            }`}
          >
            {isExplore && (
              <span
                className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-[#3B7A5E]"
                aria-hidden="true"
              />
            )}
            <Calendar className="h-[18px] w-[18px]" strokeWidth={isExplore ? 2.2 : 1.75} />
            <span>캘린더</span>
          </Link>

          <Link
            href="/new"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isNew ? "text-[#3B7A5E]" : "text-[#141618]"
            }`}
          >
            {isNew && (
              <span
                className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-[#3B7A5E]"
                aria-hidden="true"
              />
            )}
            <Plus className="h-[19px] w-[19px]" strokeWidth={2.2} />
            <span>만들기</span>
          </Link>

          <Link
            href="/my"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isMy ? "text-[#141618]" : "text-[#8E949B]"
            }`}
          >
            {isMy && (
              <span
                className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-[#3B7A5E]"
                aria-hidden="true"
              />
            )}
            <User className="h-[18px] w-[18px]" strokeWidth={isMy ? 2.2 : 1.75} />
            <span>내 공간</span>
          </Link>
        </div>
      </nav>

      {/* GLOBAL AUTH MODAL */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="로그인"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141618]/45 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-[20px] border border-[#141618]/[0.1] bg-white p-6 shadow-[0_24px_60px_-18px_rgba(20,22,24,0.2)]">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="로그인 창 닫기"
              className="absolute right-4 top-4 rounded-full border border-[#141618]/[0.08] p-1.5 text-[#5E646B] transition-colors hover:border-[#141618]/30 hover:text-[#141618]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <div className="inline-flex items-center gap-1.5 font-jakarta text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#141618]">
                <span>BACK TO RAW</span>
                <span
                  className="h-[5px] w-[5px] rounded-full bg-[#3B7A5E]"
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-2 font-display text-[20px] font-bold tracking-[-0.03em] text-[#141618]">
                카카오 1초 로그인
              </h2>
            </div>

            <AuthForm
              reason={authModalReason}
              nextPath={authModalNextPath}
              onSuccess={closeAuthModal}
            />
          </div>
        </div>
      )}

      {/* GLOBAL TOAST */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:bottom-6"
        >
          <div
            className={`flex items-center gap-2.5 rounded-full border px-5 py-3 text-[13px] font-semibold shadow-[0_14px_34px_-12px_rgba(20,22,24,0.28)] ${
              toast.tone === "error"
                ? "border-[#D94F2B]/40 bg-[#141618] text-white"
                : "border-white/12 bg-[#141618] text-white"
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                toast.tone === "error" ? "bg-[#D94F2B]" : "bg-[#3B7A5E]"
              }`}
              aria-hidden="true"
            />
            <span className="leading-snug break-keep">{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
