import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 pt-16 pb-24 sm:px-6 text-center">
      <div className="rounded-[8px] border border-[#E6E5E0] bg-white p-8 sm:p-10 space-y-5">
        <div className="inline-flex items-center gap-2 font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#5A5D62]">
          <span className="h-[5px] w-[5px] bg-[#E8451E]" aria-hidden="true" />
          ERROR 404 · PAGE NOT FOUND
        </div>

        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-[#0E0F10] break-keep">
          요청하신 페이지를 찾을 수 없습니다
        </h1>

        <p className="text-[14px] leading-relaxed text-[#5A5D62] break-keep">
          주소가 변경되었거나 이미 종료·삭제된 세션일 수 있습니다. 서울에서 지금 모집 중인 다른 세션을 둘러보세요.
        </p>

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[#0E0F10] px-5 py-3 text-[13.5px] font-bold text-white transition-colors hover:bg-[#E8451E]"
          >
            <Compass className="h-4 w-4" /> 서울 세션 탐색하기
          </Link>
          <Link
            href="/hosts"
            className="inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-[#DCDAD3] bg-white px-5 py-3 text-[13px] font-semibold text-[#0E0F10] transition-colors hover:border-[#0E0F10]"
          >
            <ArrowLeft className="h-4 w-4" /> 크루 · 호스트 보기
          </Link>
        </div>
      </div>
    </div>
  );
}
