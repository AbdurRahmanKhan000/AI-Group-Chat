import React from "react";

interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom AI Group Chat SVG logo:
 * WhatsApp-inspired emerald speech bubble housing 4 connected AI nodes.
 */
export default function Logo({ size = 36, className = "" }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AI Group Chat Logo"
    >
      <defs>
        <linearGradient id="waGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00c896" />
          <stop offset="100%" stopColor="#008f6f" />
        </linearGradient>
      </defs>
      {/* Speech bubble outer silhouette */}
      <path
        d="M24 4C12.954 4 4 12.64 4 23.3C4 27.62 5.47 31.61 7.96 34.83L5.6 42.4C5.38 43.1 6.04 43.76 6.74 43.52L14.55 40.9C17.4 42.0 20.62 42.6 24 42.6C35.046 42.6 44 33.96 44 23.3C44 12.64 35.046 4 24 4Z"
        fill="url(#waGrad)"
      />
      {/* Connecting mesh lines between the 4 AI nodes */}
      <path
        d="M17.5 18.5L30.5 18.5M17.5 18.5L17.5 28.5M30.5 18.5L30.5 28.5M17.5 28.5L30.5 28.5M17.5 18.5L30.5 28.5"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* 4 AI model nodes (Claude, Gemini, GPT, DeepSeek) */}
      <circle cx="17.5" cy="18.5" r="3.4" fill="#FFFFFF" />
      <circle cx="30.5" cy="18.5" r="3.4" fill="#FFFFFF" />
      <circle cx="17.5" cy="28.5" r="3.4" fill="#FFFFFF" />
      <circle cx="30.5" cy="28.5" r="3.4" fill="#D9FDD3" />
      {/* Center spark */}
      <circle cx="24" cy="23.5" r="2.1" fill="#005C4B" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}
