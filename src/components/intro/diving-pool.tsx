import styles from "./refresh-intro.module.css";

/** Far lip and near lip straddle the diver in depth. Most of the smile lives
 * beyond the viewport, with only the corner and two incisors in the frame. */
export function DivingPool({ front = false }: { front?: boolean }) {
  return (
    <svg
      className={front ? styles.nearLip : styles.farLip}
      data-mouth={front ? "near" : "far"}
      aria-hidden="true"
      viewBox="0 0 360 174"
    >
      {front ? (
        <>
          <defs>
            <linearGradient
              id="lil-lower"
              x2=".28"
              y2="1"
              gradientUnits="objectBoundingBox"
            >
              <stop stopColor="#fdc1cf" />
              <stop offset=".34" stopColor="#e080a8" />
              <stop offset="1" stopColor="#824e90" />
            </linearGradient>
          </defs>
          <path
            d="M5 83C40 103 83 126 169 126s150-23 184-49c-23 50-98 77-175 77C98 154 30 134 5 83Z"
            fill="url(#lil-lower)"
          />
          <path
            d="M39 108c28 17 51 24 83 27"
            fill="none"
            stroke="#ffdce5"
            strokeWidth="3"
            strokeLinecap="round"
            opacity=".72"
          />
        </>
      ) : (
        <>
          <defs>
            <linearGradient id="lil-upper" x2=".2" y2="1">
              <stop stopColor="#ffc2be" />
              <stop offset=".48" stopColor="#db7795" />
              <stop offset="1" stopColor="#774169" />
            </linearGradient>
            <radialGradient id="lil-deep" cx=".62" cy=".2" r=".96">
              <stop stopColor="#301d41" />
              <stop offset=".63" stopColor="#683657" />
              <stop offset="1" stopColor="#b16380" />
            </radialGradient>
          </defs>
          <path
            d="M5 83C26 57 74 28 127 26c19 0 28 6 42 5 22-2 34-11 60-8 54 4 99 24 124 54-41 47-120 58-181 58C94 135 41 117 5 83Z"
            fill="url(#lil-upper)"
          />
          <path
            d="M7 84C64 57 120 49 181 52c61-8 123-1 169 25-35 33-101 55-177 55C98 132 43 112 7 84Z"
            fill="url(#lil-deep)"
          />
          <path
            d="M58 67q16-6 33-9l2 12q-13 6-26 6-5 0-9-9ZM92 58q15-3 32-4l-1 15q-13 4-28 2Z"
            fill="#fff0eb"
          />
          <path
            d="M78 112c35-21 94-25 127-15 28 8 43 10 69 5-49 27-126 38-196 10Z"
            fill="#d882a2"
          />
        </>
      )}
    </svg>
  );
}
