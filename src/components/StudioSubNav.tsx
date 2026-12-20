"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Settings, Users, Wallet } from "lucide-react";
import { useApp } from "@/lib/store";

export function StudioSubNav({
  active,
}: {
  active: "sessions" | "members" | "payouts" | "profile";
}) {
  const { myHostProfile, crewMembers } = useApp();

  const pendingCount = myHostProfile
    ? crewMembers.filter(
        (m) => m.hostId === myHostProfile.id && m.status === "pending"
      ).length
    : 0;

  const tabs: Array<{
    id: "sessions" | "members" | "payouts" | "profile";
    href: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: "sessions",
      href: "/studio",
      label: "세션 관리",
      icon: <Calendar className="h-3.5 w-3.5" />,
    },
    {
      id: "members",
      href: "/studio/members",
      label: "크루 멤버 · 출석부",
      icon: <Users className="h-3.5 w-3.5" />,
      badge: pendingCount,
    },
    {
      id: "payouts",
      href: "/studio/payouts",
      label: "정산",
      icon: <Wallet className="h-3.5 w-3.5" />,
    },
    {
      id: "profile",
      href: "/studio/profile",
      label: "크루 프로필",
      icon: <Settings className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <nav
      aria-label="스튜디오 메뉴"
      data-testid="studio-sub-nav"
      className="flex items-center gap-6 overflow-x-auto border-b border-[#E6E5E0] no-scrollbar"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative shrink-0 inline-flex items-center gap-1.5 pb-3 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10] ${
              isActive
                ? "font-bold text-[#0E0F10]"
                : "font-medium text-[#5A5D62] hover:text-[#0E0F10]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] bg-[#E8451E] px-1 font-grotesk text-[10.5px] font-bold tabular-nums text-white">
                {tab.badge}
              </span>
            )}
            {isActive && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#0E0F10]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
