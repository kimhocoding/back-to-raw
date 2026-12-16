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
        <div className="rounded-[24px] border border-black/[0.07] bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-9 w-9 text-rose-500" />
          <h1 className="mt-3 text-[18px] font-semibold text-[#131517]">
            초대 링크를 사용할 수 없습니다
          </h1>
          <p className="mt-1.5 text-[13px] text-[#696D73]">
            {preview?.message || "만료되었거나 잘못된 초대 링크입니다."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#131517] px-5 py-2.5 text-[13px] font-medium text-white"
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
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="overflow-hidden rounded-[26px] border border-black/[0.08] bg-white p-7 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.14)]">
        <div className="text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.05] text-[#131517]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <p className="mt-3 text-[12px] font-medium text-[#696D73]">
            Back to Raw · 공동 운영진 초대
          </p>
          <h1 className="mt-1 text-[21px] font-semibold tracking-tight text-[#131517]">
            {preview.session_title}
          </h1>
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pillar.pillClass}`}>
              {pillar.fullLabel}
            </span>
            <span className="rounded-full bg-[#131517] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {preview.role === "manager" ? "매니저 (운영진)" : "스태프 / 페이서"}
            </span>
          </div>
          {preview.host_name && (
            <p className="mt-2 text-[13px] text-[#696D73]">
              대표 호스트: <strong className="text-[#131517]">{preview.host_name}</strong>
            </p>
          )}
        </div>

        <div className="mt-5 rounded-2xl bg-[#FAFAFA] p-4 text-[12px] leading-relaxed text-[#474B52] space-y-1">
          <p className="font-semibold text-[#131517]">부여되는 권한</p>
          {preview.role === "manager" ? (
            <p>• 참가자 입금·가입 승인, 회차별 출석 체크, 전체 공지 작성, 번개 모임 개설</p>
          ) : (
            <p>• 참가자 명단·페이스 조별 확인, 현장 출석 체크 & 회차별 출석부 기록</p>
          )}
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="mt-6">
          {!isPending ? (
            <div className="rounded-xl bg-black/[0.04] p-4 text-center text-[13px] font-medium text-[#696D73]">
              <CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-emerald-600" />
              이미 사용 완료된 1회용 초대 링크입니다.
            </div>
          ) : (
            <button
              type="button"
              disabled={accepting}
              onClick={handleAccept}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#131517] py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#2C2F33] disabled:opacity-60"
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
