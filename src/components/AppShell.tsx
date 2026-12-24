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
    <div className="flex min-h-screen flex-col bg-[#F6F4EF] text-[#161614]">
      {/* ARCHITECTURAL RAW LINEN HEADER — ZERO BLUR, ZERO SHADOW */}
      <header className="sticky top-0 z-40 border-b border-[#161614]/[0.12] bg-[#F6F4EF]">
        <div className="mx-auto flex h-[64px] max-w-[1200px] items-center justify-between px-5 sm:px-8">
          {/* Pure Typographic Brand Wordmark (Zero Decorative Dot) */}
          <Link
            href="/"
            className="font-jakarta text-[13px] font-bold uppercase tracking-[0.16em] text-[#161614] transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
          >
            BACK TO RAW
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="주 메뉴" className="hidden items-center gap-8 sm:flex">
            <Link
              href="/explore"
              className={`text-[13px] tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF] ${
                isExplore
                  ? "font-semibold text-[#161614]"
                  : "font-medium text-[#64615B] hover:text-[#161614]"
              }`}
            >
              캘린더
            </Link>

            <Link
              href="/my"
              className={`text-[13px] tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF] ${
                isMy
                  ? "font-semibold text-[#161614]"
                  : "font-medium text-[#64615B] hover:text-[#161614]"
              }`}
            >
              내 공간
            </Link>

            {!isHome && (
              <Link
                href="/new"
                className="inline-flex h-9 items-center rounded-[2px] bg-[#161614] px-4 text-[12.5px] font-semibold text-[#FDFCF9] transition-colors hover:bg-[#2D3B32] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
              >
                세션 만들기
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label={`${currentUser.displayName} 내 공간`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#161614]/20 bg-[#FDFCF9] font-grotesk text-[11px] font-semibold text-[#161614] transition-colors hover:border-[#161614] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className="text-[13px] font-semibold text-[#161614] transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#161614] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F4EF]"
              >
                로그인
              </button>
            )}
          </nav>

          {/* Mobile Top Controls: Strictly Initials Box or Pure Text Login */}
          <div className="flex items-center sm:hidden">
            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label="내 공간"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#161614]/20 bg-[#FDFCF9] font-grotesk text-[11px] font-semibold text-[#161614]"
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className="text-[13px] font-semibold text-[#161614] transition-opacity hover:opacity-70"
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-[72px] sm:pb-0">{children}</main>

      {/* MATTE LIMESTONE ARCHITECTURAL FOOTER */}
      <footer className="border-t border-[#161614]/[0.12] bg-[#EFECE5] pb-24 pt-12 text-[#64615B] sm:pb-12">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="font-jakarta text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#161614]">
                BACK TO RAW
              </div>
              <span className="text-[12px] text-[#64615B]">
                전국 웰니스 커뮤니티 OS
              </span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] font-medium">
              <Link
                href="/new"
                className="font-semibold text-[#161614] transition-opacity hover:opacity-70"
              >
                세션 만들기
              </Link>
              <Link href="/explore" className="transition-colors hover:text-[#161614]">
                캘린더
              </Link>
              <Link href="/terms" className="transition-colors hover:text-[#161614]">
                이용약관
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-[#161614]">
                개인정보처리방침
              </Link>
              <Link
                href="/refund-policy"
                className="transition-colors hover:text-[#161614]"
              >
                환불·취소 안내
              </Link>
            </div>
          </div>

          <div className="mt-7 space-y-0.5 border-t border-[#161614]/[0.10] pt-5 text-[11px] leading-relaxed text-[#8A867E]">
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

      {/* MOBILE FIXED MATTE 4-TAB BOTTOM BAR */}
      <nav
        aria-label="모바일 하단 메뉴"
        data-testid="mobile-bottom-nav"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#161614]/[0.12] bg-[#F6F4EF] pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="grid grid-cols-4">
          <Link
            href="/"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isHome ? "font-semibold text-[#161614]" : "text-[#8A867E]"
            }`}
          >
            {isHome && (
              <span
                className="absolute inset-x-5 top-0 h-[1.5px] bg-[#161614]"
                aria-hidden="true"
              />
            )}
            <Home className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span>홈</span>
          </Link>

          <Link
            href="/explore"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isExplore ? "font-semibold text-[#161614]" : "text-[#8A867E]"
            }`}
          >
            {isExplore && (
              <span
                className="absolute inset-x-5 top-0 h-[1.5px] bg-[#161614]"
                aria-hidden="true"
              />
            )}
            <Calendar className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span>캘린더</span>
          </Link>

          <Link
            href="/new"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isNew ? "font-semibold text-[#161614]" : "text-[#8A867E]"
            }`}
          >
            {isNew && (
              <span
                className="absolute inset-x-5 top-0 h-[1.5px] bg-[#161614]"
                aria-hidden="true"
              />
            )}
            <Plus className="h-[19px] w-[19px]" strokeWidth={1.6} />
            <span>만들기</span>
          </Link>

          <Link
            href="/my"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              isMy ? "font-semibold text-[#161614]" : "text-[#8A867E]"
            }`}
          >
            {isMy && (
              <span
                className="absolute inset-x-5 top-0 h-[1.5px] bg-[#161614]"
                aria-hidden="true"
              />
            )}
            <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161614]/45 p-4"
        >
          <div className="relative w-full max-w-md rounded-[2px] border border-[#161614]/[0.16] bg-[#FDFCF9] p-7">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="로그인 창 닫기"
              className="absolute right-4 top-4 rounded-[2px] border border-[#161614]/[0.12] p-1.5 text-[#64615B] transition-colors hover:border-[#161614] hover:text-[#161614]"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <div className="mb-5">
              <div className="font-jakarta text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#161614]">
                BACK TO RAW
              </div>
              <h2 className="mt-2 font-display text-[20px] font-semibold tracking-[-0.03em] text-[#161614]">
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
            className={`flex items-center gap-2.5 rounded-[2px] border px-5 py-3 text-[13px] font-medium bg-[#161614] text-[#FDFCF9] ${
              toast.tone === "error"
                ? "border-[#A8422B]"
                : "border-[#161614]"
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                toast.tone === "error" ? "bg-[#A8422B]" : "bg-[#2D3B32]"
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
