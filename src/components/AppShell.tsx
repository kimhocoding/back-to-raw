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
    <div className="min-h-screen flex flex-col bg-[#F6F6F2] text-[#0A0A0A]">
      {/* Top Architectural Bar (Hybrid 1: 1px Ink Border + Safety Orange Live Dot) */}
      <header className="sticky top-0 z-40 border-b border-[#0A0A0A] bg-[#F6F6F2]/92 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Left: Bold Grotesque Wordmark + Live Telemetry */}
          <div className="flex items-center gap-4">
            <Link href="/" className="group flex items-center gap-2">
              <span className="text-[17px] font-black tracking-[-0.05em] text-[#0A0A0A]">
                BACK TO RAW
              </span>
            </Link>
            <span className="hidden lg:inline-flex items-center gap-1.5 border-l border-[#0A0A0A]/25 pl-4 font-mono text-[11px] font-bold text-[#0A0A0A]/70">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500] animate-pulse" />
              SEOUL {clock || "LIVE"} KST
            </span>
          </div>

          {/* Center: Clean Editorial Nav (Desktop) */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13px] font-bold transition-colors ${
                  item.active
                    ? "text-[#0A0A0A] underline decoration-2 underline-offset-[6px]"
                    : "text-[#0A0A0A]/50 hover:text-[#0A0A0A]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right: Host OS + Create CTA + Account Switcher */}
          <div className="flex items-center gap-2">
            <Link
              href="/studio"
              className={`inline-flex items-center gap-1.5 border border-[#0A0A0A] px-3 py-1.5 font-mono text-[11px] font-bold transition ${
                isStudio
                  ? "bg-[#0A0A0A] text-white"
                  : "bg-white text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
              }`}
            >
              <span className="hidden sm:inline">호스트 OS</span>
              <span className="sm:hidden">OS</span>
            </Link>

            <Link
              href="/studio/new"
              className="hidden sm:inline-flex items-center gap-1 bg-[#0A0A0A] px-3.5 py-1.5 font-mono text-[11px] font-bold text-white transition hover:bg-[#FF4500]"
            >
              <Plus className="h-3.5 w-3.5" />
              세션 열기
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="flex items-center gap-2 border border-[#0A0A0A] bg-white px-2 py-1 text-left transition hover:bg-[#ECECE6]"
                aria-label="계정 전환 메뉴"
              >
                <span className="flex h-6 w-6 items-center justify-center bg-[#0A0A0A] font-mono text-[10px] font-black text-white">
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden sm:inline text-[12px] font-bold text-[#0A0A0A]">
                  {currentUser.displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#52544F]" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden border border-[#0A0A0A] bg-white shadow-[6px_6px_0px_#0A0A0A]">
                    <div className="border-b border-[#0A0A0A] bg-[#0A0A0A] p-3.5 text-white">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white/80">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500]" />
                          ACTIVE OS
                        </span>
                        <span className="border border-white/25 px-2 py-0.5 font-mono text-[10px] text-white/90">
                          출석률 {currentUser.attendanceRate}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-black">{currentUser.displayName}</p>
                      <p className="font-mono text-[11px] text-white/60">{currentUser.email}</p>
                      {myHostProfile && (
                        <Link
                          href={`/@${myHostProfile.handle}`}
                          onClick={() => setAccountMenuOpen(false)}
                          className="mt-2.5 inline-flex items-center gap-1 bg-[#FF4500] px-2.5 py-1 font-mono text-[10px] font-bold text-white"
                        >
                          <Sparkles className="h-3 w-3" />/@{myHostProfile.handle}
                        </Link>
                      )}
                    </div>

                    <div className="p-2">
                      <p className="px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7C7F78]">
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
                          className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-[13px] transition ${
                            u.id === currentUser.id
                              ? "bg-[#F6F6F2] font-black"
                              : "hover:bg-[#F6F6F2]/70"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center bg-[#0A0A0A] font-mono text-[10px] font-black text-white">
                              {u.avatarInitials}
                            </span>
                            <div>
                              <p className="text-[13px] leading-tight text-[#0A0A0A]">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-[#52544F]">
                                {u.ownedHostId ? "호스트 & 참가자" : "일반 참가자"}
                              </p>
                            </div>
                          </div>
                          {u.id === currentUser.id && (
                            <Check className="h-4 w-4 text-[#FF4500]" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-[#0A0A0A]/15 p-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => setSignUpOpen(true)}
                        className="flex w-full items-center gap-2 px-2.5 py-2 text-[12px] font-bold text-[#0A0A0A] hover:bg-[#F6F6F2]"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[#FF4500]" />
                        5초 간편 신규 가입 / 로그인
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetDemoData();
                          setAccountMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-2 text-[12px] font-medium text-[#52544F] hover:bg-[#F6F6F2]"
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

      {/* Editorial Footer (Desktop) */}
      <footer className="hidden md:block border-t border-[#0A0A0A] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-[12px] text-[#52544F]">
          <div className="flex items-center gap-3">
            <span className="font-black tracking-tighter text-[#0A0A0A]">
              BACK TO RAW
            </span>
            <span className="font-mono text-[11px]">// MOVE TIME OUTSIDE</span>
            <span>·</span>
            <span>호스트 월 0원 액티브 스포츠 OS</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-[11px] font-bold text-[#0A0A0A]">
            <Link href="/studio/new" className="hover:text-[#FF4500]">
              + 세션 열기
            </Link>
            <Link href="/@raw_run_lab" className="hover:text-[#FF4500]">
              /@raw_run_lab
            </Link>
            <Link href="/hosts" className="hover:text-[#FF4500]">
              HOSTS
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Obsidian Pill Dock (Safety Orange Active Accent) */}
      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#0A0A0A] bg-[#0A0A0A] p-1.5 shadow-2xl md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-bold transition-all ${
              item.active
                ? "bg-white text-[#0A0A0A]"
                : "text-white/70 hover:text-white"
            }`}
          >
            <item.icon className={`h-3.5 w-3.5 ${item.active ? "text-[#FF4500]" : ""}`} />
            <span>{item.label}</span>
          </Link>
        ))}
        <Link
          href="/studio/new"
          className="ml-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#FF4500] text-white"
          aria-label="세션 열기"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </nav>

      {/* Quick 5-Second Sign-Up Modal */}
      {signUpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden border border-[#0A0A0A] bg-white shadow-[8px_8px_0px_#0A0A0A]">
            <div className="flex items-center justify-between border-b border-[#0A0A0A] bg-[#0A0A0A] p-5 text-white">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4500]" />
                  5-SECOND ONBOARDING
                </p>
                <h3 className="mt-1 text-lg font-black tracking-tight">
                  앱 설치 없이 바로 시작하기
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSignUpOpen(false)}
                className="border border-white/25 p-1.5 text-white hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleQuickSignUp} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">
                  이름 (실명 권장 · 입금/출석 확인용)
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 김민준"
                  className="w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-sm outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">
                  이메일
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="runner@example.com"
                  className="w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-sm outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">
                  비상연락처 (안전 면책용)
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-sm outline-none focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#0A0A0A] py-3 font-mono text-sm font-bold text-white transition hover:bg-[#FF4500]"
              >
                5초 완료 & 시작하기 →
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6 md:left-auto md:right-6 md:translate-x-0">
          <div
            className={`flex items-center gap-2.5 border border-[#0A0A0A] px-4 py-3 text-[13px] font-bold shadow-[4px_4px_0px_#0A0A0A] ${
              toast.tone === "volt"
                ? "bg-[#0A0A0A] text-white"
                : toast.tone === "error"
                  ? "bg-[#FF4500] text-white"
                  : "bg-white text-[#0A0A0A]"
            }`}
          >
            <LayoutDashboard
              className={`h-4 w-4 shrink-0 ${
                toast.tone === "volt" ? "text-[#FF4500]" : ""
              }`}
            />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
