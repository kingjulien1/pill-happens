/** A small enamel sculpture of the four-pocket app mark. The dial, enamel and
 * studio reflections are drawn locally, so the sequence needs no model or HDR downloads. */
import * as T from "three";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

const turn = Math.PI * 2;
const ease = (t: number) => t * t * (3 - 2 * t);
const phase = (time: number, from: number, to: number) =>
  ease(T.MathUtils.clamp((time - from) / (to - from), 0, 1));

function paintedTexture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Missing texture canvas");
  paint(ctx);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/** A photographed-metal style reflection map: cool strip light, warm rim and dark horizon. */
function studioTexture() {
  return paintedTexture(256, (ctx) => {
    const sky = ctx.createLinearGradient(36, 0, 195, 256);
    for (const [stop, color] of [
      [0, "#72768f"],
      [0.16, "#f7f1ff"],
      [0.29, "#aba7c7"],
      [0.43, "#5e587b"],
      [0.5, "#373046"],
      [0.55, "#a4a8c9"],
      [0.68, "#ddd9f1"],
      [0.88, "#686580"],
      [1, "#e8c8dd"],
    ] as const)
      sky.addColorStop(stop, color);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(74, 62);
    ctx.rotate(-0.53);
    ctx.scale(1, 0.2);
    const strip = ctx.createRadialGradient(0, 0, 1, 0, 0, 95);
    strip.addColorStop(0, "#ffffff");
    strip.addColorStop(0.55, "#fff9ffee");
    strip.addColorStop(1, "#fff9ff00");
    ctx.fillStyle = strip;
    ctx.fillRect(-96, -96, 192, 192);
  });
}

