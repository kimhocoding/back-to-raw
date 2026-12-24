"use client";

import React, { useMemo } from "react";

interface DurationSplitInputProps {
  value: number;
  onChange: (nextMinutes: number) => void;
  maxHours?: number;
  idPrefix?: string;
  className?: string;
}

const BASE_MINUTE_OPTIONS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const selectCls =
  "h-[42px] w-full min-w-0 rounded-[11px] border border-[#121F18]/[0.10] bg-[#F7F9F7] px-3 text-[13px] font-medium tabular-nums text-[#121F18] transition-colors focus:border-[#1B4332] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/25";

export function DurationSplitInput({
  value,
  onChange,
  maxHours = 24,
  idPrefix = "duration",
  className = "",
}: DurationSplitInputProps) {
  const safeTotal = Number.isFinite(value) && value > 0 ? Math.round(value) : 90;
  const clampedHours = Math.min(maxHours, Math.floor(safeTotal / 60));
  const rawMinutes = clampedHours >= maxHours ? 0 : safeTotal % 60;

  const hourOptions = useMemo(
    () => Array.from({ length: maxHours + 1 }, (_, h) => h),
    [maxHours]
  );

  const minuteOptions = useMemo(() => {
    if (
      rawMinutes >= 0 &&
      rawMinutes <= 59 &&
      !BASE_MINUTE_OPTIONS.includes(rawMinutes)
    ) {
      return [...BASE_MINUTE_OPTIONS, rawMinutes].sort((a, b) => a - b);
    }
    return BASE_MINUTE_OPTIONS;
  }, [rawMinutes]);

  const emit = (nextHours: number, nextMinutes: number) => {
    const h = Math.max(0, Math.min(maxHours, nextHours));
    const m = h >= maxHours ? 0 : Math.max(0, Math.min(59, nextMinutes));
    let total = h * 60 + m;
    if (total <= 0) {
      total = 15;
    }
    onChange(total);
  };

  return (
    <div
      data-testid={`${idPrefix}-split-duration`}
      className={`grid grid-cols-2 gap-2 ${className}`}
    >
      <select
        id={`${idPrefix}-hours`}
        aria-label="소요 시간 (시간)"
        value={clampedHours}
        onChange={(e) => emit(Number(e.target.value), rawMinutes)}
        className={selectCls}
      >
        {hourOptions.map((h) => (
          <option key={h} value={h}>
            {h}시간
          </option>
        ))}
      </select>
      <select
        id={`${idPrefix}-minutes`}
        aria-label="소요 시간 (분)"
        value={rawMinutes}
        disabled={clampedHours >= maxHours}
        onChange={(e) => emit(clampedHours, Number(e.target.value))}
        className={`${selectCls} disabled:opacity-50`}
      >
        {minuteOptions.map((m) => (
          <option key={m} value={m}>
            {m}분
          </option>
        ))}
      </select>
    </div>
  );
}
