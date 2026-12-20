import { useId } from "react";
import { stops } from "./stops";
export function RideArt({ id = 0 }: { id?: number }) {
  const color = ["#ecc447", "#839c82", "#bd503c"][id]!,
    shadow = ["#ba852c", "#506e59", "#8b3c31"][id]!;
  return (
    <svg className="ff-ride-art" aria-hidden="true" viewBox="0 0 240 130">
      <ellipse cx="120" cy="104" rx="93" ry="12" fill="#443f32" opacity=".17" />
      <g stroke="#473f31" strokeWidth="1.5" strokeLinejoin="round">
        <g fill="#363833">
          {[
            [60, 91],
            [164, 94],
            [209, 83],
          ].map(([x, y]) => (
            <g key={x} transform={"translate(" + x + "," + y + ") rotate(-7)"}>
              <ellipse rx="12" ry="17" />
              <ellipse rx="6.5" ry="10" fill="#d4c8a5" />
              <ellipse rx="3.5" ry="5.5" fill="#79766a" />
            </g>
          ))}
        </g>
        {id === 0 ? (
          <>
            <path
              d="m27 80 4-40q3-8 10-9l113-6q9-1 17 3l26 14 17 27-2 15-37 13-143-9z"
              fill={color}
            />
            <path d="m31 42 8-10 116-7 24 6-133 12z" fill="#f6edcf" />
            <path d="m31 43 131-3 17 26-150-3z" fill="#f1ddab" />
            <path d="m163 40 24-8 14 15 12 24-34-5z" fill="#b4b6a0" />
            <path
              d="m39 47 22-1-.3 14-22-.4zm28-1 24-1v15H67zm30-.7 25-.4 2 15.6-27-.4zm31-.5 24-1 10 17.5-34-.7z"
              fill="#597c79"
            />
            <path d="m169 44 17-5 15 22-25 4z" fill="#819d96" />
            <path d="m29 63 145 3 39-3 .5 13-35 12-149-8z" fill={color} />
            <path
              d="m29 73 147 6 38-11M79 43l-.3 41m54-39 3 42"
              fill="none"
              stroke="#97733c"
            />
            <path d="m177 67 36-5 1 16-36 13z" fill={shadow} />
            <path d="m36 34 80-5 15 4-77 5z" fill="#d1c4a4" />
            <path d="m56 30 58-4 15 3-60 5z" fill="#eee3c7" />
          </>
        ) : id === 1 ? (
          <>
            <path
              d="m28 80 7-21 21-4 12-22 72-6 27 8 19 21 26 8 7 14-6 10-39 9-141-8z"
              fill={color}
            />
            <path d="m66 34 74-6 24 7-81 6z" fill="#c1c4a6" />
            <path
              d="m68 40 21-.8-4 16-27 1zM96 40l29-2 7 19-39-.3zm36-2 19-1 18 20-30 .3z"
              fill="#496862"
            />
            <path d="m157 37 8-2 17 19-10 2z" fill="#a1b6a6" />
            <path
              d="m29 70 148 5 41-6M80 54l-2 30m55-30 4 31"
              fill="none"
              stroke={shadow}
            />
            <path d="m178 75 40-7-2 15-40 11z" fill={shadow} />
            <path
              d="m67 32 68-6m-55 4 6-6 64-4 9 5"
              fill="none"
              strokeWidth="4"
            />
          </>
        ) : (
          <>
            <path
              d="m27 76 10-10 59-9 23 3 40-3 20 3 32 1 9 13-2 11-47 12-139-10z"
              fill={color}
            />
            <path d="m89 58 38-4 23 3-16 11-51-2z" fill="#433e35" />
            <path d="m128 57 12-21 22 1-13 22z" fill="#90b0ae" />
            <path
              d="m91 58 0-9q5-5 11-1l4 9m7 1v-8q3-3 8-1l2 8"
              fill="#c79c65"
            />
            <path d="m146 65 34-5 31 2-39 10z" fill="#ca6a4c" />
            <path d="m177 76 43-10-2 17-42 10z" fill={shadow} />
          </>
        )}
        <path
          d="m32 83 20 2m23 2 77 4m34-4 27-7"
          stroke="#d4c9a7"
          strokeWidth="4"
          fill="none"
        />
        <path d="m183 75 8-2m11-3 8-2" stroke="#fff0b2" strokeWidth="4" />
        {[
          [61, 91],
          [165, 94],
        ].map(([x, y]) => (
          <g key={x} transform={"translate(" + x + "," + y + ") rotate(-7)"}>
            <ellipse rx="11" ry="14.5" fill="#393b35" />
            <ellipse rx="6.2" ry="8.7" fill="#d9ceaa" />
            <ellipse rx="3.2" ry="4.7" fill="#858577" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export function KeyArt({ i, small = false }: { i: number; small?: boolean }) {
  const s = stops[i]!,
    shapes = [
      "M17 46Q44 30 71 46L68 95 45 112 20 94Z",
      "M16 51 44 33 73 51 65 105 26 105Z",
      "M16 51Q45 31 73 51L70 91 45 111 20 91Z",
      "M18 44 72 44 73 96 44 111 17 96Z",
    ];
  return (
    <svg
      className={small ? "ff-key small" : "ff-key"}
      aria-hidden="true"
      viewBox="0 0 90 120"
    >
      <g transform={"rotate(" + (-7 + (i % 3) * 7) + " 45 64)"}>
        <ellipse
          cx="45"
          cy="20"
          rx="14"
          ry="16"
          fill="none"
          stroke="#75644d"
          strokeWidth="5"
        />
        <ellipse
          cx="44"
          cy="18"
          rx="13.5"
          ry="15"
          fill="none"
          stroke="#e8d3a2"
          strokeWidth="2"
        />
        <path d={shapes[i % 4]!} fill="#68523e" transform="translate(1 3)" />
        <path
          d={shapes[i % 4]!}
          fill={s.color}
          stroke="#e9c987"
          strokeWidth="3"
        />
        <circle cx="45" cy="45" r="3" fill="#443d32" />
        <path d="m45 32 0 11" stroke="#e3c78e" strokeWidth="4" />
        <path d="M25 59h39m-37 32h36" stroke="#ecd7a0" />
        <text
          x="45"
          y="84"
          textAnchor="middle"
          fontWeight="900"
          fontFamily="Georgia,serif"
          fontSize={s.mark.length > 2 ? "21" : "25"}
          fill="#fff0c8"
        >
          {s.mark}
        </text>
        <text
          x="45"
          y="100"
          fill="#f4dfb1"
          textAnchor="middle"
          fontFamily="sans-serif"
          fontSize="6"
          letterSpacing="2"
        >
          {s.short} · 0{i + 1}
        </text>
      </g>
    </svg>
  );
}
export function StopArt({ i }: { i: number }) {
  const s = stops[i]!,
    uid = useId().replace(/:/g, ""),
    city = i < 2,
    desert = i >= 4 && i < 7,
    coast = i === 7;
  return (
    <svg
      aria-hidden="true"
      className="ff-stop-art"
      viewBox="0 0 800 440"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id={uid + "print"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".7" fill="#fff2bc" opacity=".28" />
        </pattern>
        <linearGradient id={uid + "sky"} x2="0" y2="1">
          <stop
            stopColor={desert ? "#e7b880" : coast ? "#73a2a8" : "#80a5ae"}
          />
          <stop offset="1" stopColor="#efd6a5" />
        </linearGradient>
      </defs>
      <rect width="800" height="440" fill={"url(#" + uid + "sky)"} />
      <circle cx={desert ? 530 : 620} cy="94" r="48" fill="#f5daa6" />
      <path
        d="M0 231 62 219 88 211 135 217 200 184 229 201 277 170 330 197 388 171 429 187 505 151 569 177 621 146 686 167 729 153 800 175V305H0Z"
        fill={desert ? "#b7896a" : "#82958b"}
      />
      <path
        d="M0 255 81 229 140 234 211 212 261 218 342 200 425 210 470 197 538 211 613 193 683 197 748 180 800 185v132H0Z"
        fill={desert ? "#a76d50" : "#667e78"}
      />
      {city ? (
        <g fill="#565e57">
          {Array.from({ length: 27 }, (_, j) => {
            const x = j * 32 - 10,
              h = 39 + Math.abs(Math.sin(j * 19.32 + i)) * 104;
            return (
              <g key={j}>
                <path
                  d={"M" + x + " 265v-" + h + "l11-3 13 5v" + (h - 2) + "z"}
                />
                <path
                  d={
                    "M" +
                    (x + 13) +
                    " " +
                    (264 - h) +
                    "v" +
                    h +
                    "h8v-" +
                    (h - 2) +
                    "z"
                  }
                  fill="#647970"
                />
                {[0, 1, 2].map((k) => (
                  <path
                    key={k}
                    d={"M" + (x + 3) + " " + (276 - h + k * 14) + "h6"}
                    stroke="#e4c593"
                    strokeWidth="3"
                  />
                ))}
              </g>
            );
          })}
        </g>
      ) : desert ? (
        <g>
          {[0, 1, 2, 3, 4].map((j) => (
            <path
              key={j}
              transform={
                "translate(" +
                String(j * 190 - 60) +
                " " +
                String((j % 3) * 11) +
                ")"
              }
              d="m0 248 33-46 24-6 6-35 15-2 7-42 66 2 8 52 18 4 24 44 20 29z"
              fill={j % 2 ? "#aa684b" : "#bd7e59"}
            />
          ))}
        </g>
      ) : coast ? (
        <>
          <path d="M0 224q250-26 800 7v89H0" fill="#648b8d" />
          <path
            d="M0 250q280-18 800 6m-712 13q280-16 620-3"
            fill="none"
            stroke="#b1beb0"
            strokeWidth="3"
          />
          <path
            d="M54 251h267m-239 0v38m103-38v42m99-42v38"
            fill="none"
            stroke="#665e4a"
            strokeWidth="11"
          />
        </>
      ) : (
        <g>
          <path d="M0 264Q310 174 800 222v105H0" fill="#a6a46e" />
          <g fill="#916047">
            <path d="m191 216 50-35 55 32v53H191z" />
            <path d="m183 216 56-40 68 39-9 6-58-30-50 33z" fill="#635848" />
            <path d="M311 260v-58q11-27 25-2v60" />
            <path d="M307 205q14-31 33-3z" fill="#7a8272" />
          </g>
        </g>
      )}
      <path
        d="M0 277q145-23 291-3 182 16 509-15v181H0Z"
        fill={coast ? "#bea77a" : s.color}
      />
      <path
        d="M418 269C390 301 250 306 283 334S370 370 240 440h280c37-97-129-91-135-118s38-35 55-53z"
        fill="#92694c"
      />
      <path
        d="M424 268c-30 31-150 40-125 63s109 45-16 109h180c21-72-96-84-96-112s42-42 68-60z"
        fill="#605f54"
      />
      <path
        d="M429 271c-42 36-126 40-101 62s91 54 24 107"
        fill="none"
        stroke="#eacc8a"
        strokeWidth="3"
        strokeDasharray="12 11"
      />
      <g transform="translate(76 259)">
        <path d="M2 8v118m121-118v117" stroke="#605a48" strokeWidth="9" />
        <path
          d="M-12-28h151v61H-12z"
          fill="#4f6157"
          stroke="#efd6a5"
          strokeWidth="4"
        />
        <text
          x="62"
          y="-6"
          textAnchor="middle"
          fill="#eddcb8"
          fontSize="10"
          fontFamily="sans-serif"
          letterSpacing="3"
        >
          WESTBOUND
        </text>
        <text
          x="62"
          y="18"
          textAnchor="middle"
          fill="#fff0cc"
          fontSize="21"
          fontFamily="Georgia,serif"
          fontWeight="bold"
        >
          {s.short} / 0{i + 1}
        </text>
      </g>
      <path
        d="M580 289 682 275 800 278m-136 100 136-7m-771-21 155-7"
        stroke="#f3dcaa"
        opacity=".4"
        strokeWidth="3"
      />
      <rect width="800" height="440" fill={"url(#" + uid + "print)"} />
    </svg>
  );
}
