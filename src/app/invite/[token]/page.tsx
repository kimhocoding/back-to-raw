"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import {
  getPillarConfig,
  getPillarForCategory,
  SportCategory,
} from "@/lib/types";
import { formatSessionDate } from "@/lib/format";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

interface InvitePreview {
  ok: boolean;
  message?: string;
  status?: string;
  role?: "manager" | "staff";
  invited_label?: string;
  session_id?: string;
  session_title?: string;
  starts_at?: string | null;
  location_name?: string;
  region?: string;
  sport_category?: SportCategory;
  host_name?: string;
}

const MANAGER_PERMISSIONS = [
  "참가자 신청 · 입금 확인 승인 및 대기자 관리",
  "바코드 스캔 · 원터치 현장 출석 체크",
  "카카오 알림톡 · 현장 공지 발송 및 포토 관리",
  "세션 정보 수정 및 결과 리포트 확인",
] as const;

const STAFF_PERMISSIONS = [
  "참가자 명단 · 비상연락처 · 사전 답변 확인",
  "바코드 스캔 및 원터치 현장 출석 체크",
  "세션 공유 포토 앨범 사진 업로드",
] as const;

export default function AcceptCohostInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;
  const { isAuthenticated, openAuthModal, refreshData, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const supabase = createClient();
      if (!supabase) {
        if (!cancelled) {
          setPreview({ ok: false, message: "실서버 연결이 필요합니다." });
          setLoading(false);
        }
        return;
      }
      const { data, error } = await supabase.rpc("get_cohost_invite_preview", {
        p_token: token,
      });
      if (cancelled) return;
      if (error) {
        setPreview({
          ok: false,
          message: "유효하지 않거나 만료된 초대 링크입니다.",
        });
      } else {
        setPreview(data as InvitePreview);
      }
      setLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleAccept = async () => {
    if (!isAuthenticated) {
      openAuthModal(
        "공동 운영진 초대를 수락하려면 카카오로 1초 로그인해 주세요.",
        `/invite/${token}`
      );
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setAccepting(true);
    setErrorMsg("");
    try {
      const { data, error } = await supabase.rpc("accept_cohost_invite", {
        p_token: token,
      });
      if (error || !data?.ok) {
        setErrorMsg(
          error?.message || data?.message || "초대 수락에 실패했습니다."
        );
        return;
      }
      await refreshData();
      showToast(data.message || "공동 운영진으로 합류했습니다!", "volt");
      router.push(`/manage/${data.session_id}`);
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="pine-mist-backdrop flex min-h-screen items-center justify-center bg-[#FAFBF9] px-4 py-16">
        <div className="w-full max-w-[460px] rounded-[28px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_24px_54px_-28px_rgba(18,31,24,0.20)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF4F0] text-[#1B4332]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <p className="mt-4 text-[13.5px] font-semibold text-[#53635A]">
            운영진 초대 정보를 확인하고 있어요...
          </p>
        </div>
      </div>
    );
  }

  if (!preview || !preview.ok) {
    return (
      <div className="pine-mist-backdrop flex min-h-screen items-center justify-center bg-[#FAFBF9] px-4 py-12 pb-24">
        <div
          data-testid="invite-invalid-card"
          className="w-full max-w-[460px] rounded-[28px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_24px_54px_-28px_rgba(18,31,24,0.20)]"
        >
          <div className="mx-auto flex justify-center">
            <RawPebbleCharacter variant="default" size={58} />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EF] px-3 py-1 text-[11px] font-bold text-[#B84A32]">
            <AlertCircle className="h-3.5 w-3.5" />
            만료 또는 잘못된 초대 링크
          </span>
          <h1 className="mt-3 font-display text-[20px] font-extrabold tracking-[-0.03em] text-[#121F18] break-keep">
            초대 링크를 사용할 수 없어요
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#53635A] break-keep">
            {preview?.message || "만료되었거나 잘못된 초대 링크입니다."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-6 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const pillarId = getPillarForCategory(preview.sport_category ?? "running");
  const pillar = getPillarConfig(pillarId);
  const isManagerRole = preview.role === "manager";
  const isPending = preview.status === "pending";
  const permissions = isManagerRole ? MANAGER_PERMISSIONS : STAFF_PERMISSIONS;
  const roleChipLabel = isManagerRole
    ? "매니저 · 전체 운영"
    : "스태프 · 현장 체크인";
  const invitedRoleDisplay =
    preview.invited_label || (isManagerRole ? "매니저" : "스태프");

  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9] px-4 py-12 pb-24 sm:py-16">
      <div className="mx-auto max-w-[460px]">
        <div
          data-testid="cohost-invite-accept-card"
          className="overflow-hidden rounded-[28px] border border-[#121F18]/[0.08] bg-white p-7 shadow-[0_24px_54px_-28px_rgba(18,31,24,0.20)] sm:p-8"
        >
          {/* Top Hero */}
          <div className="flex flex-col items-center text-center">
            <RawPebbleCharacter variant={pillarId} size={58} interactive />

            <span className="mt-3 inline-flex items-center rounded-full bg-[#EEF4F0] px-3 py-1 font-jakarta text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-[#1B4332]">
              BACK TO RAW · CO-HOST INVITATION
            </span>

            <h1 className="mt-3.5 font-display text-[21px] font-extrabold leading-[1.3] tracking-[-0.03em] text-[#121F18] break-keep">
              {preview.session_title}
            </h1>

            <p className="mt-1.5 text-[13px] text-[#53635A] break-keep">
              대표 호스트{" "}
              <strong className="font-bold text-[#121F18]">
                {preview.host_name || "호스트"}
              </strong>
              님이 운영진으로 초대했어요
            </p>
          </div>

          {/* 2-Column Core Metadata Box */}
          <div className="mt-5 grid grid-cols-2 divide-x divide-[#121F18]/[0.07] rounded-[16px] border border-[#121F18]/[0.08] bg-[#FAFBF9]">
            <div className="min-w-0 p-3.5">
              <p className="text-[11px] font-semibold text-[#7C8C83]">일시</p>
              <p className="mt-1 font-grotesk text-[13px] font-bold tabular-nums text-[#121F18]">
                {preview.starts_at
                  ? formatSessionDate(preview.starts_at)
                  : "일정 확인"}
              </p>
              {preview.location_name && (
                <p className="mt-0.5 truncate text-[11px] text-[#53635A]">
                  {preview.location_name}
                  {preview.region ? ` · ${preview.region}` : ""}
                </p>
              )}
            </div>
            <div className="min-w-0 p-3.5">
              <p className="text-[11px] font-semibold text-[#7C8C83]">
                초대된 역할
              </p>
              <p className="mt-1 truncate text-[13.5px] font-extrabold text-[#121F18]">
                {invitedRoleDisplay}
              </p>
              <p className="mt-0.5 truncate font-grotesk text-[11px] font-semibold text-[#1B4332]">
                {pillar.number} {pillar.en}
              </p>
            </div>
          </div>

          {/* Granted Permissions Card */}
          <div className="mt-4 rounded-[16px] border border-[#1B4332]/16 bg-[#F2F7F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] font-extrabold text-[#121F18]">
                부여되는 권한
              </p>
              <span className="rounded-full bg-[#1B4332] px-2.5 py-0.5 text-[10.5px] font-bold text-[#FAFBF9]">
                {roleChipLabel}
              </span>
            </div>

            <ul className="mt-3 space-y-2 text-[12.5px] leading-[1.5] text-[#24332B]">
              {permissions.map((perm) => (
                <li key={perm} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-[#FAFBF9]">
                    <Check className="h-2.5 w-2.5 stroke-[2.8]" />
                  </span>
                  <span className="break-keep">{perm}</span>
                </li>
              ))}
            </ul>
          </div>

          {errorMsg && (
            <div className="mt-4 flex items-start gap-2 rounded-[14px] border border-[#B84A32]/25 bg-[#FDF2EF] px-3.5 py-2.5 text-[12.5px] font-medium text-[#B84A32] break-keep">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Bottom Action CTA */}
          <div className="mt-6 space-y-3">
            {!isPending ? (
              <div className="space-y-3 rounded-[18px] border border-[#1B4332]/15 bg-[#F2F7F4] p-4 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-[#1B4332]" />
                <p className="text-[13px] font-bold text-[#121F18]">
                  이미 수락 완료된 1회용 초대 링크입니다
                </p>
                <Link
                  href="/my?tab=host"
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-5 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
                >
                  <span>내 공간에서 세션 보기</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : !isAuthenticated ? (
              <button
                type="button"
                data-testid="invite-kakao-login-btn"
                onClick={() => void handleAccept()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FEE500] text-[14.5px] font-bold text-[#191919] shadow-[0_10px_22px_-12px_rgba(210,185,0,0.6)] transition-colors hover:bg-[#F5DC00]"
              >
                <svg
                  className="h-[18px] w-[18px]"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#191919"
                    d="M12 3C6.477 3 2 6.463 2 10.735c0 2.748 1.825 5.16 4.572 6.535-.199.742-.723 2.69-.828 3.106-.13.516.189.509.398.37.164-.109 2.607-1.771 3.662-2.487.705.1 1.437.152 2.196.152 5.523 0 10-3.463 10-7.676C22 6.463 17.523 3 12 3z"
                  />
                </svg>
                <span>카카오로 1초 로그인하고 합류하기</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="invite-accept-btn"
                disabled={accepting}
                onClick={() => void handleAccept()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] text-[14.5px] font-bold text-[#FAFBF9] shadow-[0_14px_28px_-14px_rgba(27,67,50,0.55)] transition-colors hover:bg-[#245741] disabled:opacity-60"
              >
                {accepting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>운영진으로 합류하고 운영 룸 열기</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <p className="text-center text-[11.5px] text-[#7C8C83]">
              1회용 초대 링크이며, 수락 완료 후 자동으로 만료됩니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
