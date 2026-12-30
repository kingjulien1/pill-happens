import { useId, type Ref } from "react";
import { BrandingOutlined } from "@/components/icons/branding-outlined";
import { bottlePose, capPose, tabletPose, TABLETS } from "./bottle-motion";

const ink = ["#c1a8ff", "#9de8d3", "#ffc9a5"];
const edge = ["#7358a1", "#52978d", "#bf805f"];
const bands = Array.from({ length: 11 }, (_, i) => -77 + i * 14);
const reeds = Array.from({ length: 38 }, (_, i) => (i * 2 * Math.PI) / 38);
const r = (v: number) => v.toFixed(3);
const place = (x: number, y: number, a: number) =>
  `translate(${r(x)} ${r(y)}) rotate(${r(a)})`;

// Orthographic projection of a printed strip onto a cylindrical wall.
// Keeping the engraving in slices lets the brand turn around the shoulder.
function labelMatrix(start: number, yaw: number, pitch: number) {
  const rad = 51.2;
  const a = yaw + start / rad,
    b = a + 14 / rad;
  const x = rad * Math.sin(a),
    dx = (rad * (Math.sin(b) - Math.sin(a))) / 14;
  const y = rad * Math.cos(a) * Math.sin(pitch),
    dy = (rad * (Math.cos(b) - Math.cos(a)) * Math.sin(pitch)) / 14;
  return `matrix(${r(dx)} ${r(dy)} 0 ${r(Math.cos(pitch))} ${r(x - start * dx)} ${r(y - start * dy)})`;
}

