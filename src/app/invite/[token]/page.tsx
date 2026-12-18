"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ShieldCheck, Loader2, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { PILLAR_CONFIG, SessionPillar } from "@/lib/types";

interface InvitePreview {
  ok: boolean;
  message?: string;
  status?: string;
  role?: "manager" | "staff";
  invited_label?: string;
  session_id?: string;
  session_title?: string;
  session_pillar?: SessionPillar;
  host_name?: string;
}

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
    const load = async () => {
      const supabase = createClient();
      if (!supabase) {
        setPreview({ ok: false, message: "실서버 연결이 필요합니다." });
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.rpc("get_cohost_invite_preview", {
        p_token: token,
      });
      if (error) {
        setPreview({ ok: false, message: "유효하지 않은 초대 링크입니다." });
      } else {
        setPreview(data as InvitePreview);
      }
      setLoading(false);
    };
    void load();
  }, [token]);

  const handleAccept = async () => {
    if (!isAuthenticated) {
      openAuthModal("공동 운영진 초대를 수락하려면 5초 로그인해 주세요.");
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
        setErrorMsg(error?.message || data?.message || "초대 수락에 실패했습니다.");
        return;
      }
      await refreshData();
      showToast(data.message || "공동 운영진으로 합류했습니다!", "volt");
      router.push(`/studio/sessions/${data.session_id}`);
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#696D73]">
        <Loader2 className="mx-auto h-5 w-5 animate-spin" />
        <p className="mt-2">초대 정보를 확인하는 중...</p>
      </div>
    );
  }

  if (!preview || !preview.ok) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8">
          <AlertCircle className="mx-auto h-8 w-8 text-[#E8451E]" />
          <h1 className="mt-3 font-display text-[19px] font-extrabold text-[#0E0F10]">
            초대 링크를 사용할 수 없습니다
          </h1>
          <p className="mt-1.5 text-[13px] text-[#5A5D62]">
            {preview?.message || "만료되었거나 잘못된 초대 링크입니다."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E8451E]"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const pillar = PILLAR_CONFIG[preview.session_pillar ?? "event"];
  const isPending = preview.status === "pending";

  return (
    <div className="mx-auto max-w-md px-4 py-14 pb-24">
      <div className="overflow-hidden rounded-[8px] border border-[#E6E5E0] bg-white p-7">
        <div className="text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] text-[#0E0F10]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <p className="mt-3 inline-flex items-center justify-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5D62]">
            <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
            BACK TO RAW · 공동 운영진 초대
          </p>
          <h1 className="mt-1.5 font-display text-[21px] font-extrabold tracking-[-0.03em] text-[#0E0F10] break-keep">
            {preview.session_title}
          </h1>
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <span className="rounded-[4px] border border-[#DCDAD3] bg-[#F5F4F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E0F10]">
              {pillar.fullLabel}
            </span>
            <span className="rounded-[4px] bg-[#0E0F10] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {preview.role === "manager" ? "매니저 (운영진)" : "스태프 / 페이서"}
            </span>
          </div>
          {preview.host_name && (
            <p className="mt-2.5 text-[13px] text-[#5A5D62]">
              대표 호스트: <strong className="font-bold text-[#0E0F10]">{preview.host_name}</strong>
            </p>
          )}
        </div>

        <div className="mt-5 rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 text-[12px] leading-relaxed text-[#5A5D62] space-y-1">
          <p className="font-bold text-[#0E0F10]">부여되는 권한</p>
          {preview.role === "manager" ? (
            <p>• 참가자 입금·가입 승인, 회차별 출석 체크, 전체 공지 작성, 번개 모임 개설</p>
          ) : (
            <p>• 참가자 명단·페이스 조별 확인, 현장 출석 체크 & 회차별 출석부 기록</p>
          )}
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-[6px] border border-[#E8451E]/35 bg-[#E8451E]/[0.06] px-3.5 py-2.5 text-[12px] font-medium text-[#B93212]">
            {errorMsg}
          </div>
        )}

        <div className="mt-6">
          {!isPending ? (
            <div className="rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0] p-4 text-center text-[13px] font-medium text-[#5A5D62]">
              <CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-[#0E0F10]" />
              이미 사용 완료된 1회용 초대 링크입니다.
            </div>
          ) : (
            <button
              type="button"
              disabled={accepting}
              onClick={handleAccept}
              className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0E0F10] py-3.5 text-[14px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-60"
            >
              {accepting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isAuthenticated
                ? "공동 운영진 수락하고 콘솔 열기"
                : "5초 로그인 후 초대 수락하기"}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
