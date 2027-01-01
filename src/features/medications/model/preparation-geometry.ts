import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TABLET_SHAPES } from "../lib/tablet-icons/geometry";
import { getSvgIcon } from "../lib/svg-icon-catalog";
import { getMedicationColor } from "../lib/medication-appearance";
import type { Medication } from "@/lib/domain";

const profile = (pairs: number[][]) =>
  new THREE.LatheGeometry(
    pairs.map(([r, y]) => new THREE.Vector2(r, y)),
    64,
  );

type ModelAppearance = Pick<
  Medication,
  "form" | "color" | "icon" | "iconRotation"
>;

function tablet(med: ModelAppearance, chalk: THREE.MeshStandardMaterial) {
  const shape = getSvgIcon(med.icon ?? "")?.shape;
  const nodes = shape ? TABLET_SHAPES[shape].nodes : [];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [tag, attrs] of nodes.slice(0, 1)) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs))
      if (key !== "key") node.setAttribute(key, String(value));
    svg.append(node);
  }
  const silhouette = nodes.length
    ? new SVGLoader()
        .parse(svg.outerHTML)
        .paths.flatMap((path) => SVGLoader.createShapes(path))[0]
    : undefined;
  const circle = new THREE.Shape();
  circle.absarc(12, 12, 8.5, 0, Math.PI * 2, false);
  const geo = new THREE.ExtrudeGeometry(silhouette ?? circle, {
    depth: 2.1,
    bevelEnabled: true,
    bevelSize: 0.72,
    bevelThickness: 0.85,
    bevelSegments: 5,
    curveSegments: 32,
  });
  const positions = geo.getAttribute("position"),
    uv = geo.getAttribute("uv");
  for (let i = 0; i < positions.count; i++)
    uv.setXY(i, positions.getX(i) / 24, 1 - positions.getY(i) / 24);
  // A local height map follows the imprints in the user's selected artwork.
  // The face and its grain share UVs, so both remain attached while turning.
  const surface = document.createElement("canvas");
  surface.width = surface.height = 256;
  const ctx = surface.getContext("2d")!;
  const pixels = ctx.createImageData(256, 256);
  let seed = 73;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = 156 + (seed >>> 27);
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.scale(256 / 24, 256 / 24);
  ctx.strokeStyle = "#484848";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [tag, attrs] of nodes.slice(1)) {
    if (tag !== "path" || !("d" in attrs)) continue;
    ctx.save();
    if ("transform" in attrs) {
      const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
      el.setAttribute("transform", String(attrs.transform));
      const m = el.transform.baseVal.consolidate()?.matrix;
      if (m) ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    }
    ctx.lineWidth = Number("strokeWidth" in attrs ? attrs.strokeWidth : 0.63);
    ctx.stroke(new Path2D(String(attrs.d)));
    ctx.restore();
  }
  chalk.bumpMap = new THREE.CanvasTexture(surface);
  chalk.bumpScale = 0.055;
  // A deboss catches less light in its valley. Use the same height field for
  // pigment and normal variation so the marking survives small mobile sizes.
  chalk.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float powder = texture2D(bumpMap, vBumpMapUv).r;
      float impression = 1.0 - smoothstep(0.32, 0.60, powder);
      diffuseColor.rgb *= 1.0 + 0.28 * (powder - 0.67) - 0.52 * impression;
    `,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      objectNormal.xy += position.xy * 0.14 * abs(objectNormal.z);
    `,
    );
  };
  geo.center();
  geo.computeBoundingBox();
  const bounds = geo.boundingBox!.getSize(new THREE.Vector3());
  const scale = 2.8 / Math.max(bounds.x, bounds.y);
  geo.scale(scale, -scale, -scale);
  const face = new THREE.Mesh(geo, chalk);
  face.rotation.z = (-(med.iconRotation ?? 0) * Math.PI) / 180;
  return face;
}

