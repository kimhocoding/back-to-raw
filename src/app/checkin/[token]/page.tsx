"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  Loader2,
  MapPin,
  RefreshCw,
  ScanBarcode,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  BarcodeScannerModal,
  BarcodeScanResult,
} from "@/components/BarcodeScannerModal";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";
import { useApp } from "@/lib/store";

interface StaffCheckinAttendee {
  registrationId: string;
  displayName: string;
  status: "confirmed" | "attended";
  checkedInAt: string | null;
  checkinCode: string;
}

interface StaffCheckinManifest {
  session: {
    id: string;
    title: string;
    date: string;
    time: string;
    locationName: string;
  };
  attendees: StaffCheckinAttendee[];
}

function formatCheckedTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function StaffCheckinPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : "";
  const { showToast } = useApp();

  const [manifest, setManifest] = useState<StaffCheckinManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadManifest = useCallback(async () => {
    if (!token) {
      setErrorMsg("유효하지 않은 체크인 링크입니다.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/checkin/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        session?: StaffCheckinManifest["session"];
        attendees?: StaffCheckinAttendee[];
      };
      if (!res.ok || !json.ok || !json.session) {
        setManifest(null);
        setErrorMsg(
          json.message || "유효하지 않거나 만료된 스태프 체크인 링크입니다."
        );
        return;
      }
      setManifest({
        session: json.session,
        attendees: json.attendees ?? [],
      });
    } catch {
      setErrorMsg("체크인 명단을 불러오는 중 네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch(`/api/checkin/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          session?: StaffCheckinManifest["session"];
          attendees?: StaffCheckinAttendee[];
        };
        if (cancelled) return;
        if (!res.ok || !json.ok || !json.session) {
          setManifest(null);
          setErrorMsg(
            json.message || "유효하지 않거나 만료된 스태프 체크인 링크입니다."
          );
          return;
        }
        setManifest({
          session: json.session,
          attendees: json.attendees ?? [],
        });
      } catch {
        if (!cancelled) {
          setErrorMsg("체크인 명단을 불러오는 중 네트워크 오류가 발생했습니다.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const attendedCount = useMemo(
    () =>
      (manifest?.attendees ?? []).filter((a) => a.status === "attended").length,
    [manifest]
  );

  const filteredAttendees = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = manifest?.attendees ?? [];
    if (!q) return list;
    return list.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.checkinCode.toLowerCase().includes(q)
    );
  }, [manifest, query]);

  const handleToggleAttendee = async (att: StaffCheckinAttendee) => {
    if (busyId) return;
    const nextStatus = att.status === "attended" ? "confirmed" : "attended";
    setBusyId(att.registrationId);
    try {
      const res = await fetch(`/api/checkin/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationId: att.registrationId,
          status: nextStatus,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: "confirmed" | "attended";
        checkedInAt?: string | null;
        message?: string;
      };
      if (!res.ok || !json.ok) {
        showToast(json.message || "출석 처리에 실패했습니다.", "error");
        return;
      }
      setManifest((prev) =>
        prev
          ? {
              ...prev,
              attendees: prev.attendees.map((row) =>
                row.registrationId === att.registrationId
                  ? {
                      ...row,
                      status: json.status ?? nextStatus,
                      checkedInAt: json.checkedInAt ?? null,
                    }
                  : row
              ),
            }
          : prev
      );
      showToast(json.message || "출석 상태를 변경했습니다.", "volt");
    } catch {
      showToast("네트워크 오류가 발생했습니다.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleBarcodeDetect = useCallback(
    async (code: string): Promise<BarcodeScanResult> => {
      try {
        const res = await fetch(`/api/checkin/${encodeURIComponent(token)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkinCode: code }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          registrationId?: string;
          displayName?: string;
          status?: "confirmed" | "attended";
          checkedInAt?: string | null;
          message?: string;
        };
        if (!res.ok || !json.ok) {
          return {
            ok: false,
            message: json.message || "일치하는 참가자를 찾을 수 없습니다.",
          };
        }
        if (json.registrationId) {
          setManifest((prev) =>
            prev
              ? {
                  ...prev,
                  attendees: prev.attendees.map((row) =>
                    row.registrationId === json.registrationId
                      ? {
                          ...row,
                          status: "attended",
                          checkedInAt: json.checkedInAt ?? new Date().toISOString(),
                        }
                      : row
                  ),
                }
              : prev
          );
        }
        showToast(json.message || "바코드 출석 완료!", "volt");
        return {
          ok: true,
          attendeeName: json.displayName,
          statusLabel: "출석 완료",
          message: json.message || `${json.displayName || "참가자"}님 출석 완료!`,
        };
      } catch {
        return {
          ok: false,
          message: "출석 처리 중 네트워크 오류가 발생했습니다.",
        };
      }
    },
    [token, showToast]
  );

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#FAFBF9] px-4">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#53635A]">
          <Loader2 className="h-4 w-4 animate-spin text-[#1B4332]" />
          체크인 명단을 불러오는 중...
        </div>
      </div>
    );
  }

  if (errorMsg || !manifest) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center bg-[#FAFBF9] px-4 py-14">
        <div
          data-testid="staff-checkin-invalid"
          className="w-full max-w-md rounded-[26px] border border-[#121F18]/[0.08] bg-white p-8 text-center shadow-[0_20px_50px_-28px_rgba(18,31,24,0.18)]"
        >
          <div className="flex justify-center">
            <RawPebbleCharacter variant="default" size={60} />
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EF] px-3 py-1 text-[11px] font-bold text-[#B84A32]">
            <AlertCircle className="h-3.5 w-3.5" />
            링크 만료 또는 오류
          </span>
          <h1 className="mt-3 font-display text-[20px] font-extrabold text-[#121F18]">
            체크인 링크를 열 수 없어요
          </h1>
          <p className="mt-1.5 text-[13px] leading-[1.6] text-[#53635A] break-keep">
            {errorMsg || "유효하지 않거나 만료된 스태프 체크인 링크입니다."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#1B4332] px-5 text-[13px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
          >
            홈으로 이동
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBF9] pb-24">
      <div className="mx-auto max-w-[520px] px-4 pt-6 sm:pt-8">
        {/* Session Header Card */}
        <section className="rounded-[24px] border border-[#121F18]/[0.08] bg-white p-5 shadow-[0_16px_40px_-24px_rgba(18,31,24,0.16)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-1 text-[11px] font-extrabold text-[#FAFBF9]">
              <ShieldCheck className="h-3.5 w-3.5" />
              스태프 체크인 전용
            </span>
            <button
              type="button"
              onClick={() => void loadManifest()}
              aria-label="명단 새로고침"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#121F18]/[0.08] bg-[#FAFBF9] text-[#53635A] transition-colors hover:border-[#1B4332]/40 hover:text-[#1B4332]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <h1 className="mt-3 font-display text-[20px] font-extrabold leading-snug tracking-[-0.03em] text-[#121F18] break-keep">
            {manifest.session.title}
          </h1>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-[#53635A]">
            <span className="font-grotesk font-semibold tabular-nums">
              {manifest.session.date} {manifest.session.time}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
              {manifest.session.locationName}
            </span>
          </div>

          {/* Primary Camera Barcode Scan CTA */}
          <div className="mt-5 rounded-[20px] bg-[#122D21] p-4 text-center text-[#FAFBF9]">
            <div className="mx-auto max-w-[260px] rounded-[14px] border border-dashed border-white/25 px-4 py-4">
              <p className="text-[11.5px] font-medium text-[#B5CFC0]">
                게스트 바코드를 프레임에 맞춰주세요
              </p>
              <div className="mx-auto mt-2.5 h-[2px] w-36 rounded-full bg-[#9FD3B8]" />
            </div>

            <button
              type="button"
              data-testid="staff-open-scanner-btn"
              onClick={() => setScannerOpen(true)}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-[14px] font-extrabold text-[#122D21] transition-colors hover:bg-[#EEF4F0]"
            >
              <ScanBarcode className="h-4 w-4 text-[#1B4332]" />
              카메라 바코드 스캔
            </button>
          </div>
        </section>

        {/* Counter + Search */}
        <div className="mt-5 flex items-center justify-between px-1">
          <p className="font-display text-[14.5px] font-extrabold tabular-nums text-[#121F18]">
            출석 완료{" "}
            <span className="text-[#1B4332]">{attendedCount}</span> /{" "}
            {manifest.attendees.length}명
          </p>
          <span className="text-[11.5px] font-semibold text-[#7C8C83]">
            실시간 동기화
          </span>
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8C83]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="참가자 이름 또는 체크인 코드 검색"
            className="h-11 w-full rounded-[14px] border border-[#121F18]/[0.09] bg-white pl-10 pr-4 text-[13.5px] text-[#121F18] placeholder:text-[#7C8C83] focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
          />
        </div>

        {/* Attendee Check-in List (No PII: displayName + status + checkinCode only) */}
        <div className="mt-3 space-y-2">
          {filteredAttendees.length === 0 ? (
            <div className="rounded-[18px] border border-[#121F18]/[0.08] bg-white px-5 py-10 text-center text-[13px] text-[#7C8C83]">
              표시할 확정 참가자가 없습니다.
            </div>
          ) : (
            filteredAttendees.map((att) => {
              const isAttended = att.status === "attended";
              const isBusy = busyId === att.registrationId;
              const checkedLabel = formatCheckedTime(att.checkedInAt);
              return (
                <div
                  key={att.registrationId}
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-[#121F18]/[0.08] bg-white px-4 py-3 shadow-[0_8px_20px_-18px_rgba(18,31,24,0.16)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-extrabold text-[#121F18]">
                      {att.displayName}
                    </p>
                    <p className="mt-0.5 text-[11.5px] tabular-nums text-[#7C8C83]">
                      {isAttended
                        ? `${checkedLabel ? `${checkedLabel} ` : ""}출석 완료`
                        : "도착 대기 중"}
                      {att.checkinCode ? ` · ${att.checkinCode}` : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleAttendee(att)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-4 text-[12.5px] font-bold transition-colors disabled:opacity-50 ${
                      isAttended
                        ? "bg-[#EEF4F0] text-[#1B4332] hover:bg-[#DCECE2]"
                        : "bg-[#1B4332] text-[#FAFBF9] hover:bg-[#245741]"
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isAttended ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : null}
                    <span>{isAttended ? "출석 완료" : "출석 체크"}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Scoped Permission Notice */}
        <p className="mt-6 rounded-[14px] border border-[#121F18]/[0.07] bg-[#F3F6F4] px-4 py-3 text-center text-[11.5px] font-medium text-[#53635A] break-keep">
          입금·알림톡·세션 수정 권한 없이 현장 출석 체크만 허용되는 전용 화면입니다.
        </p>
      </div>

      {scannerOpen && (
        <BarcodeScannerModal
          sessionTitle={manifest.session.title}
          onDetectCode={handleBarcodeDetect}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
