"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, ExternalLink } from "lucide-react";
import { useApp } from "@/lib/store";
import { HOST_TYPE_LABELS, HostProfile, HostType } from "@/lib/types";

function HostProfileForm({
  profile,
  onSave,
}: {
  profile: HostProfile;
  onSave: (patch: Partial<HostProfile>) => Promise<void>;
}) {
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [hostType, setHostType] = useState<HostType>(profile.hostType);
  const [tagline, setTagline] = useState(profile.tagline);
  const [bio, setBio] = useState(profile.bio);
  const [instagramHandle, setInstagramHandle] = useState(profile.instagramHandle);
  const [bankInfo, setBankInfo] = useState(profile.bankInfo);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handle
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 28);
    void onSave({
      name: name.trim() || profile.name,
      handle: cleanHandle || profile.handle,
      hostType,
      tagline: tagline.trim(),
      bio: bio.trim(),
      instagramHandle: instagramHandle.trim().replace(/^@+/, ""),
      bankInfo: bankInfo.trim(),
    });
  };

  const inputCls =
    "w-full rounded-xl border border-black/[0.09] bg-[#FAFAFA] px-3.5 py-2.5 text-[13px] text-[#131517] outline-none transition focus:border-black/25 focus:bg-white";

  return (
    <form
      onSubmit={handleSave}
      className="space-y-4 rounded-[22px] border border-black/[0.06] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.025)]"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
            호스트/크루명
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
            고유 핸들 (back-to-raw.vercel.app/@핸들)
          </label>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className={`${inputCls} font-mono`}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
            호스트 유형
          </label>
          <select
            value={hostType}
            onChange={(e) => setHostType(e.target.value as HostType)}
            className={inputCls}
          >
            {(Object.keys(HOST_TYPE_LABELS) as HostType[]).map((k) => (
              <option key={k} value={k}>
                {HOST_TYPE_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
            인스타그램 핸들
          </label>
          <input
            type="text"
            value={instagramHandle}
            onChange={(e) => setInstagramHandle(e.target.value)}
            placeholder="instagram_id"
            className={`${inputCls} font-mono`}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
          한 줄 슬로건
        </label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
          호스트 소개 & 경력
        </label>
        <textarea
          rows={4}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label className="mb-1 block text-[12px] font-medium text-[#696D73]">
          기본 정산 계좌 안내 (유료·보증금 세션에 자동 입력)
        </label>
        <input
          type="text"
          value={bankInfo}
          onChange={(e) => setBankInfo(e.target.value)}
          placeholder="예: 토스뱅크 1000-0000-0000 (예금주)"
          className={inputCls}
        />
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#131517] py-3 text-[14px] font-medium text-white transition hover:bg-[#2C2F33]"
      >
        <Save className="h-4 w-4" />
        프로필 저장
      </button>
    </form>
  );
}

export default function HostProfileSettingsPage() {
  const { myHostProfile, updateHostProfile } = useApp();

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="font-semibold">먼저 세션을 만들어 호스트 캘린더를 생성해 주세요.</p>
        <Link
          href="/studio/new"
          className="mt-4 inline-flex rounded-xl bg-[#131517] px-5 py-2.5 text-sm font-medium text-white"
        >
          첫 세션 만들기
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#131517]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[12px] text-[#696D73]">링크인바이오 캘린더 설정</p>
            <h1 className="text-[20px] font-semibold text-[#131517]">호스트 프로필</h1>
          </div>
        </div>
        <Link
          href={`/@${myHostProfile.handle}`}
          className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-3.5 py-1.5 font-mono text-[12px] font-medium text-[#131517] hover:bg-black/[0.09]"
        >
          /@{myHostProfile.handle} <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Keyed sub-form prevents stale empty state after async profile hydration */}
      <HostProfileForm
        key={myHostProfile.id}
        profile={myHostProfile}
        onSave={updateHostProfile}
      />
    </div>
  );
}
