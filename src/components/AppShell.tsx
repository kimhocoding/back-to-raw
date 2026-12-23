"use client";

import React, { useEffect, useState } from "react";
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

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const isObsidianHeader = isHome && !scrolled;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F7] text-[#0E0F10]">
      {/* TOP OBSIDIAN / DAYLIGHT GLASS HEADER */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
          isObsidianHeader
            ? "border-white/10 bg-[#0B0C0B]/90 text-white"
            : "border-[#E6E3DC] bg-[#FAF9F7]/85 text-[#0E0F10]"
        }`}
      >
        <div className="mx-auto flex h-[60px] max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Wordmark (5px #E8451E Signal Square) */}
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 rounded-[5px] font-display text-[14.5px] font-extrabold uppercase tracking-[0.07em] transition-colors hover:text-[#E8451E] focus-visible:outline-none focus-visible:ring-2 ${
              isObsidianHeader
                ? "text-white focus-visible:ring-white"
                : "text-[#0E0F10] focus-visible:ring-[#0E0F10]"
            }`}
          >
            <span>BACK TO RAW</span>
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          </Link>

          {/* Desktop 4 Restrained Controls */}
          <nav aria-label="주 메뉴" className="hidden sm:flex items-center gap-5">
            <Link
              href="/explore"
              className={`rounded-[5px] text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                isObsidianHeader
                  ? isExplore
                    ? "font-bold text-white focus-visible:ring-white"
                    : "text-white/75 hover:text-white focus-visible:ring-white"
                  : isExplore
                    ? "font-bold text-[#0E0F10] focus-visible:ring-[#0E0F10]"
                    : "text-[#5A5D62] hover:text-[#0E0F10] focus-visible:ring-[#0E0F10]"
              }`}
            >
              캘린더
            </Link>

            <Link
              href="/my"
              className={`rounded-[5px] text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                isObsidianHeader
                  ? isMy
                    ? "font-bold text-white focus-visible:ring-white"
                    : "text-white/75 hover:text-white focus-visible:ring-white"
                  : isMy
                    ? "font-bold text-[#0E0F10] focus-visible:ring-[#0E0F10]"
                    : "text-[#5A5D62] hover:text-[#0E0F10] focus-visible:ring-[#0E0F10]"
              }`}
            >
              내 공간
            </Link>

            <Link
              href="/new"
              className={`inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                isObsidianHeader
                  ? "bg-white text-[#0B0C0B] hover:bg-[#E8451E] hover:text-white focus-visible:ring-white"
                  : "bg-[#0B0C0B] text-white hover:bg-[#E8451E] focus-visible:ring-[#0E0F10]"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              세션 만들기
            </Link>

            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label={`${currentUser.displayName} 내 공간`}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] border font-grotesk text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                  isObsidianHeader
                    ? "border-white/20 bg-white/10 text-white hover:border-white focus-visible:ring-white"
                    : "border-[#D8D4CA] bg-[#F1EFEA] text-[#0E0F10] hover:border-[#0E0F10] focus-visible:ring-[#0E0F10]"
                }`}
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className={`inline-flex h-9 items-center rounded-[8px] border px-3 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                  isObsidianHeader
                    ? "border-white/20 bg-white/10 text-white hover:border-white focus-visible:ring-white"
                    : "border-[#D8D4CA] bg-white text-[#0E0F10] hover:border-[#0E0F10] focus-visible:ring-[#0E0F10]"
                }`}
              >
                로그인
              </button>
            )}
          </nav>

          {/* Mobile Top Controls: Strictly Avatar or Login Only (Zero Duplication with Bottom Nav) */}
          <div className="flex sm:hidden items-center">
            {isAuthenticated ? (
              <Link
                href="/my"
                aria-label="내 공간"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] border font-grotesk text-[11px] font-bold transition-colors ${
                  isObsidianHeader
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-[#D8D4CA] bg-[#F1EFEA] text-[#0E0F10]"
                }`}
              >
                {currentUser.avatarInitials || "BR"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("카카오 1초 로그인으로 바로 시작하세요.")}
                className={`inline-flex h-9 items-center rounded-[8px] border px-3 text-[12px] font-semibold transition-colors ${
                  isObsidianHeader
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-[#D8D4CA] bg-white text-[#0E0F10]"
                }`}
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-[72px] sm:pb-0">{children}</main>

      {/* ULTRA-SLIM RAW STONE FOOTER */}
      <footer className="border-t border-[#E6E3DC] bg-[#F1EFEA] pb-24 pt-9 text-[#5A5D62] sm:pb-10">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <div className="inline-flex items-center gap-1.5 font-display text-[13px] font-extrabold uppercase tracking-[0.07em] text-[#0E0F10]">
                <span>BACK TO RAW</span>
                <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
              </div>
              <span className="text-[12px] text-[#5A5D62]">
                전국 웰니스 커뮤니티 OS
              </span>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium">
              <Link href="/new" className="font-semibold text-[#0E0F10] hover:text-[#E8451E]">
                세션 만들기
              </Link>
              <Link href="/explore" className="hover:text-[#0E0F10]">
                캘린더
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

          <div className="mt-6 border-t border-[#E6E3DC] pt-4 text-[11px] leading-relaxed text-[#8E9298] space-y-0.5">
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E3DC] bg-[#FAF9F7]/95 backdrop-blur-md sm:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4">
          <Link
            href="/"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isHome ? "text-[#0E0F10]" : "text-[#8E9298]"
            }`}
          >
            {isHome && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] bg-[#0E0F10]"
                aria-hidden="true"
              />
            )}
            <Home className="h-[18px] w-[18px]" strokeWidth={isHome ? 2.2 : 1.75} />
            <span>홈</span>
          </Link>

          <Link
            href="/explore"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isExplore ? "text-[#0E0F10]" : "text-[#8E9298]"
            }`}
          >
            {isExplore && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] bg-[#0E0F10]"
                aria-hidden="true"
              />
            )}
            <Calendar className="h-[18px] w-[18px]" strokeWidth={isExplore ? 2.2 : 1.75} />
            <span>캘린더</span>
          </Link>

          <Link
            href="/new"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isNew ? "text-[#E8451E]" : "text-[#0E0F10]"
            }`}
          >
            {isNew && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] bg-[#E8451E]"
                aria-hidden="true"
              />
            )}
            <Plus className="h-[19px] w-[19px]" strokeWidth={2.3} />
            <span>만들기</span>
          </Link>

          <Link
            href="/my"
            className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              isMy ? "text-[#0E0F10]" : "text-[#8E9298]"
            }`}
          >
            {isMy && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] bg-[#0E0F10]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0C0B]/65 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-[12px] border border-[#0E0F10] bg-white p-6">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="로그인 창 닫기"
              className="absolute right-4 top-4 rounded-[8px] border border-[#E6E3DC] p-1.5 text-[#5A5D62] transition-colors hover:border-[#0E0F10] hover:text-[#0E0F10]"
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
            className={`flex items-center gap-2.5 rounded-[8px] border px-4 py-3 text-[13px] font-semibold ${
              toast.tone === "error"
                ? "border-[#E8451E] bg-[#0B0C0B] text-white"
                : "border-white/15 bg-[#0B0C0B] text-white"
            }`}
          >
            <span className="h-2 w-2 shrink-0 bg-[#E8451E]" aria-hidden="true" />
            <span className="leading-snug break-keep">{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
