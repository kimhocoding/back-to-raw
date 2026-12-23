"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Plus, User, X } from "lucide-react";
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
    <div className="flex min-h-screen flex-col bg-white text-[#0E0F10]">
      {/* TOP SWISS EDITORIAL HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#E6E5E0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Wordmark (5px #E8451E Signal Square) */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-display text-[14.5px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10] transition-colors hover:text-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] rounded-[4px]"
          >
            <span>BACK TO RAW</span>
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          </Link>

          {/* Desktop 4 Restrained Controls */}
          <nav
            aria-label="주 메뉴"
            className="hidden sm:flex items-center gap-5"
          >
            <Link
              href="/explore"
              className={`text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] rounded-[4px] ${
                isExplore
                  ? "font-bold text-[#0E0F10]"
                  : "text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              둘러보기
            </Link>

            <Link
              href="/my"
              className={`text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] rounded-[4px] ${
                isMy
                  ? "font-bold text-[#0E0F10]"
                  : "text-[#5A5D62] hover:text-[#0E0F10]"
              }`}
            >
              내 공간
            </Link>

            <Link
              href="/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
            >
              <Plus className="h-3.5 w-3.5" />
              세션 만들기
            </Link>

            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label={`${currentUser.displayName} 내 공간`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] font-grotesk text-[11px] font-bold text-[#0E0F10] transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className="inline-flex h-9 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-3 text-[12.5px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
              >
                로그인
              </button>
            )}
          </nav>

          {/* Mobile Slim Top Controls */}
          <div className="flex sm:hidden items-center gap-2.5">
            <Link
              href="/explore"
              className={`inline-flex min-h-[40px] items-center px-1.5 text-[12.5px] font-medium transition-colors ${
                isExplore ? "font-bold text-[#0E0F10]" : "text-[#5A5D62]"
              }`}
            >
              둘러보기
            </Link>
            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label="내 공간"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] font-grotesk text-[11px] font-bold text-[#0E0F10]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className="inline-flex h-8 items-center rounded-[6px] border border-[#DCDAD3] bg-white px-2.5 text-[12px] font-semibold text-[#0E0F10]"
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-[72px] sm:pb-0">{children}</main>

      {/* SWISS LIMESTONE FOOTER */}
      <footer className="border-t border-[#E6E5E0] bg-[#F5F4F0] pb-24 pt-10 text-[#5A5D62] sm:pb-12">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 font-display text-[13px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10]">
                <span>BACK TO RAW</span>
                <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              </div>
              <p className="max-w-md text-[12.5px] leading-relaxed text-[#5A5D62] break-keep">
                본래의 에너지는 함께 움직이고, 숨 쉬고, 회복할 때 깨어난다.
                전국 웰니스 호스트를 위한 커뮤니티 OS.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium">
              <Link href="/new" className="text-[#0E0F10] font-semibold hover:text-[#E8451E]">
                30초 세션 개설
              </Link>
              <Link href="/explore" className="hover:text-[#0E0F10]">
                전국 캘린더
              </Link>
              <Link href="/terms" className="hover:text-[#0E0F10]">
                이용약관
              </Link>
              <Link href="/privacy" className="hover:text-[#0E0F10]">
                개인정보처리방침
              </Link>
              <Link href="/refund-policy" className="hover:text-[#0E0F10]">
                환불·취소 안내
              </Link>
            </div>
          </div>

          <div className="mt-8 border-t border-[#E6E5E0] pt-5 text-[11px] leading-relaxed text-[#8E9298] space-y-1">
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

      {/* MOBILE FIXED FLAT 3-TAB BOTTOM BAR (NO FLOATING PILL DOCK) */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E5E0] bg-white sm:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3">
          <Link
            href="/"
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isHome ? "text-[#0E0F10]" : "text-[#8E9298]"
            }`}
          >
            <Home className="h-[18px] w-[18px]" strokeWidth={isHome ? 2.2 : 1.8} />
            <span>홈</span>
          </Link>

          <Link
            href="/new"
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isNew ? "text-[#E8451E]" : "text-[#0E0F10]"
            }`}
          >
            <Plus className="h-[19px] w-[19px]" strokeWidth={2.3} />
            <span>세션 만들기</span>
          </Link>

          <Link
            href="/my"
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isMy ? "text-[#0E0F10]" : "text-[#8E9298]"
            }`}
          >
            <User className="h-[18px] w-[18px]" strokeWidth={isMy ? 2.2 : 1.8} />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0F10]/55 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-[8px] border border-[#0E0F10] bg-white p-6">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="로그인 창 닫기"
              className="absolute right-4 top-4 rounded-[6px] border border-[#E6E5E0] p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5">
              <div className="inline-flex items-center gap-1.5 font-display text-[12px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10]">
                <span>BACK TO RAW</span>
                <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              </div>
              <h2 className="mt-2 font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#0E0F10]">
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
            className={`flex items-center gap-2.5 rounded-[6px] border px-4 py-3 text-[13px] font-semibold ${
              toast.tone === "error"
                ? "border-[#E8451E] bg-[#0E0F10] text-white"
                : "border-[#0E0F10] bg-[#0E0F10] text-white"
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 ${
                toast.tone === "error" ? "bg-[#E8451E]" : "bg-[#E8451E]"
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