/** One form-based illustration; the model never infers a preparation from a brand name. */
export function preparationGeometry(med: ModelAppearance) {
  const root = new THREE.Group();
  const artwork = getSvgIcon(med.icon ?? "");
  const tint = new THREE.Color(
    artwork?.color?.hex ?? getMedicationColor(med.color).hex,
  );
  const enamel = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.36,
  });
  const ivory = new THREE.MeshStandardMaterial({
    color: 0xe9e4ed,
    roughness: 0.44,
  });
  function add(
    geo: THREE.BufferGeometry,
    mat: THREE.MeshStandardMaterial,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  if (med.form === "tablet") {
    enamel.roughness = 0.85;
    root.add(tablet(med, enamel));
  } else if (med.form === "capsule") {
    const shell = (radius: number, length: number) => {
      const points = [
        [0, 0],
        [radius, 0],
        [radius, length],
      ];
      for (let i = 1; i <= 16; i++) {
        const a = (i * Math.PI) / 32;
        points.push([radius * Math.cos(a), length + radius * Math.sin(a)]);
      }
      return profile(points);
    };
    add(shell(0.55, 0.78), enamel);
    const lower = add(shell(0.523, 0.76), ivory);
    lower.rotation.z = Math.PI;
    add(new THREE.CylinderGeometry(0.553, 0.555, 0.04, 56), enamel, 0, 0.026);
    root.rotation.z = -0.66;
  } else if (
    ["drops", "pump", "pump-bottle", "gel-dispenser"].includes(med.form)
  ) {
    const drops = med.form === "drops";
    const wide = med.form === "gel-dispenser";
    const body = add(
      profile([
        [0, -1.23],
        [0.48, -1.23],
        [0.58, -1.18],
        [0.6, -1.06],
        [0.6, 0.36],
        [0.57, 0.49],
        [0.36, 0.62],
        [0.25, 0.67],
        [0.25, 0.81],
        [0, 0.81],
      ]),
      enamel,
    );
    if (wide) body.scale.set(1.3, 1, 0.76);
    const label = add(
      new THREE.CylinderGeometry(0.604, 0.604, 0.61, 64),
      ivory,
      0,
      -0.34,
    );
    label.scale.copy(body.scale);
    add(
      profile([
        [0, 0.69],
        [0.34, 0.69],
        [0.36, 0.73],
        [0.36, 0.95],
        [0.34, 0.98],
        [0, 0.98],
      ]),
      ivory,
    );
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      add(
        new THREE.CylinderGeometry(0.015, 0.015, 0.17, 6),
        ivory,
        0.357 * Math.cos(a),
        0.84,
        0.357 * Math.sin(a),
      );
    }
    if (drops)
      add(
        profile([
          [0, 0.97],
          [0.25, 0.97],
          [0.23, 1.08],
          [0.17, 1.17],
          [0.15, 1.37],
          [0.12, 1.44],
          [0, 1.47],
        ]),
        enamel,
      );
    else {
      add(new THREE.CylinderGeometry(0.14, 0.14, 0.23, 28), enamel, 0, 1.08);
      add(new RoundedBoxGeometry(0.92, 0.18, 0.37, 3, 0.06), ivory, 0.21, 1.24);
    }
    root.rotation.z = -0.12;
  } else {
    // An unclassified preparation gets a neutral sample envelope.
    add(new RoundedBoxGeometry(1.74, 2.1, 0.2, 4, 0.09), enamel);
    add(new RoundedBoxGeometry(1.65, 0.18, 0.23, 3, 0.045), ivory, 0, 0.85);
    for (const y of [-0.85, -0.76])
      add(new RoundedBoxGeometry(1.57, 0.024, 0.22, 2, 0.01), ivory, 0, y);
    root.rotation.z = -0.2;
  }
  // Release even the unused palette swatch for a single-pigment object.
  return {
    root,
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      enamel.bumpMap?.dispose();
      enamel.dispose();
      ivory.dispose();
    },
  };
}
