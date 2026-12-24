"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { SessionPhotoItem, WellnessPillarId } from "@/lib/types";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

interface SessionPhotoAlbumProps {
  sessionId: string;
  sessionTitle: string;
  canUpload: boolean;
  canManageAll: boolean;
  compactHeader?: boolean;
  pillarId?: WellnessPillarId;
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
  pillarId = "move",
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
      openAuthModal("로그인 후 사진을 올릴 수 있습니다.");
      return;
    }

    setUploading(true);
    try {
      for (const rawFile of files.slice(0, 5)) {
        if (!rawFile.type.startsWith("image/")) {
          showToast("이미지 파일만 올릴 수 있습니다.", "error");
          continue;
        }
        if (rawFile.size > 10 * 1024 * 1024) {
          showToast("10MB 이하 이미지만 가능합니다.", "error");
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
      showToast("원본 저장 완료", "dark");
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
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[17px] font-bold tracking-[-0.025em] text-[#121F18]">
          포토 앨범{" "}
          <span className="font-grotesk text-[14.5px] font-bold tabular-nums text-[#2D6A4F]">
            {photos.length}
          </span>
        </h2>

        {canUpload && (
          <div>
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B4332] px-4 text-[12.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? "업로드 중" : "사진 올리기"}
            </button>
          </div>
        )}
      </div>

      {canUpload && (
        <input
          type="text"
          maxLength={140}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="한 줄 메모 (선택)"
          className="h-10 w-full rounded-full border border-[#121F18]/[0.1] bg-white px-4 text-[12.5px] text-[#121F18] placeholder:text-[#7C8C83] transition-colors focus:border-[#1B4332] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/20"
        />
      )}

      {photos.length === 0 ? (
        <div
          data-testid="photo-album-empty"
          className="flex flex-col items-center rounded-[20px] border border-dashed border-[#121F18]/[0.12] bg-[#FAFBF9] px-5 py-10 text-center"
        >
          <RawPebbleCharacter variant={pillarId} size={64} />
          <p className="mt-3 text-[14.5px] font-bold text-[#121F18]">
            아직 공유된 사진이 없어요
          </p>
          <p className="mt-1 text-[12.5px] text-[#53635A]">
            세션의 좋은 에너지를 첫 사진으로 남겨보세요.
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
                className="group relative overflow-hidden rounded-[14px] border border-[#121F18]/[0.06] bg-[#EEF4F0]"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="block aspect-[4/3] w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                >
                  <img
                    src={photo.publicUrl}
                    alt={photo.caption || `${sessionTitle} 현장 사진`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </button>
                <div className="flex items-center justify-between gap-1.5 border-t border-[#121F18]/[0.06] bg-white px-2.5 py-2 text-[11px]">
                  <span className="truncate font-semibold text-[#121F18]">
                    {photo.uploaderName}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDownloadOriginal(photo)}
                      aria-label="원본 저장"
                      className="text-[#53635A] transition-colors hover:text-[#1B4332]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === photo.id}
                        onClick={() => void handleDelete(photo)}
                        aria-label="사진 삭제"
                        className="text-[#7C8C83] transition-colors hover:text-[#B84A32] disabled:opacity-40"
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

      {/* LIGHTBOX */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="사진 원본 보기"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#121F18]/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-[22px] border border-white/10 bg-[#121F18] text-[#FAFBF9] shadow-[0_28px_64px_-20px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[#FAFBF9]">
                  {lightboxPhoto.uploaderName}
                </p>
                {lightboxPhoto.caption && (
                  <p className="truncate text-[12px] text-white/70">
                    {lightboxPhoto.caption}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadOriginal(lightboxPhoto)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-bold text-[#121F18] transition-colors hover:bg-[#1B4332] hover:text-[#FAFBF9]"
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
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-white/20 px-3 text-[12px] font-semibold text-white/85 transition-colors hover:border-[#B84A32] hover:bg-[#B84A32] hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    삭제
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="닫기"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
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

            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[11.5px] text-white/65">
              <span className="truncate">{sessionTitle}</span>
              <Link
                href="/new"
                onClick={() => setLightboxPhoto(null)}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-white transition-colors hover:text-[#C9DFD2]"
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
