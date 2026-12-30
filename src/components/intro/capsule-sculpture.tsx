import { useId, type Ref } from "react";
import { capsulePose } from "./capsule-motion";

const initial = capsulePose(0);

/** The same vector sculpture provides the first paint and every animated
 * frame. It stays resolution independent at PWA zoom levels. */
export function CapsuleSculpture({ svgRef }: { svgRef: Ref<SVGSVGElement> }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 240 240"
      width="240"
      height="240"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={id + "-cap"}
          x2=".95"
          y2=".24"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="#57448a" />
          <stop offset=".18" stopColor="#977cca" />
          <stop offset=".35" stopColor="#b8a4e1" />
          <stop offset=".53" stopColor="#a992d7" />
          <stop offset=".81" stopColor="#7b60ac" />
          <stop offset="1" stopColor="#59417e" />
        </linearGradient>
        <linearGradient id={id + "-base"} x2="1" y2=".16">
          <stop stopColor="#9b87b4" />
          <stop offset=".21" stopColor="#d6c8e5" />
          <stop offset=".44" stopColor="#e9dff0" />
          <stop offset=".76" stopColor="#c9b8dc" />
          <stop offset="1" stopColor="#9984b2" />
        </linearGradient>
        <radialGradient id={id + "-glaze"} cx=".37" cy=".14" r=".86">
          <stop stopColor="#faf4ff" stopOpacity=".33" />
          <stop offset=".52" stopColor="#eee3ff" stopOpacity="0" />
          <stop offset="1" stopColor="#46345d" stopOpacity=".13" />
        </radialGradient>
        <radialGradient id={id + "-gleam"} cx=".5" cy=".5" r=".5">
          <stop stopColor="#fff8ff" stopOpacity=".54" />
          <stop offset="1" stopColor="#fff8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "-shadow"}>
          <stop stopColor="#32233e" stopOpacity=".24" />
          <stop offset="1" stopColor="#32233e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g data-shadow transform={initial.shadow}>
        <ellipse rx="39" ry="5.5" fill={paint("shadow")} />
      </g>
      <g data-capsule transform={initial.transform}>
        <path data-base d={initial.base} fill={paint("base")} />
        <path data-base d={initial.base} fill={paint("glaze")} />
        <path
          data-seam
          d={initial.seam}
          fill="none"
          stroke="#4c386c"
          strokeOpacity=".33"
          strokeWidth="2.8"
        />
        <path data-cap d={initial.cap} fill={paint("cap")} />
        <path data-cap d={initial.cap} fill={paint("glaze")} />
        <path
          data-seam
          d={initial.seam}
          fill="none"
          stroke="#eee1ff"
          strokeOpacity=".4"
          strokeWidth="1"
        />
        <g data-light transform={initial.light}>
          <ellipse cx="-11" cy="-34" rx="6" ry="24" fill={paint("gleam")} />
        </g>
      </g>
    </svg>
  );
}

/** Only existing SVG attributes change. React and layout stay outside the
 * frame loop, and no canvas, WebGL context, or model download is needed. */
export function animateCapsule(svg: SVGSVGElement) {
  const body = svg.querySelector("[data-capsule]")!;
  const base = svg.querySelectorAll("[data-base]");
  const cap = svg.querySelectorAll("[data-cap]");
  const seam = svg.querySelectorAll("[data-seam]");
  const light = svg.querySelector("[data-light]")!;
  const shadow = svg.querySelector("[data-shadow]")!;
  return (progress: number) => {
    const pose = capsulePose(progress);
    body.setAttribute("transform", pose.transform);
    base.forEach((path) => path.setAttribute("d", pose.base));
    cap.forEach((path) => path.setAttribute("d", pose.cap));
    seam.forEach((path) => path.setAttribute("d", pose.seam));
    light.setAttribute("transform", pose.light);
    shadow.setAttribute("transform", pose.shadow);
  };
}
