"use client";

import React, { useMemo } from "react";

interface DateTimeSplitInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  required?: boolean;
  idPrefix?: string;
  className?: string;
}

const HOUR_OPTIONS: Array<{ value: string; label: string }> = Array.from(
  { length: 24 },
  (_, h) => {
    const hh = String(h).padStart(2, "0");
    let suffix = "";
    if (h === 0) suffix = "자정";
    else if (h < 12) suffix = `오전 ${h}시`;
    else if (h === 12) suffix = "정오";
    else suffix = `오후 ${h - 12}시`;
    return { value: hh, label: `${hh}시 (${suffix})` };
  }
);

const BASE_MINUTE_OPTIONS: string[] = Array.from({ length: 12 }, (_, idx) =>
  String(idx * 5).padStart(2, "0")
);

function parseLocalDateTime(raw: string): {
  datePart: string;
  hourPart: string;
  minutePart: string;
} {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec((raw ?? "").trim());
  if (match) {
    return {
      datePart: match[1],
      hourPart: match[2],
      minutePart: match[3],
    };
  }
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    datePart: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    hourPart: "09",
    minutePart: "00",
  };
}

const controlCls =
  "w-full min-w-0 rounded-[6px] border border-[#DCDAD3] bg-[#F5F4F0] px-3 py-2 text-[13px] font-medium tabular-nums text-[#0E0F10] transition-colors focus:border-[#0E0F10] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0F10]";

export function DateTimeSplitInput({
  value,
  onChange,
  required = false,
  idPrefix = "dt",
  className = "",
}: DateTimeSplitInputProps) {
  const { datePart, hourPart, minutePart } = useMemo(
    () => parseLocalDateTime(value),
    [value]
  );

  const minuteOptions = useMemo(() => {
    if (
      /^\d{2}$/.test(minutePart) &&
      Number(minutePart) >= 0 &&
      Number(minutePart) <= 59 &&
      !BASE_MINUTE_OPTIONS.includes(minutePart)
    ) {
      return [...BASE_MINUTE_OPTIONS, minutePart].sort(
        (a, b) => Number(a) - Number(b)
      );
    }
    return BASE_MINUTE_OPTIONS;
  }, [minutePart]);

  const emit = (nextDate: string, nextHour: string, nextMinute: string) => {
    if (!nextDate) {
      onChange("");
      return;
    }
    onChange(`${nextDate}T${nextHour}:${nextMinute}`);
  };

  return (
    <div
      data-testid={`${idPrefix}-split-datetime`}
      className={`grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1.05fr)_minmax(0,0.75fr)] ${className}`}
    >
      <input
        id={`${idPrefix}-date`}
        type="date"
        required={required}
        aria-label="날짜 선택"
        value={datePart}
        onChange={(e) => emit(e.target.value, hourPart, minutePart)}
        className={`${controlCls} col-span-2 sm:col-span-1`}
      />
      <select
        id={`${idPrefix}-hour`}
        required={required}
        aria-label="시 선택"
        value={hourPart}
        onChange={(e) => emit(datePart, e.target.value, minutePart)}
        className={controlCls}
      >
        {HOUR_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <select
        id={`${idPrefix}-minute`}
        required={required}
        aria-label="분 선택"
        value={minutePart}
        onChange={(e) => emit(datePart, hourPart, e.target.value)}
        className={controlCls}
      >
        {minuteOptions.map((mm) => (
          <option key={mm} value={mm}>
            {mm}분
          </option>
        ))}
      </select>
    </div>
  );
}
