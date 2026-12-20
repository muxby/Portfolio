import { useId } from "react";

/** Original vector sign face: cream enamel, sage trim, worn brass and timber.
 * The real lettering lives in HTML so it never gets baked into art pixels. */
export function DistrictSignFace() {
  const paint = useId();
  const timber = useId();
  return (
    <svg
      className="ff-district-sign-face"
      viewBox="0 0 240 78"
      preserveAspectRatio="none"
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={paint} x1="0" x2="0.93" y1="0.13" y2="1">
          <stop offset="0" stopColor="#fff1ce" />
          <stop offset=".57" stopColor="#f4e0b0" />
          <stop offset="1" stopColor="#d9bb83" />
        </linearGradient>
        <linearGradient id={timber} x1="0" x2=".84" y1="0" y2="1">
          <stop offset="0" stopColor="#907855" />
          <stop offset=".64" stopColor="#5f4d38" />
          <stop offset="1" stopColor="#403729" />
        </linearGradient>
      </defs>
      <path
        d="M9 15Q15 7 26 7L215 6Q227 6 232 16L238 56Q238 68 227 72L31 76Q15 76 9 68L3 33Q2 22 9 15Z"
        fill="#352f23"
        opacity=".38"
      />
      <path
        d="M9 12Q17 4 29 5L216 3Q227 3 232 13L235 55Q233 65 224 69L26 73Q15 73 9 66L4 28Q4 18 9 12Z"
        fill={`url(#${timber})`}
        stroke="#524333"
        strokeWidth="2.3"
      />
      <path
        d="M11 12Q16 6 29 6L213 4Q224 5 228 13L231 51Q231 61 220 65L27 68Q16 68 12 60L8 26Q7 18 11 12Z"
        fill="#7d8b68"
        stroke="#c6a673"
        strokeWidth="3.4"
      />
      <path
        d="M15 15Q19 10 31 11L213 8Q220 9 223 16L226 49Q226 57 217 60L29 64Q19 63 16 57L12 26Q12 19 15 15Z"
        fill={`url(#${paint})`}
        stroke="#5d6950"
        strokeWidth="2.1"
      />
      <path
        d="M22 18Q83 14 149 14T213 12M24 57L90 56M205 53L218 51"
        fill="none"
        stroke="#fff6dc"
        strokeWidth="1.7"
        opacity=".68"
      />
      <path
        d="M29 59L77 58M152 56L207 54M35 68L77 67M113 67L164 65M204 67L221 65"
        fill="none"
        stroke="#997445"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity=".56"
      />
      <path
        d="M26 23Q25 29 27 35M213 17L211 23M212 23L212 30M42 15L40 19M49 56h13M205 42h3M30 49l9-1M28 41l2 .6M183 15l10-1"
        fill="none"
        stroke="#946f49"
        strokeWidth="1"
        strokeLinecap="round"
        opacity=".38"
      />
      <path
        d="M53 17h7m117 33h7m-153-10h2m171-6h2M70 54h3m-36-31h4"
        fill="none"
        stroke="#a27b4f"
        strokeWidth=".7"
        strokeLinecap="round"
        opacity=".34"
      />
      <g fill="#8a6d49" stroke="#5d4c36" strokeWidth=".76">
        <circle cx="24" cy="23" r="2.7" />
        <circle cx="213" cy="18" r="2.7" />
        <circle cx="27" cy="52" r="2.6" />
        <circle cx="216" cy="48" r="2.6" />
      </g>
      <path
        d="m23 22 1.6-.4m187-4.4 1.45-.4m-187 34.45 1.4-.4m187-3.6 1.45-.45"
        stroke="#f6d69b"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DistrictSignArrow({
  direction,
}: {
  direction: "right" | "left" | "up";
}) {
  return (
    <svg
      className="ff-district-sign-arrow"
      data-direction={direction}
      viewBox="0 0 27 18"
      fill="none"
      focusable="false"
      aria-hidden="true"
    >
      <path
        d="M2 6.5 15 6l-.2-3.7q0-.8.8-.4l9.3 6.4q1 .7 0 1.5l-9 6.1q-.8.5-.8-.4v-3.4L2 12q-.9 0-.9-.8V7.3q0-.8.9-.8Z"
        fill="#a04b31"
        stroke="#603a2d"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M3.4 8 16.8 7.65l-.1-2.85 6 4.05"
        stroke="#e2af70"
        strokeWidth=".93"
        strokeLinecap="round"
      />
    </svg>
  );
}