export function BottleSculpture({ svgRef }: { svgRef: Ref<SVGSVGElement> }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  const bottle = bottlePose(0),
    cap = capPose(0);
  return (
    <svg
      ref={svgRef}
      viewBox="-200 -183 400 366"
      aria-hidden="true"
      data-bottle-scene=""
    >
      <defs>
        <linearGradient id={id + "-glass"}>
          <stop stopColor="#523676" />
          <stop offset=".08" stopColor="#8762c1" />
          <stop offset=".21" stopColor="#c7abf4" />
          <stop offset=".30" stopColor="#a683d7" />
          <stop offset=".58" stopColor="#9270bf" />
          <stop offset=".85" stopColor="#765398" />
          <stop offset=".96" stopColor="#533568" />
          <stop offset="1" stopColor="#836d9c" />
        </linearGradient>
        <linearGradient id={id + "-paper"}>
          <stop stopColor="#c89583" />
          <stop offset=".18" stopColor="#f4cbaa" />
          <stop offset=".46" stopColor="#ffe0bf" />
          <stop offset=".80" stopColor="#f6caaa" />
          <stop offset="1" stopColor="#bf8f83" />
        </linearGradient>
        <linearGradient id={id + "-mint"}>
          <stop stopColor="#52928a" />
          <stop offset=".17" stopColor="#a0e9ce" />
          <stop offset=".36" stopColor="#d1f6da" />
          <stop offset=".73" stopColor="#99d7be" />
          <stop offset="1" stopColor="#588f86" />
        </linearGradient>
        <radialGradient id={id + "-shade"}>
          <stop stopColor="#1c103c" stopOpacity=".4" />
          <stop offset="1" stopColor="#1c103c" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + "-body-clip"}>
          <rect x="-51.2" y="-75" width="102.4" height="160" rx="3" />
        </clipPath>
        <g
          id={id + "-print"}
          fill="#4a3054"
          fontFamily="inherit"
          textAnchor="middle"
        >
          <path
            d="M-65 -20H-15 M15 -20H65 M-61 20H61"
            stroke="currentColor"
            color="#9b707a"
            strokeWidth=".8"
          />
          <svg
            x="-10"
            y="-31"
            width="20"
            height="20"
            viewBox="0 0 25 25"
            color="#513156"
          >
            <BrandingOutlined size={25} strokeWidth={12} />
          </svg>
          <text y="3" fontSize="14.8" fontWeight="815" letterSpacing="-.7">
            Pill happens.
          </text>
          <text y="14" fontSize="4.3" fontWeight="750" letterSpacing="1.25">
            APOTHECARY
          </text>
          <text y="29" fontSize="5.2" fontWeight="650">
            Rx: one small plot twist.
          </text>
          <text y="37" fontSize="4.2" letterSpacing=".8">
            REFILL AS THE PLOT THICKENS
          </text>
        </g>
      </defs>
      <ellipse
        data-shadow=""
        cx="0"
        cy="127"
        rx="75"
        ry="9"
        fill={paint("shade")}
      />
      <g data-bottle="" transform={place(bottle.x, bottle.y, bottle.angle)}>
        <g data-body-wall="">
          <path
            d="M-32 -69H32V-53C32 -46 47 -46 50 -32Q51 -28 51 -21V65Q51 76 41 79Q0 86 -41 79Q-51 76 -51 65V-21Q-51 -29 -50 -32C-47 -46 -32 -46 -32 -53Z"
            fill={paint("glass")}
            stroke="#604575"
            strokeWidth="1.4"
          />
          <path
            d="M-48 65Q0 80 48 65M-47 -32Q0 -18 47 -32"
            fill="none"
            stroke="#dac6fa"
            strokeOpacity=".56"
            strokeWidth="1.4"
          />
          <path
            d="M-44 -28C-35 -24 -34 -27 -33 -30L-30 -41"
            fill="none"
            stroke="#efe4ff"
            strokeOpacity=".58"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M-51 -35Q0 -22 51 -35V45Q0 59 -51 45Z"
            fill={paint("paper")}
          />
        </g>
        <g clipPath={paint("body-clip")}>
          {bands.map((start) => (
            <g
              key={start}
              data-label-strip=""
              transform={labelMatrix(start, bottle.yaw, bottle.pitch)}
            >
              <svg
                x={start}
                y="-34"
                width="14.03"
                height="79"
                viewBox={`${start} -34 14.03 79`}
                overflow="hidden"
              >
                <use href={"#" + id + "-print"} />
              </svg>
            </g>
          ))}
        </g>
        <g data-neck="">
          <path d="M-32 -70V-55Q0 -46 32 -55V-70" fill={paint("glass")} />
          {[0, 1, 2].map((n) => (
            <path
              key={n}
              d={`M-32 ${-68 + n * 4}Q-6 ${-59 + n * 4} 32 ${-67 + n * 4}`}
              stroke="#d8c0f5"
              strokeWidth="1.6"
              fill="none"
            />
          ))}
        </g>
        <g
          data-mouth=""
          transform={`translate(0 ${-71 * Math.cos(bottle.pitch)}) scale(1 ${(33 * Math.sin(bottle.pitch)) / 7.5})`}
        >
          <ellipse rx="33" ry="7.5" fill="#c6a9ed" />
          <ellipse rx="28.4" ry="5.35" fill="#473552" />
          <path
            d="M-25 1Q0 -6 25 0"
            fill="none"
            stroke="#30223d"
            strokeWidth="1.5"
          />
        </g>
      </g>
      <g data-lid="" transform={place(cap.x, cap.y, cap.angle)}>
        <path
          data-lid-wall=""
          d="M-39 -8H39V7A39 8 0 0 1 -39 7Z"
          fill={paint("mint")}
          stroke="#548d83"
        />
        {reeds.map((a, i) => (
          <path
            key={i}
            data-reed=""
            d="M0 0v12"
            fill="none"
            stroke="#4b8c81"
            strokeWidth="1.4"
            opacity={0}
          />
        ))}
        <g
          data-lid-face=""
          transform={`translate(0 -8) scale(1 ${Math.sin(cap.pitch)})`}
        >
          <ellipse
            rx="39"
            ry="39"
            fill="#b9ebd3"
            stroke="#e5f7df"
            strokeWidth="1"
          />
          <ellipse
            rx="31"
            ry="31"
            fill="none"
            stroke="#86bfae"
            strokeWidth="1.4"
          />
          <g
            data-lid-stamp=""
            fill="none"
            stroke="#679f93"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M-15 -8A17 17 0 0 1 13 -10l3 5m0 0 1-7m-1 7-7-2M15 8A17 17 0 0 1-13 10l-3-5m0 0-1 7m1-7 7 2" />
          </g>
        </g>
      </g>
      <g data-spill="">
        {TABLETS.map((pill, i) => (
          <g key={i} data-tablet="" display="none">
            <ellipse data-base="" rx={pill.radius} fill={edge[i % 3]} />
            <ellipse data-face="" rx={pill.radius} fill={ink[i % 3]} />
            <path
              data-score=""
              fill="none"
              stroke={edge[i % 3]}
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Analytic cylinders, an independently spinning closure and projected solid
 * tablets. One RAF drives the scene, without a WebGL context or texture fetch. */
export function animateBottle(svg: SVGSVGElement) {
  const one = (q: string) => svg.querySelector<SVGElement>(q)!;
  const all = (q: string) => Array.from(svg.querySelectorAll<SVGElement>(q));
  const body = one("[data-bottle]"),
    wall = one("[data-body-wall]"),
    neck = one("[data-neck]"),
    mouth = one("[data-mouth]"),
    lid = one("[data-lid]"),
    face = one("[data-lid-face]"),
    stamp = one("[data-lid-stamp]"),
    shadow = one("[data-shadow]");
  const strips = all("[data-label-strip]"),
    ribs = all("[data-reed]");
  const capWall = one("[data-lid-wall]");
  const tablets = all("[data-tablet]").map((node, i) => ({
    node,
    i,
    base: node.children[0],
    face: node.children[1],
    score: node.children[2],
  }));
  // Depth velocity is constant for each pellet, so only crossings change order.
  const spill = one("[data-spill]");
  let order = "";
  return (time: number) => {
    const b = bottlePose(time),
      c = capPose(time),
      pitch = Math.cos(b.pitch);
    body.setAttribute("transform", place(b.x, b.y, b.angle));
    wall.setAttribute("transform", `scale(1 ${r(pitch)})`);
    neck.setAttribute("transform", `scale(1 ${r(pitch)})`);
    mouth.setAttribute(
      "transform",
      `translate(0 ${r(-71 * pitch)}) scale(1 ${r((33 * Math.sin(b.pitch)) / 7.5)})`,
    );
    strips.forEach((s, i) =>
      s.setAttribute("transform", labelMatrix(bands[i], b.yaw, b.pitch)),
    );
    shadow.setAttribute("cx", r(b.x * 0.5));
    shadow.setAttribute("rx", r(65 + Math.abs(b.angle) * 0.25));
    lid.setAttribute("transform", place(c.x, c.y, c.angle));
    const depth = Math.sin(c.pitch);
    capWall.setAttribute("d", `M-39 -8H39V7A39 ${r(39 * depth)} 0 0 1 -39 7Z`);
    face.setAttribute("transform", `translate(0 -8) scale(1 ${r(depth)})`);
    stamp.setAttribute("transform", `rotate(${r((-c.spin * 180) / Math.PI)})`);
    ribs.forEach((rib, i) => {
      const a = reeds[i] + c.spin,
        z = Math.cos(a);
      rib.setAttribute("opacity", z > 0 ? r(0.35 + 0.45 * z) : "0");
      if (z > 0)
        rib.setAttribute(
          "d",
          `M${r(38.2 * Math.sin(a))} ${r(-7 + 38 * depth * z)}v12`,
        );
    });
    const visible: { node: SVGElement; i: number; z: number }[] = [];
    for (const { node, i, base, face, score } of tablets) {
      const p = tabletPose(i, time);
      if (!p) {
        node.setAttribute("display", "none");
        continue;
      }
      node.removeAttribute("display");
      node.setAttribute(
        "transform",
        place(p.x, p.y, p.angle) + ` scale(${r(p.scale)})`,
      );
      const radius = TABLETS[i].radius,
        ry = Math.max(0.65, radius * Math.abs(p.face)),
        thick = 2.3 * Math.sqrt(1 - p.face * p.face);
      base.setAttribute("ry", r(ry + thick));
      face.setAttribute("ry", r(ry));
      face.setAttribute("cy", r(-thick));
      score.setAttribute(
        "d",
        `M${r(-radius * 0.62)} ${r(-thick - ry * 0.37)}l${r(radius * 1.24)} ${r(ry * 0.74)}`,
      );
      visible.push({ node, i, z: p.z });
    }
    visible.sort((a, b) => a.z - b.z);
    const sorted = visible.map((v) => v.i).join(",");
    if (order !== sorted) {
      for (const { node } of visible) spill.appendChild(node);
      order = sorted;
    }
  };
}
