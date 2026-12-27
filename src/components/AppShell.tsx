"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Calendar, Home, Plus, User, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { AuthForm } from "@/components/AuthForm";
import {
  RawPebbleCharacter,
  RawPebbleLogoMark,
} from "@/components/RawPebbleCharacter";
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
  const isPricing = pathname === "/pricing";
  const isPartner = pathname === "/partner";
  const isNew = pathname === "/new";
  const isMy = pathname === "/my" || pathname.startsWith("/manage");
  const isStaffCheckin = pathname.startsWith("/checkin/");

  useEffect(() => {
    if (!authModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (isStaffCheckin) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="flex min-h-screen flex-col bg-[#FAFBF9] text-[#121F18]">
          <main className="flex-1">{children}</main>

          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
            >
              <div
                className={`flex items-center gap-2.5 rounded-full border bg-[#121F18] px-5 py-3 text-[13px] font-semibold text-[#FAFBF9] shadow-[0_14px_34px_-12px_rgba(18,31,24,0.3)] ${
                  toast.tone === "error"
                    ? "border-[#B84A32]/50"
                    : "border-[#2D6A4F]/40"
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    toast.tone === "error" ? "bg-[#B84A32]" : "bg-[#2D6A4F]"
                  }`}
                  aria-hidden="true"
                />
                <span className="leading-snug break-keep">{toast.text}</span>
              </div>
            </div>
          )}
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#FAFBF9] text-[#121F18]">
        {/* DEEP PINE WARM PORCELAIN HEADER */}
        <header className="sticky top-0 z-40 border-b border-[#121F18]/[0.06] bg-[#FAFBF9]/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[64px] max-w-[1140px] items-center justify-between gap-3 px-4 sm:px-7">
            {/* Brand Wordmark + Raw Pebble Logo Mark */}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full font-jakarta text-[14px] font-extrabold uppercase tracking-[0.08em] text-[#121F18] transition-colors hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
            >
              <RawPebbleLogoMark size={26} className="shrink-0" />
              <span>BACK TO RAW</span>
            </Link>

            {/* Desktop Navigation */}
            <nav aria-label="주 메뉴" className="hidden items-center gap-6 sm:flex">
              <Link
                href="/explore"
                className={`rounded-md text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  isExplore
                    ? "text-[#1B4332]"
                    : "text-[#53635A] hover:text-[#1B4332]"
                }`}
              >
                캘린더
              </Link>

              <Link
                href="/pricing"
                className={`rounded-md text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  isPricing
                    ? "text-[#1B4332]"
                    : "text-[#53635A] hover:text-[#1B4332]"
                }`}
              >
                요금제
              </Link>

              <Link
                href="/partner"
                className={`rounded-md text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  isPartner
                    ? "text-[#1B4332]"
                    : "text-[#53635A] hover:text-[#1B4332]"
                }`}
              >
                브랜드 협업
              </Link>

              <Link
                href="/my"
                className={`rounded-md text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
                  isMy ? "text-[#1B4332]" : "text-[#53635A] hover:text-[#1B4332]"
                }`}
              >
                내 공간
              </Link>

              {!isHome && (
                <Link
                  href="/new"
                  className="btn-pine-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M8 3.2V12.8M3.2 8H12.8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>세션 만들기</span>
                </Link>
              )}

              {isAuthenticated ? (
                <Link
                  href="/my"
                  aria-label={`${currentUser.displayName} 내 공간`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1B4332]/15 bg-[#EEF4F0] font-grotesk text-[11px] font-bold text-[#1B4332] transition-colors hover:border-[#1B4332]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                >
                  {currentUser.avatarInitials || "BR"}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                  className="inline-flex items-center rounded-full border border-[#121F18]/[0.10] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#121F18] shadow-[0_4px_12px_-6px_rgba(18,31,24,0.08)] transition-colors hover:border-[#1B4332]/30 hover:text-[#1B4332] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                >
                  로그인
                </button>
              )}
            </nav>

            {/* Mobile Top Controls */}
            <div className="flex items-center gap-2.5 sm:hidden">
              <Link
                href="/pricing"
                data-testid="mobile-header-pricing-link"
                className={`rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  isPricing
                    ? "bg-[#EEF4F0] text-[#1B4332]"
                    : "text-[#53635A] hover:text-[#1B4332]"
                }`}
              >
                요금제
              </Link>
              {isAuthenticated ? (
                <Link
                  href="/my"
                  aria-label="내 공간"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1B4332]/15 bg-[#EEF4F0] font-grotesk text-[11px] font-bold text-[#1B4332]"
                >
                  {currentUser.avatarInitials || "BR"}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                  className="inline-flex items-center rounded-full border border-[#121F18]/[0.10] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#121F18] shadow-[0_4px_12px_-6px_rgba(18,31,24,0.08)]"
                >
                  로그인
                </button>
              )}
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="flex-1 pb-[72px] sm:pb-0">{children}</main>

        {/* REFINED PINE MIST FOOTER */}
        <footer className="border-t border-[#121F18]/[0.07] bg-[#F3F5F2] pb-24 pt-10 text-[#53635A] sm:pb-10">
          <div className="mx-auto max-w-[1140px] px-4 sm:px-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <div className="inline-flex items-center gap-2 font-jakarta text-[13px] font-extrabold uppercase tracking-[0.08em] text-[#121F18]">
                  <RawPebbleLogoMark size={22} className="shrink-0" />
                  <span>BACK TO RAW</span>
                </div>
                <span className="text-[12px] text-[#53635A]">
                  전국 웰니스 커뮤니티 OS
                </span>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium">
                <Link
                  href="/new"
                  className="font-semibold text-[#1B4332] transition-opacity hover:opacity-75"
                >
                  세션 만들기
                </Link>
                <Link href="/explore" className="transition-colors hover:text-[#121F18]">
                  캘린더
                </Link>
                <Link href="/pricing" className="transition-colors hover:text-[#121F18]">
                  요금제
                </Link>
                <Link href="/partner" className="transition-colors hover:text-[#121F18]">
                  브랜드 협업
                </Link>
                <Link href="/terms" className="transition-colors hover:text-[#121F18]">
                  이용약관
                </Link>
                <Link href="/privacy" className="transition-colors hover:text-[#121F18]">
                  개인정보처리방침
                </Link>
                <Link
                  href="/refund-policy"
                  className="transition-colors hover:text-[#121F18]"
                >
                  환불·취소 안내
                </Link>
              </div>
            </div>

            <div className="mt-6 space-y-1 border-t border-[#121F18]/[0.06] pt-4 text-[11px] leading-relaxed text-[#8B9B92]">
              <p>
                상호명: {BUSINESS_INFO.name} | 대표자: {BUSINESS_INFO.owner} | 사업자등록번호: {BUSINESS_INFO.regNo} | 통신판매업신고번호: {BUSINESS_INFO.ecommerceNo}
              </p>
              <p>
                사업장 주소: {BUSINESS_INFO.address} | 이메일: {BUSINESS_INFO.supportEmail}
                {BUSINESS_INFO.supportPhone ? ` | 고객센터: ${BUSINESS_INFO.supportPhone}` : ""}
                {" | "}호스팅 서비스 제공자: Vercel Inc.
              </p>
              <p className="pt-1 font-mono text-[10.5px]">
                © {new Date().getFullYear()} BACK TO RAW. ALL RIGHTS RESERVED.
              </p>
            </div>
          </div>
        </footer>

        {/* MOBILE FIXED 4-TAB BOTTOM BAR */}
        <nav
          aria-label="모바일 하단 메뉴"
          data-testid="mobile-bottom-nav"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#121F18]/[0.07] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden"
        >
          <div className="grid grid-cols-4">
            <Link
              href="/"
              className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isHome ? "text-[#1B4332]" : "text-[#8B9B92]"
              }`}
            >
              {isHome && (
                <span
                  className="absolute top-0 h-[2.5px] w-5 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
              )}
              <Home className="h-[18px] w-[18px]" strokeWidth={isHome ? 2.1 : 1.75} />
              <span>홈</span>
            </Link>

            <Link
              href="/explore"
              className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isExplore ? "text-[#1B4332]" : "text-[#8B9B92]"
              }`}
            >
              {isExplore && (
                <span
                  className="absolute top-0 h-[2.5px] w-5 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
              )}
              <Calendar
                className="h-[18px] w-[18px]"
                strokeWidth={isExplore ? 2.1 : 1.75}
              />
              <span>캘린더</span>
            </Link>

            <Link
              href="/new"
              className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isNew ? "text-[#1B4332]" : "text-[#53635A]"
              }`}
            >
              {isNew && (
                <span
                  className="absolute top-0 h-[2.5px] w-5 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
              )}
              <Plus className="h-[19px] w-[19px]" strokeWidth={2.1} />
              <span>만들기</span>
            </Link>

            <Link
              href="/my"
              className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isMy ? "text-[#1B4332]" : "text-[#8B9B92]"
              }`}
            >
              {isMy && (
                <span
                  className="absolute top-0 h-[2.5px] w-5 rounded-full bg-[#1B4332]"
                  aria-hidden="true"
                />
              )}
              <User className="h-[18px] w-[18px]" strokeWidth={isMy ? 2.1 : 1.75} />
              <span>내 공간</span>
            </Link>
          </div>
        </nav>

        {/* GLOBAL AUTH MODAL */}
        {authModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="카카오로 1초 시작하기"
            data-testid="global-auth-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeAuthModal();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/45 p-4 backdrop-blur-sm"
          >
            <div
              data-testid="global-auth-modal"
              className="relative w-full max-w-[400px] rounded-[26px] border border-[#121F18]/[0.08] bg-white px-6 py-7 shadow-[0_28px_70px_-22px_rgba(18,31,24,0.28)] sm:px-7 sm:py-8"
            >
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="로그인 창 닫기"
                data-testid="global-auth-modal-close"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-white text-[#53635A] transition-colors hover:border-[#1B4332]/25 hover:text-[#121F18]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-5 flex flex-col items-center text-center">
                <RawPebbleCharacter variant="default" size={52} interactive />
                <h2 className="mt-2 font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#121F18]">
                  카카오로 1초 시작하기
                </h2>
              </div>

              <AuthForm
                variant="modal"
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
              className={`flex items-center gap-2.5 rounded-full border bg-[#121F18] px-5 py-3 text-[13px] font-semibold text-[#FAFBF9] shadow-[0_14px_34px_-12px_rgba(18,31,24,0.3)] ${
                toast.tone === "error"
                  ? "border-[#B84A32]/50"
                  : "border-[#2D6A4F]/40"
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  toast.tone === "error" ? "bg-[#B84A32]" : "bg-[#2D6A4F]"
                }`}
                aria-hidden="true"
              />
              <span className="leading-snug break-keep">{toast.text}</span>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
