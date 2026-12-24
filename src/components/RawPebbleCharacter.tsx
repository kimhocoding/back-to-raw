"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type RawPebbleVariant =
  | "default"
  | "move"
  | "recover"
  | "mind"
  | "grow"
  | "explore";

export type RawPebbleMood = "idle" | "curious";

interface RawPebbleLogoMarkProps {
  size?: number;
  className?: string;
}

export function RawPebbleLogoMark({
  size = 26,
  className = "",
}: RawPebbleLogoMarkProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `rawPebbleLogoGrad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={gradId} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FAF7F0" />
          <stop offset="58%" stopColor="#EAE3D2" />
          <stop offset="92%" stopColor="#D5CCB7" />
          <stop offset="100%" stopColor="#C6BCA5" />
        </radialGradient>
      </defs>
      <path
        d="M62 32C85 28 111 40 116 63C121 85 107 104 82 108C57 112 29 103 24 81C19 59 38 36 62 32Z"
        fill={`url(#${gradId})`}
      />
      <g transform="rotate(-5 70 70)">
        <ellipse cx="60" cy="68" rx="6" ry="10.5" fill="#151917" />
        <ellipse cx="79" cy="68" rx="6" ry="10.5" fill="#151917" />
      </g>
    </svg>
  );
}

interface RawPebbleCharacterProps {
  variant?: RawPebbleVariant;
  mood?: RawPebbleMood;
  size?: number;
  boxClassName?: string;
  whisper?: string;
  interactive?: boolean;
  className?: string;
}

