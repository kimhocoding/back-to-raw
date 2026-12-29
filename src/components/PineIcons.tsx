import React from "react";
import type { WellnessPillarId } from "@/lib/types";

export type FlowStepIconId =
  | "create"
  | "share"
  | "manage"
  | "alimtalk"
  | "checkin"
  | "photos";

interface FlowStepIconProps {
  step: FlowStepIconId;
  active?: boolean;
  size?: number;
  className?: string;
}

export function FlowStepIcon({
  step,
  active = false,
  size = 18,
  className = "",
}: FlowStepIconProps) {
  const stroke = active ? "#FAFBF9" : "#1B4332";
  const duotoneFill = active ? "rgba(250, 251, 249, 0.22)" : "#C9DFD2";

  switch (step) {
    case "create":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          {!active && (
            <rect x="4" y="4" width="16" height="16" rx="5" fill={duotoneFill} />
          )}
          <path
            d="M12 6.8V17.2M6.8 12H17.2"
            stroke={stroke}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "share":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M14 5.5L20 11L14 16.5V13.2C9.5 13.2 6.3 14.8 4 18C4.8 13.1 7.8 9.2 14 8.7V5.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "manage":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle
            cx="9.5"
            cy="8.5"
            r="3"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M4.5 18.5C4.5 15.8 6.7 14 9.5 14C12.3 14 14.5 15.8 14.5 18.5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="16.2"
            cy="9.5"
            r="2.2"
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M16.5 14.5C18.5 14.8 20 16.2 20 18.5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case "alimtalk":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 4.5C7.3 4.5 3.5 7.6 3.5 11.4C3.5 13.5 4.7 15.4 6.6 16.7L5.6 19.8L9.2 18C10.1 18.2 11 18.3 12 18.3C16.7 18.3 20.5 15.2 20.5 11.4C20.5 7.6 16.7 4.5 12 4.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="11.4" r="1" fill={stroke} />
          <circle cx="12" cy="11.4" r="1" fill={stroke} />
          <circle cx="15" cy="11.4" r="1" fill={stroke} />
        </svg>
      );

    case "checkin":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="5.5"
            y="6"
            width="13"
            height="12"
            rx="2.5"
            fill={duotoneFill}
          />
          <path
            d="M4 8V6.2C4 5 5 4 6.2 4H8M16 4H17.8C19 4 20 5 20 6.2V8M20 16V17.8C20 19 19 20 17.8 20H16M8 20H6.2C5 20 4 19 4 17.8V16"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.2 8.8V15.2M11 8.8V15.2M13.6 8.8V15.2M16 8.8V15.2"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );

    case "photos":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="4"
            y="4.5"
            width="16"
            height="15"
            rx="4"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <path
            d="M8.5 15.5V12.2M12 15.5V8.8M15.5 15.5V10.8"
            stroke={stroke}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

interface PillarIconProps {
  pillar: WellnessPillarId;
  active?: boolean;
  size?: number;
  className?: string;
}

export function PillarIcon({
  pillar,
  active = false,
  size = 15,
  className = "",
}: PillarIconProps) {
  const stroke = active ? "#FAFBF9" : "#1B4332";
  const duotoneFill = active ? "rgba(250, 251, 249, 0.22)" : "#C9DFD2";

  switch (pillar) {
    case "move":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M13.2 3.5L5.8 13H11.5L10.8 20.5L18.2 11H12.5L13.2 3.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "recover":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 3.8C12 3.8 6 10.6 6 14.5C6 17.8 8.7 20.2 12 20.2C15.3 20.2 18 17.8 18 14.5C18 10.6 12 3.8 12 3.8Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.6 14.8C9.8 16.2 10.8 17.1 12.2 17.3"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case "mind":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle
            cx="12"
            cy="12"
            r="8.2"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4.2"
            stroke={stroke}
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12" r="1.3" fill={stroke} />
        </svg>
      );

    case "grow":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 19.5V10.5"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M12 12.5C12 8.2 15.2 5.2 19.2 5.2C19.2 9.4 16.4 12.5 12 12.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 14.5C12 10.9 9.2 8.2 5.5 8.2C5.5 11.8 8.2 14.5 12 14.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "explore":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M3.5 18.5L9.5 8.5L13.5 14.5L16.3 10.5L20.5 18.5H3.5Z"
            fill={duotoneFill}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
