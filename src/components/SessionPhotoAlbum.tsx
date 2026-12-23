"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Download,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionPhotoItem } from "@/lib/types";

interface SessionPhotoAlbumProps {
  sessionId: string;
  sessionTitle: string;
  canUpload: boolean;
  canManageAll: boolean;
  compactHeader?: boolean;
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/avif") {
    return file;
  }
  if (file.size <= 1.8 * 1024 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2048;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function SessionPhotoAlbum({
  sessionId,
  sessionTitle,
  canUpload,
  canManageAll,
  compactHeader = false,
}: SessionPhotoAlbumProps) {
  const {
    currentUser,
    isAuthenticated,
    getPhotosBySessionId,
    uploadSessionPhoto,
    deleteSessionPhoto,
    openAuthModal,
    showToast,
  } = useApp();

  const photos = getPhotosBySessionId(sessionId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<SessionPhotoItem | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    if (!isAuthenticated) {
      openAuthModal("현장 사진을 올리려면 먼저 로그인해 주세요.");
      return;
    }

    setUploading(true);
    try {
      for (const rawFile of files.slice(0, 5)) {
        if (!rawFile.type.startsWith("image/")) {
          showToast("이미지 파일만 업로드할 수 있습니다.", "error");
          continue;
        }
        if (rawFile.size > 10 * 1024 * 1024) {
          showToast("10MB 이하 이미지만 업로드할 수 있습니다.", "error");
          continue;
        }
        const prepared = await compressImageIfNeeded(rawFile);
        await uploadSessionPhoto(sessionId, prepared, caption);
      }
      setCaption("");
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadOriginal = async (photo: SessionPhotoItem) => {
    try {
      const res = await fetch(photo.publicUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backtoraw-${photo.id.slice(0, 8)}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("원본 사진을 저장했습니다.", "dark");
    } catch {
      window.open(photo.publicUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleDelete = async (photo: SessionPhotoItem) => {
    setDeletingId(photo.id);
    try {
      const res = await deleteSessionPhoto(photo.id);
      if (res.ok && lightboxPhoto?.id === photo.id) {
        setLightboxPhoto(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      id="photos"
      data-testid="session-photo-album"
      className="space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {!compactHeader && (
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5A5D62]">
              SHARED PHOTO ALBUM
            </p>
          )}
          <h2 className="mt-0.5 font-display text-[19px] font-extrabold tracking-[-0.025em] text-[#0E0F10]">
            세션 공유 포토 앨범{" "}
            <span className="font-grotesk text-[15px] font-semibold tabular-nums text-[#8E9298]">
              {photos.length}
            </span>
          </h2>
        </div>

        {canUpload && (
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              data-testid="photo-upload-btn"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-3.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#E8451E] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? "업로드 중..." : "사진 올리기"}
            </button>
          </div>
        )}
      </div>

      {/* Optional Caption Input when eligible to upload */}
      {canUpload && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={140}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="사진과 함께 남길 한 줄 메모 (선택 · 최대 5장 동시 업로드)"
            className="h-9 flex-1 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 text-[12.5px] text-[#0E0F10] placeholder:text-[#8E9298] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none"
          />
        </div>
      )}

      {/* Photo Grid or Clean Empty State */}
      {photos.length === 0 ? (
        <div className="rounded-[6px] border border-dashed border-[#DCDAD3] bg-[#F5F4F0]/60 px-5 py-10 text-center">
          <Camera className="mx-auto h-6 w-6 text-[#8E9298]" />
          <p className="mt-2.5 text-[13.5px] font-bold text-[#0E0F10]">
            아직 올라온 현장 사진이 없습니다
          </p>
          <p className="mt-1 text-[12px] text-[#5A5D62] break-keep">
            {canUpload
              ? "세션 단체사진과 현장 순간을 올리면 참여자들이 원본 화질로 바로 저장할 수 있습니다."
              : "확정된 참여자와 호스트가 세션 당일·종료 후 현장 사진을 공유하는 공간입니다."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {photos.map((photo) => {
            const canDelete =
              canManageAll ||
              (isAuthenticated && photo.uploaderUserId === currentUser.id);
            return (
              <div
                key={photo.id}
                className="group relative overflow-hidden rounded-[6px] border border-[#E6E5E0] bg-[#F5F4F0]"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="block aspect-[4/3] w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]"
                >
                  <img
                    src={photo.publicUrl}
                    alt={photo.caption || `${sessionTitle} 현장 사진`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                </button>
                <div className="flex items-center justify-between gap-1.5 border-t border-[#E6E5E0] bg-white px-2.5 py-2 text-[11px]">
                  <span className="truncate font-semibold text-[#0E0F10]">
                    {photo.uploaderName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDownloadOriginal(photo)}
                      aria-label="원본 저장"
                      className="text-[#5A5D62] hover:text-[#0E0F10]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === photo.id}
                        onClick={() => void handleDelete(photo)}
                        aria-label="사진 삭제"
                        className="text-[#8E9298] hover:text-[#E8451E] disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Restrained Signature Viral Hook */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] pt-3 text-[11.5px] text-[#5A5D62]">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8E9298]">
          BACK TO RAW · SHARED ALBUM
        </span>
        <Link
          href="/new"
          className="inline-flex items-center gap-1 font-semibold text-[#0E0F10] hover:text-[#E8451E]"
        >
          나도 웰니스 세션 열기
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* LIGHTBOX VIEWER */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="사진 원본 보기"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0F10]/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-[8px] border border-[#2C2E33] bg-[#0E0F10] text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold">
                  {lightboxPhoto.uploaderName}
                </p>
                {lightboxPhoto.caption && (
                  <p className="truncate text-[12px] text-white/70">
                    {lightboxPhoto.caption}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadOriginal(lightboxPhoto)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-white px-3 text-[12px] font-bold text-[#0E0F10] transition-colors hover:bg-[#E8451E] hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  원본 저장
                </button>
                {(canManageAll ||
                  (isAuthenticated &&
                    lightboxPhoto.uploaderUserId === currentUser.id)) && (
                  <button
                    type="button"
                    disabled={deletingId === lightboxPhoto.id}
                    onClick={() => void handleDelete(lightboxPhoto)}
                    className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-white/20 px-2.5 text-[12px] font-semibold text-white/80 hover:border-[#E8451E] hover:text-[#E8451E]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    삭제
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="닫기"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-white/20 text-white/80 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex max-h-[72vh] items-center justify-center bg-black">
              <img
                src={lightboxPhoto.publicUrl}
                alt={lightboxPhoto.caption || sessionTitle}
                className="max-h-[72vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11px] text-white/60">
              <span className="font-mono uppercase tracking-[0.06em]">
                BACK TO RAW · {sessionTitle}
              </span>
              <Link
                href="/new"
                onClick={() => setLightboxPhoto(null)}
                className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#E8451E]"
              >
                나도 세션 열기
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