function dialTexture() {
  return paintedTexture(768, (ctx) => {
    ctx.translate(384, 384);
    for (const r of [300, 333]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, turn);
      ctx.strokeStyle = "#b0a7e04a";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    for (let i = 0; i < 96; i++) {
      const hour = i % 4 === 0;
      ctx.save();
      ctx.rotate((i * turn) / 96);
      ctx.beginPath();
      ctx.moveTo(0, -328);
      ctx.lineTo(0, hour ? -312 : -324);
      ctx.strokeStyle = hour ? "#e2d7f0cc" : "#c2abe678";
      ctx.lineWidth = hour ? 2.4 : 1.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.font = "500 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d6c9e8";
    ["00", "06", "12", "18"].forEach((label, i) =>
      ctx.fillText(
        label,
        Math.sin((i * turn) / 4) * 357,
        -Math.cos((i * turn) / 4) * 357,
      ),
    );
  });
}

/** One closed pocket between two of the original logo's cubic seams.
 * Converting the SVG axes here lets the four pieces rotate about the true join. */
function enamelProfile() {
  const x = (n: number) => (n - 64) / 51;
  const y = (n: number) => (63 - n) / 51;
  const s = new T.Shape();
  s.moveTo(x(64), y(22));
  s.bezierCurveTo(x(37), y(-5), x(7), y(3), x(6), y(28));
  s.bezierCurveTo(x(5), y(40), x(14), y(51), x(23), y(63));
  s.bezierCurveTo(x(41), y(44), x(70), y(33), x(67), y(57));
  s.quadraticCurveTo(x(66), y(60), 0, 0);
  s.quadraticCurveTo(x(67), y(65), x(70), y(66));
  s.bezierCurveTo(x(94), y(69), x(83), y(40), x(64), y(22));
  return s;
}

export function playSculpture(host: HTMLElement, start: number) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  let frame = 0;
  let observer: ResizeObserver | undefined;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", dispose);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    geometries.forEach((item) => item.dispose());
    materials.forEach((item) => item.dispose());
    textures.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  try {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 30);
    const assembly = new T.Group();
    scene.add(assembly);
    const wheel = new T.Group();
    assembly.add(wheel);
    const mark = new T.Group();
    assembly.add(mark);
    const map = studioTexture();
    textures.add(map);
    const dialMap = dialTexture();
    textures.add(dialMap);
    const metal = (color: string) => {
      const material = new T.MeshMatcapMaterial({ matcap: map, color });
      materials.add(material);
      return material;
    };
    const mesh = (
      geometry: T.BufferGeometry,
      material: T.Material,
      parent: T.Group,
    ) => {
      geometries.add(geometry);
      materials.add(material);
      const item = new T.Mesh(geometry, material);
      parent.add(item);
      return item;
    };
    const dial = mesh(
      new T.PlaneGeometry(4.7, 4.7),
      new T.MeshBasicMaterial({
        map: dialMap,
        transparent: true,
        depthWrite: false,
      }),
      wheel,
    );
    dial.position.z = -0.26;
    // A two-tone capsule sweeps the dial like the hand of a tracking-day clock.
    const hand = new T.Group();
    wheel.add(hand);
    const bead = new T.Group();
    hand.add(bead);
    bead.position.set(0, 2.035, -0.19);
    const end = new T.SphereGeometry(0.056, 18, 12, 0, turn, 0, Math.PI / 2);
    const half = new T.CylinderGeometry(0.056, 0.056, 0.06, 18, 1, true);
    for (const direction of [-1, 1]) {
      const material = metal(direction === 1 ? "#fde2ef" : "#84cadd");
      const cap = mesh(end, material, bead);
      cap.rotation.z = (-direction * Math.PI) / 2;
      cap.position.x = direction * 0.06;
      const body = mesh(half, material, bead);
      body.rotation.z = Math.PI / 2;
      body.position.x = direction * 0.03;
    }
    const profile = enamelProfile();
    const volume = new T.ExtrudeGeometry(profile, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.063,
      bevelSegments: 5,
      curveSegments: 26,
    });
    // Bend the face normals so the studio reflection sweeps across the enamel.
    const positions = volume.getAttribute("position");
    const normals = volume.getAttribute("normal");
    const normal = new T.Vector3();
    for (let i = 0; i < normals.count; i++) {
      normal.fromBufferAttribute(normals, i);
      const crown = Math.max(0, normal.z) ** 2;
      normal.x += (positions.getX(i) + 0.56) * 0.75 * crown;
      normal.y += (positions.getY(i) - 0.56) * 0.75 * crown;
      normal.normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
    }
    const contour = profile
      .getPoints(24)
      .map((p) => new T.Vector3(p.x, p.y, 0.197));
    contour.pop(); // The closed spline supplies the final segment to its first point.
    const lip = new T.TubeGeometry(
      new T.CatmullRomCurve3(contour, true),
      170,
      0.018,
      8,
      true,
    );
    const silver = metal("#f4def5");
    const petals = ["#d9b5ff", "#83c7de", "#b2b1ff", "#ecc2d4"].map(
      (tone, i) => {
        const pivot = new T.Group();
        const pocket = new T.Group();
        mark.add(pivot);
        pivot.add(pocket);
        pivot.rotation.z = (i * Math.PI) / 2;
        mesh(volume, metal(tone), pocket);
        mesh(lip, silver, pocket);
        return pocket;
      },
    );
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(host);
    renderer.domElement.addEventListener("webglcontextlost", dispose);
    host.append(renderer.domElement);
    const draw = () => {
      if (disposed) return;
      const t = Math.min(1, (performance.now() - start) / INTRO_DURATION_MS);
      const arrive = phase(t, 0, 0.5),
        depart = phase(t, 0.79, 1);
      const orbit = phase(t, 0.03, 0.73);
      camera.position.z = 8.05 - 0.4 * arrive - 0.55 * depart;
      assembly.rotation.set(
        0.85 * (1 - arrive) + 0.18 * Math.sin(t * turn) - 0.26 * depart,
        -0.5 * (1 - arrive) + 0.15 * Math.sin(t * turn + 0.4),
        0.08 * (1 - arrive),
      );
      mark.rotation.z =
        -0.72 * (1 - arrive) + 0.035 * Math.sin(t * turn) + 0.31 * depart;
      mark.scale.setScalar(0.79 + 0.21 * arrive - 0.13 * depart);
      wheel.rotation.z = 0.55 * (1 - arrive) - 0.18 * depart;
      dial.material.opacity = (0.18 + 0.82 * arrive) * (1 - depart);
      hand.rotation.z = 0.4 - orbit * turn - 0.75 * depart;
      petals.forEach((pocket, i) => {
        const close = phase(t, 0.04 + i * 0.034, 0.45 + i * 0.034);
        const gap = 0.056 + 0.69 * (1 - close) + 0.11 * depart;
        pocket.position.set(
          -gap * 0.78,
          gap,
          -0.24 + 0.34 * (1 - close) * Math.cos(i * 1.6),
        );
        pocket.rotation.set(
          0.73 * (1 - close),
          -0.77 * (1 - close) + 0.055 * Math.sin(t * turn),
          0.38 * (1 - close),
        );
      });
      renderer.render(scene, camera);
      if (!host.hasAttribute("data-rendered"))
        host.setAttribute("data-rendered", "");
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