export function RawPebbleCharacter({
  variant = "default",
  mood = "idle",
  size = 92,
  boxClassName,
  whisper,
  interactive = false,
  className = "",
}: RawPebbleCharacterProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `rawPebbleGrad-${uid}`;
  const feltFilterId = `rawPebbleFelt-${uid}`;
  const shouldReduceMotion = useReducedMotion();
  const [squishPulse, setSquishPulse] = useState(0);

  const blinkAnimate = shouldReduceMotion
    ? undefined
    : {
        scaleY: [1, 1, 0.1, 1, 1],
      };

  const blinkTransition = {
    duration: 4.2,
    repeat: Infinity,
    times: [0, 0.9, 0.94, 0.98, 1],
    ease: "easeInOut" as const,
  };

  const handleSquish = () => {
    if (!interactive) return;
    setSquishPulse((prev) => prev + 1);
  };

  return (
    <div
      data-testid="raw-pebble-character"
      data-variant={variant}
      data-mood={mood}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <motion.div
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? "로우 스톤 캐릭터" : undefined}
        onClick={handleSquish}
        onKeyDown={(e) => {
          if (interactive && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            handleSquish();
          }
        }}
        animate={
          shouldReduceMotion
            ? { rotate: mood === "curious" ? -3 : 0 }
            : {
                y: [0, -4, 0],
                rotate: mood === "curious" ? -3 : 0,
              }
        }
        transition={{
          y: {
            duration: 3.4,
            repeat: Infinity,
            ease: "easeInOut",
          },
          rotate: {
            type: "spring",
            stiffness: 320,
            damping: 22,
          },
        }}
        whileTap={
          interactive && !shouldReduceMotion
            ? { scaleX: 1.07, scaleY: 0.93 }
            : undefined
        }
        className={`relative inline-flex items-center justify-center select-none ${
          interactive
            ? "cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
            : ""
        }`}
      >
        <motion.div
          key={squishPulse}
          initial={
            squishPulse > 0 && !shouldReduceMotion
              ? { scaleX: 1.07, scaleY: 0.93 }
              : false
          }
          animate={{ scaleX: 1, scaleY: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}
          style={boxClassName ? undefined : { width: size, height: size }}
          className={`flex items-center justify-center ${boxClassName ?? ""}`}
        >
          <svg
            width={size}
            height={size}
            viewBox="0 0 140 140"
            fill="none"
            aria-hidden="true"
            className="h-full w-full overflow-visible"
          >
            <defs>
              <radialGradient id={gradId} cx="38%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#FAF7F0" />
                <stop offset="58%" stopColor="#EAE3D2" />
                <stop offset="92%" stopColor="#D5CCB7" />
                <stop offset="100%" stopColor="#C6BCA5" />
              </radialGradient>

              <filter
                id={feltFilterId}
                x="-20%"
                y="-20%"
                width="140%"
                height="145%"
                colorInterpolationFilters="sRGB"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.92"
                  numOctaves="3"
                  seed="11"
                  result="noise"
                />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 0.25  0 0 0 0 0.22  0 0 0 0 0.16  0 0 0 0.085 0"
                  in="noise"
                  result="tintedNoise"
                />
                <feComposite
                  in="tintedNoise"
                  in2="SourceGraphic"
                  operator="in"
                  result="clippedNoise"
                />
                <feBlend
                  in="SourceGraphic"
                  in2="clippedNoise"
                  mode="multiply"
                  result="feltBody"
                />
                <feDropShadow
                  dx="0"
                  dy="7"
                  stdDeviation="6"
                  floodColor="#121F18"
                  floodOpacity="0.11"
                />
              </filter>
            </defs>

            {/* Organic Asymmetric Oatmeal Stone Felt Pebble Body */}
            <path
              d="M62 32C85 28 111 40 116 63C121 85 107 104 82 108C57 112 29 103 24 81C19 59 38 36 62 32Z"
              fill={`url(#${gradId})`}
              filter={`url(#${feltFilterId})`}
            />

            {/* 6 Matte Black Expression & 5-Pillar Prop States */}
            <motion.g
              animate={{ y: mood === "curious" ? 2.5 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              {variant === "default" && (
                <motion.g
                  key="default"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 460, damping: 24 }}
                  style={{ transformOrigin: "70px 68px" }}
                >
                  <g transform="rotate(-5 70 70)">
                    <motion.ellipse
                      cx="60"
                      cy="68"
                      rx="4.7"
                      ry="8.4"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "60px 68px" }}
                    />
                    <motion.ellipse
                      cx="79"
                      cy="68"
                      rx="4.7"
                      ry="8.4"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "79px 68px" }}
                    />
                  </g>
                </motion.g>
              )}

              {variant === "move" && (
                <motion.g
                  key="move"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -5, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 460, damping: 22 }}
                  style={{ transformOrigin: "70px 68px" }}
                >
                  <g transform="rotate(-5 70 70)">
                    <path
                      d="M36 58H104L100 73C98 78 92 81 85 80C79 79 75 74 73 69H67C65 74 61 79 55 80C48 81 42 78 40 73L36 58Z"
                      fill="#151917"
                    />
                  </g>
                </motion.g>
              )}

              {variant === "recover" && (
                <motion.g
                  key="recover"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 440, damping: 24 }}
                  style={{ transformOrigin: "70px 68px" }}
                >
                  <g transform="rotate(-5 70 70)">
                    <path
                      d="M47 68C50 73 58 73 61 68"
                      stroke="#151917"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M77 68C80 73 88 73 91 68"
                      stroke="#151917"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </g>
                </motion.g>
              )}

              {variant === "mind" && (
                <motion.g
                  key="mind"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -5, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 440, damping: 22 }}
                  style={{ transformOrigin: "70px 58px" }}
                >
                  <path
                    d="M26 70C26 40 45 22 70 22C95 22 114 40 114 70"
                    stroke="#151917"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                  <rect x="19" y="61" width="12" height="24" rx="6" fill="#151917" />
                  <rect x="109" y="61" width="12" height="24" rx="6" fill="#151917" />
                  <g transform="rotate(-5 70 70)">
                    <path
                      d="M47 68C50 73 58 73 61 68"
                      stroke="#151917"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M77 68C80 73 88 73 91 68"
                      stroke="#151917"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </g>
                </motion.g>
              )}

              {variant === "grow" && (
                <motion.g
                  key="grow"
                  initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 460, damping: 22 }}
                  style={{ transformOrigin: "70px 68px" }}
                >
                  <g transform="rotate(-5 70 70)">
                    <circle
                      cx="55"
                      cy="68"
                      r="12"
                      stroke="#151917"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="85"
                      cy="68"
                      r="12"
                      stroke="#151917"
                      strokeWidth="3.5"
                    />
                    <path
                      d="M67 68H73"
                      stroke="#151917"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <motion.ellipse
                      cx="55"
                      cy="68"
                      rx="3.4"
                      ry="5.5"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "55px 68px" }}
                    />
                    <motion.ellipse
                      cx="85"
                      cy="68"
                      rx="3.4"
                      ry="5.5"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "85px 68px" }}
                    />
                  </g>
                </motion.g>
              )}

              {variant === "explore" && (
                <motion.g
                  key="explore"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -6, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 460, damping: 22 }}
                  style={{ transformOrigin: "70px 52px" }}
                >
                  <path
                    d="M35 45C34 31 51 21 71 22C90 23 103 33 100 43C97 49 82 47 67 47C52 47 37 51 35 45Z"
                    fill="#151917"
                  />
                  <g transform="rotate(-5 70 70)">
                    <motion.ellipse
                      cx="60"
                      cy="72"
                      rx="4.7"
                      ry="8.4"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "60px 72px" }}
                    />
                    <motion.ellipse
                      cx="79"
                      cy="72"
                      rx="4.7"
                      ry="8.4"
                      fill="#151917"
                      animate={blinkAnimate}
                      transition={blinkTransition}
                      style={{ transformOrigin: "79px 72px" }}
                    />
                  </g>
                </motion.g>
              )}
            </motion.g>
          </svg>
        </motion.div>
      </motion.div>

      {/* Desktop Right Mini Whisper Pill */}
      {whisper && (
        <div className="pointer-events-none absolute left-full top-1 ml-3 hidden whitespace-nowrap sm:block">
          <AnimatePresence mode="wait">
            <motion.span
              key={whisper}
              data-testid="raw-pebble-whisper"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center rounded-full border border-[#1B4332]/[0.14] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#1B4332] shadow-[0_10px_24px_-12px_rgba(27,67,50,0.16)]"
            >
              {whisper}
            </motion.span>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
