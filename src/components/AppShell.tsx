"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Users,
  Ticket,
  LayoutDashboard,
  Plus,
  ChevronDown,
  Sparkles,
  Check,
  UserPlus,
  X,
  RotateCcw,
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
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  const isStudio = pathname.startsWith("/studio");

  const navItems = [
    { href: "/", label: "탐색", icon: Compass, active: pathname === "/" },
    {
      href: "/hosts",
      label: "호스트·크루",
      icon: Users,
      active:
        pathname.startsWith("/hosts") ||
        pathname.startsWith("/host/") ||
        pathname.startsWith("/@"),
    },
    { href: "/my", label: "내 패스", icon: Ticket, active: pathname.startsWith("/my") },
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
    <div className="btr-ambient-page min-h-screen flex flex-col text-white">
      {/* Top Dark Glass Minimal Bar (Hybrid 2) */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080808]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Left: Brand Wordmark + Live KST Pulse */}
          <div className="flex items-center gap-3">
            <Link href="/" className="group flex items-center gap-2 tracking-tight">
              <span className="text-[16px] font-black tracking-[-0.04em] text-white">
                BACK TO RAW
              </span>
              <span className="text-[#CCFF00] text-sm transition-transform group-hover:rotate-12">
                ✦
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#A0A49E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CCFF00] shadow-[0_0_8px_#CCFF00] animate-pulse" />
              SEOUL {clock || "LIVE"}
            </span>
          </div>

          {/* Center: Clean Minimal Navigation (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.09] bg-[#111211]/90 p-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                  item.active
                    ? "bg-white text-[#080808]"
                    : "text-[#A0A49E] hover:text-white"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right: Host OS + Create CTA + Account Switcher */}
          <div className="flex items-center gap-2">
            <Link
              href="/studio"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] sm:text-[13px] font-semibold transition-all ${
                isStudio
                  ? "border-[#CCFF00] bg-[#CCFF00]/12 text-[#CCFF00]"
                  : "border-white/[0.12] bg-white/[0.03] text-white/85 hover:border-white/30 hover:text-white"
              }`}
            >
              <span className="hidden sm:inline">호스트 OS</span>
              <span className="sm:hidden">스튜디오</span>
            </Link>

            <Link
              href="/studio/new"
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-3.5 py-1.5 text-[12px] font-extrabold text-[#080808] transition hover:bg-[#B8EB00]"
            >
              <Plus className="h-3.5 w-3.5" />
              세션 열기
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#111211] px-2 py-1.5 text-left transition hover:border-white/30"
                aria-label="계정 전환 메뉴"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/12 font-mono text-[10px] font-bold text-[#CCFF00]">
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden sm:inline text-[12px] font-semibold text-white">
                  {currentUser.displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#A0A49E]" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111211] shadow-2xl">
                    <div className="btr-dark-grid border-b border-white/[0.08] p-3.5 text-white">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
                          ACTIVE SESSION OS
                        </span>
                        <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-white/80">
                          출석률 {currentUser.attendanceRate}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold">{currentUser.displayName}</p>
                      <p className="text-[11px] text-[#A0A49E]">{currentUser.email}</p>
                      {myHostProfile && (
                        <Link
                          href={`/@${myHostProfile.handle}`}
                          onClick={() => setAccountMenuOpen(false)}
                          className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-[#CCFF00] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#080808]"
                        >
                          <Sparkles className="h-3 w-3" />/@{myHostProfile.handle}
                        </Link>
                      )}
                    </div>

                    <div className="p-2">
                      <p className="px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6C706A]">
                        역할 빠른 전환 (호스트 ↔ 참가자)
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
                              ? "bg-white/[0.08] font-bold text-white"
                              : "text-white/80 hover:bg-white/[0.04]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-[#080808] font-mono text-[10px] font-bold text-[#CCFF00]">
                              {u.avatarInitials}
                            </span>
                            <div>
                              <p className="text-[13px] leading-tight text-white">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-[#A0A49E]">
                                {u.ownedHostId ? "호스트 & 참가자" : "일반 참가자"}
                              </p>
                            </div>
                          </div>
                          {u.id === currentUser.id && (
                            <Check className="h-4 w-4 text-[#CCFF00]" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-white/[0.08] p-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => setSignUpOpen(true)}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-semibold text-white hover:bg-white/[0.06]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#CCFF00]" />
                        5초 간편 신규 가입 / 로그인
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetDemoData();
                          setAccountMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-medium text-[#A0A49E] hover:bg-white/[0.06]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        초기 데이터 리셋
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
      <main className="flex-1 pb-24 md:pb-14">{children}</main>

      {/* Minimal Dark Editorial Footer (Desktop) */}
      <footer className="hidden md:block border-t border-white/[0.07] bg-[#080808]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-[12px] text-[#6C706A]">
          <div className="flex items-center gap-3">
            <span className="font-bold tracking-tight text-white">
              BACK TO RAW <span className="text-[#CCFF00]">✦</span>
            </span>
            <span>Move Time Outside</span>
            <span className="text-white/15">·</span>
            <span>호스트 월 0원 액티브 스포츠 OS</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px]">
            <Link href="/studio/new" className="hover:text-[#CCFF00]">
              + 세션 열기
            </Link>
            <Link href="/@raw_run_lab" className="hover:text-white">
              /@raw_run_lab
            </Link>
            <Link href="/hosts" className="hover:text-white">
              HOSTS
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Glass Bottom Dock */}
      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/[0.14] bg-[#111211]/92 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold transition-all ${
              item.active
                ? "bg-[#CCFF00] text-[#080808]"
                : "text-white/65 hover:text-white"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            <span>{item.label}</span>
          </Link>
        ))}
        <Link
          href="/studio/new"
          className="ml-0.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white text-[#080808]"
          aria-label="세션 열기"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </nav>

      {/* Quick 5-Second Sign-Up Modal (Dark) */}
      {signUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.12] bg-[#111211] shadow-2xl">
            <div className="btr-dark-grid flex items-center justify-between border-b border-white/[0.08] p-5 text-white">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#CCFF00]">
                  5-SECOND ONBOARDING
                </p>
                <h3 className="mt-1 text-lg font-bold tracking-tight">
                  앱 설치 없이 바로 시작하기
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSignUpOpen(false)}
                className="rounded-full border border-white/12 bg-white/[0.05] p-1.5 text-white hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSignUp} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-white/85">
                  이름 (실명 권장 · 입금/출석 확인용)
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 김민준"
                  className="w-full rounded-xl border border-white/15 bg-[#080808] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#CCFF00]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-white/85">
                  이메일
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="runner@example.com"
                  className="w-full rounded-xl border border-white/15 bg-[#080808] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#CCFF00]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-white/85">
                  비상연락처 (안전 면책용)
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full rounded-xl border border-white/15 bg-[#080808] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#CCFF00]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#CCFF00] py-3 text-sm font-extrabold text-[#080808] transition hover:bg-[#B8EB00]"
              >
                5초 완료 & 시작하기
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[13px] font-bold shadow-2xl border ${
              toast.tone === "volt"
                ? "border-[#CCFF00]/40 bg-[#CCFF00] text-[#080808]"
                : toast.tone === "error"
                  ? "border-red-500/30 bg-[#FF4D2A] text-white"
                  : "border-white/15 bg-[#171817] text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
