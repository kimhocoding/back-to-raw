import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { RawPebbleCharacter } from "@/components/RawPebbleCharacter";

export default function NotFound() {
  return (
    <div className="pine-mist-backdrop min-h-screen bg-[#FAFBF9]">
      <div className="mx-auto max-w-lg px-4 pb-24 pt-16 text-center sm:px-6">
        <div className="space-y-5 rounded-[28px] border border-[#121F18]/[0.08] bg-white p-8 shadow-[0_24px_54px_-28px_rgba(18,31,24,0.18)] sm:p-10">
          <div className="flex justify-center">
            <RawPebbleCharacter variant="default" size={64} />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF4F0] px-3.5 py-1 font-jakarta text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#1B4332]">
            ERROR 404 · PAGE NOT FOUND
          </div>

          <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.035em] text-[#121F18] break-keep sm:text-[28px]">
            요청하신 페이지를 찾을 수 없어요
          </h1>

          <p className="text-[14px] leading-relaxed text-[#53635A] break-keep">
            주소가 변경되었거나 이미 종료·삭제된 세션일 수 있어요. 지금 열려 있는 전국 웰니스 세션을 둘러보세요.
          </p>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <Link
              href="/explore"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] px-6 text-[13.5px] font-bold text-[#FAFBF9] transition-colors hover:bg-[#245741]"
            >
              <Compass className="h-4 w-4" />
              캘린더 둘러보기
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#121F18]/[0.12] bg-white px-6 text-[13px] font-semibold text-[#121F18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332]"
            >
              <ArrowLeft className="h-4 w-4" />
              홈으로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
