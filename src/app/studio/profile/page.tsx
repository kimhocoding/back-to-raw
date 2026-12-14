"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, ExternalLink } from "lucide-react";
import { useApp } from "@/lib/store";
import { HOST_TYPE_LABELS, HostType } from "@/lib/types";

export default function HostProfileSettingsPage() {
  const { myHostProfile, updateHostProfile } = useApp();

  const [name, setName] = useState(myHostProfile?.name ?? "");
  const [handle, setHandle] = useState(myHostProfile?.handle ?? "");
  const [hostType, setHostType] = useState<HostType>(
    myHostProfile?.hostType ?? "influencer"
  );
  const [tagline, setTagline] = useState(myHostProfile?.tagline ?? "");
  const [bio, setBio] = useState(myHostProfile?.bio ?? "");
  const [instagramHandle, setInstagramHandle] = useState(
    myHostProfile?.instagramHandle ?? ""
  );
  const [bankInfo, setBankInfo] = useState(myHostProfile?.bankInfo ?? "");

  if (!myHostProfile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="font-black">먼저 세션을 개설해 호스트 프로필을 만들어 주세요.</p>
        <Link
          href="/studio/new"
          className="mt-4 inline-flex bg-[#0A0A0A] px-5 py-2.5 font-mono text-sm font-bold text-white"
        >
          첫 세션 개설하기
        </Link>
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handle
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 28);
    updateHostProfile({
      name: name.trim() || myHostProfile.name,
      handle: cleanHandle || myHostProfile.handle,
      hostType,
      tagline: tagline.trim(),
      bio: bio.trim(),
      instagramHandle: instagramHandle.trim(),
      bankInfo: bankInfo.trim(),
    });
  };

  const inputCls =
    "w-full border border-[#0A0A0A] bg-[#F6F6F2] px-3.5 py-2.5 text-sm text-[#0A0A0A] outline-none focus:bg-white";

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 space-y-5">
      <div className="flex items-center justify-between border-b border-[#0A0A0A] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/studio"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#0A0A0A] bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase text-[#FF4500]">
              LINK-IN-BIO SETTINGS
            </p>
            <h1 className="text-xl font-black text-[#0A0A0A]">호스트 프로필 설정</h1>
          </div>
        </div>
        <Link
          href={`/@${myHostProfile.handle}`}
          className="inline-flex items-center gap-1 border border-[#0A0A0A] bg-white px-3.5 py-2 font-mono text-[11px] font-bold text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
        >
          /@{myHostProfile.handle} <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 border border-[#0A0A0A] bg-white p-6 shadow-[5px_5px_0px_#0A0A0A]"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-black">호스트/크루명</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-black">
              고유 핸들 (backtoraw.kr/@핸들)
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
            <label className="mb-1 block text-[12px] font-black">호스트 유형</label>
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
            <label className="mb-1 block text-[12px] font-black">인스타그램 핸들</label>
            <input
              type="text"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              placeholder="@instagram"
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-black">한 줄 슬로건</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-black">호스트 소개 & 경력</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-black">
            기본 입금 계좌 (세션 개설 시 자동 입력)
          </label>
          <input
            type="text"
            value={bankInfo}
            onChange={(e) => setBankInfo(e.target.value)}
            className={`${inputCls} font-mono`}
          />
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 bg-[#0A0A0A] py-3.5 font-mono text-sm font-bold text-white hover:bg-[#FF4500]"
        >
          <Save className="h-4 w-4" /> 변경사항 저장
        </button>
      </form>
    </div>
  );
}
