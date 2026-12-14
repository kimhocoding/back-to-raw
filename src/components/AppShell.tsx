"use client";

import React, { useEffect, useState } from "react";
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
  ArrowUpRight,
  Calendar,
} from "lucide-react";
import { useApp } from "@/lib/store";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    currentUser,
    users,
    myHostProfile,
    toast,
    switchUser,
    quickSignIn,
    resetDemoData,
  } = useApp();

  const [clock, setClock] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signUpOpen, setSignUpOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString("ko-KR", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      );
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  const isStudio = pathname.startsWith("/studio");

  const navItems = [
    { href: "/", label: "홈", icon: Compass, active: pathname === "/" },
    {
      href: "/sessions",
      label: "전체 세션",
      icon: Calendar,
      active: pathname.startsWith("/sessions") || pathname.startsWith("/s/"),
    },
    {
      href: "/hosts",
      label: "호스트",
      icon: Users,
      active:
        pathname.startsWith("/hosts") ||
        pathname.startsWith("/host/") ||
        pathname.startsWith("/@"),
    },
    { href: "/my", label: "내 일정", icon: Ticket, active: pathname.startsWith("/my") },
  ];

  const handleQuickSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    quickSignIn(newName, newEmail, newPhone);
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setSignUpOpen(false);
    setAccountMenuOpen(false);
  };

  return (
    <div className="luma-page-bg min-h-screen flex flex-col text-[#131517]">
      {/* Exact Luma Ultra-Minimal Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-black/[0.05] bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* Left: Refined Luma-style Wordmark + Clean Nav */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.025em] text-[#131517] transition opacity-90 hover:opacity-100"
            >
              <span>Back to Raw</span>
              <span className="text-[13px] text-[#696D73]">✦</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                    item.active
                      ? "bg-black/[0.06] text-[#131517]"
                      : "text-[#696D73] hover:bg-black/[0.04] hover:text-[#131517]"
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Luma Clock + Host Studio + Create Event + Avatar */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden lg:inline text-[12px] font-medium text-[#959AA1]">
              {clock ? `${clock} GMT+9` : "SEOUL GMT+9"}
            </span>

            <Link
              href="/studio"
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                isStudio
                  ? "bg-[#131517] text-white"
                  : "text-[#696D73] hover:bg-black/[0.05] hover:text-[#131517]"
              }`}
            >
              <span className="hidden sm:inline">호스트 OS</span>
              <span className="sm:hidden">스튜디오</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </Link>

            <Link
              href="/studio/new"
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-3.5 py-1.5 text-[13px] font-medium text-[#131517] transition hover:bg-black/[0.11]"
            >
              세션 만들기
            </Link>

            {/* Account Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/90 py-1 pl-1 pr-2.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-black/20"
                aria-label="계정 메뉴"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                  style={{ backgroundColor: currentUser.avatarBg }}
                >
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden sm:inline text-[12px] font-medium text-[#131517]">
                  {currentUser.displayName}
                </span>
                <ChevronDown className="h-3 w-3 text-[#959AA1]" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.18)]">
                    <div className="border-b border-black/[0.06] bg-[#FAFAFA] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-[#696D73]">
                          현재 로그인 계정
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          출석률 {currentUser.attendanceRate}%
                        </span>
                      </div>
                      <p className="mt-1 text-[15px] font-semibold text-[#131517]">
                        {currentUser.displayName}
                      </p>
                      <p className="text-[12px] text-[#696D73]">{currentUser.email}</p>
                      {myHostProfile && (
                        <Link
                          href={`/@${myHostProfile.handle}`}
                          onClick={() => setAccountMenuOpen(false)}
                          className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#131517] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2C2F33]"
                        >
                          <Sparkles className="h-3 w-3" />내 캘린더 /@{myHostProfile.handle}
                        </Link>
                      )}
                    </div>

                    <div className="p-2">
                      <p className="px-2.5 py-1 text-[11px] font-medium text-[#959AA1]">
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
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition ${
                            u.id === currentUser.id
                              ? "bg-black/[0.05] font-semibold"
                              : "hover:bg-black/[0.03]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                              style={{ backgroundColor: u.avatarBg }}
                            >
                              {u.avatarInitials}
                            </span>
                            <div>
                              <p className="text-[13px] leading-tight text-[#131517]">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-[#696D73]">
                                {u.ownedHostId ? "호스트 · 참가자" : "일반 참가자"}
                              </p>
                            </div>
                          </div>
                          {u.id === currentUser.id && (
                            <Check className="h-4 w-4 text-[#131517]" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-black/[0.06] p-2 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setSignUpOpen(true)}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-medium text-[#131517] hover:bg-black/[0.04]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#696D73]" />
                        5초 간편 가입 / 로그인
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetDemoData();
                          setAccountMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-medium text-[#696D73] hover:bg-black/[0.04]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        데모 데이터 초기화
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-16">{children}</main>

      {/* Subtle Luma Footer (Desktop) */}
      <footer className="hidden md:block border-t border-black/[0.06] bg-white/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6 text-[13px] text-[#696D73]">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#131517]">Back to Raw ✦</span>
            <span>Move Time Outside</span>
            <span className="text-black/15">·</span>
            <span>호스트 월 0원 스포츠 커뮤니티 OS</span>
          </div>
          <div className="flex items-center gap-5 text-[12px] font-medium">
            <Link href="/studio/new" className="hover:text-[#131517]">
              세션 만들기
            </Link>
            <Link href="/@raw_run_lab" className="hover:text-[#131517]">
              /@raw_run_lab
            </Link>
            <Link href="/hosts" className="hover:text-[#131517]">
              호스트 탐색
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Light Glass Dock */}
      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-black/[0.08] bg-white/92 p-1.5 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.16)] backdrop-blur-xl md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-medium transition-all ${
              item.active
                ? "bg-[#131517] text-white"
                : "text-[#696D73] hover:text-[#131517]"
            }`}
          >
            <item.icon className="h-3.5 w-3.5 shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}
        <Link
          href="/studio/new"
          className="ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.07] text-[#131517] hover:bg-black/[0.12]"
          aria-label="세션 만들기"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </nav>

      {/* Quick 5-Second Sign-Up Modal (Luma Rounded Soft) */}
      {signUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-5">
              <div>
                <p className="text-[12px] font-medium text-[#696D73]">Back to Raw ✦</p>
                <h3 className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#131517]">
                  5초 만에 시작하기
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSignUpOpen(false)}
                className="rounded-full bg-black/[0.05] p-1.5 text-[#696D73] hover:bg-black/[0.1] hover:text-[#131517]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSignUp} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#131517]">
                  이름 (실명 권장)
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="김민준"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-sm outline-none transition focus:border-black/30 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#131517]">
                  이메일
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="runner@example.com"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-sm outline-none transition focus:border-black/30 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#131517]">
                  비상연락처 (안전 면책용)
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#FAFAFA] px-3.5 py-2.5 text-sm outline-none transition focus:border-black/30 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#131517] py-3 text-[14px] font-medium text-white transition hover:bg-[#2C2F33]"
              >
                계속하기
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Subtle Luma Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[13px] font-medium shadow-[0_14px_38px_-10px_rgba(0,0,0,0.25)] border ${
              toast.tone === "error"
                ? "border-rose-200 bg-rose-600 text-white"
                : "border-black/[0.08] bg-[#131517] text-white"
            }`}
          >
            <Calendar className="h-4 w-4 shrink-0 opacity-80" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
