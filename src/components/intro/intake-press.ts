/** A miniature receipt press turns a single capsule into a paper intake record.
 * Everything, including the print on the ticket, is drawn locally. */
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

const ink = "#32203f";
const paper = "#ede9fe";
const progress = (t: number, from: number, to: number) =>
  T.MathUtils.smootherstep(t, from, to);

/** The graphic is illustrative. It never uses a real medication or dosage. */
function printTicket() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Missing ticket canvas");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 512, 480);
  ctx.fillStyle = ink;
  ctx.font = "bold 63px system-ui, sans-serif";
  ctx.fillText("Intake log", 34, 102);
  ctx.fillRect(36, 132, 440, 5);
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText("DOSE HISTORY", 36, 189);
  [103, 103, 81, 81, 61, 61, 46].forEach((h, i) => {
    ctx.fillStyle = i === 6 ? "#c026d3" : "#8b5cf6";
    ctx.fillRect(37 + i * 64, 337 - h, 42, h);
  });
  ctx.fillStyle = ink;
  for (let x = 36; x < 475; x += 22) ctx.fillRect(x, 392, 11, 3);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function playIntakePress(host: HTMLElement, start: number) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 50);
  const press = new T.Group();
  scene.add(press);
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  let ticketTexture: T.Texture | undefined;
  let observer: ResizeObserver | undefined;
  let frame = 0;
  let disposed = false;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", dispose);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    ticketTexture?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  try {
    scene.add(new T.HemisphereLight("#ffffff", "#d9c6ed", 1.75));
    const key = new T.DirectionalLight("#fff5ef", 2);
    key.position.set(-4, 8, 5);
    scene.add(key);

    function piece(
      geometry: T.BufferGeometry,
      color: string,
      parent: T.Group = press,
    ) {
      const material = new T.MeshLambertMaterial({ color });
      geometries.add(geometry);
      materials.add(material);
      const mesh = new T.Mesh(geometry, material);
      parent.add(mesh);
      return mesh;
    }
    function block(
      w: number,
      h: number,
      d: number,
      radius: number,
      color: string,
      x: number,
      y: number,
      z: number,
    ) {
      const mesh = piece(new RoundedBoxGeometry(w, h, d, 3, radius), color);
      mesh.position.set(x, y, z);
      return mesh;
    }
    // A lower plinth and stepped upper shell keep the silhouette clear from above.
    block(3.55, 0.34, 1.95, 0.15, "#695389", 0, -0.47, 0);
    block(3.65, 1.12, 2.03, 0.22, "#a78bfa", 0, 0.13, 0);
    block(3.43, 0.14, 1.83, 0.067, "#c4b5fd", 0, 0.7, 0);
    block(2.07, 0.057, 0.83, 0.028, "#735ba2", -0.27, 0.786, 0);
    block(1.91, 0.062, 0.68, 0.03, ink, -0.27, 0.8, 0);
    const button = block(0.39, 0.16, 0.43, 0.075, "#5eead4", 1.22, 0.82, -0.02);
    block(2.43, 0.19, 0.092, 0.045, ink, 0, 0.26, 1.015);
    for (let i = 0; i < 3; i++)
      block(0.07, 0.22, 0.045, 0.022, "#6d5490", -1.5 + i * 0.13, -0.15, 1.006);
    const lamp = block(0.18, 0.09, 0.052, 0.042, "#493457", 1.43, 0.24, 1.01);

    // Each half is a single turned solid. The seam follows the capsule during its tumble.
    const capsule = new T.Group();
    press.add(capsule);
    const radius = 0.28;
    const profile = [new T.Vector2(radius, 0), new T.Vector2(radius, 0.36)];
    for (let i = 1; i <= 16; i++) {
      const a = ((i / 16) * Math.PI) / 2;
      profile.push(
        new T.Vector2(radius * Math.cos(a), 0.36 + radius * Math.sin(a)),
      );
    }
    const half = new T.LatheGeometry(profile, 40);
    piece(half, "#f0abfc", capsule);
    piece(half, "#c026d3", capsule).rotation.z = Math.PI;

    ticketTexture = printTicket();
    const sheet = new T.PlaneGeometry(1, 1, 1, 48);
    const positions = sheet.getAttribute("position");
    const uv = sheet.getAttribute("uv");
    const ticketInk = new T.MeshBasicMaterial({
      map: ticketTexture,
      side: T.DoubleSide,
    });
    geometries.add(sheet);
    materials.add(ticketInk);
    const ticket = new T.Mesh(sheet, ticketInk);
    ticket.frustumCulled = false;
    press.add(ticket);
    function feed(fraction: number) {
      // Unroll from a fixed lip. The printed leading edge comes out first and keeps its scale.
      for (let row = 0; row <= 48; row++) {
        const along = row / 48;
        const length = along * fraction;
        for (let side = 0; side < 2; side++) {
          const i = row * 2 + side;
          positions.setXYZ(
            i,
            (side - 0.5) * 2.12,
            0.255 - 1.83 * length,
            1.079 + 0.14 * Math.sin(length * Math.PI) + 0.41 * length * length,
          );
          uv.setXY(i, side, fraction * (1 - along));
        }
      }
      positions.needsUpdate = uv.needsUpdate = true;
    }
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const span = 2.62;
      camera.left = (-span * width) / height;
      camera.right = -camera.left;
      camera.top = span;
      camera.bottom = -span;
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
      const enter = progress(t, 0, 0.19),
        tip = progress(t, 0.1, 0.35),
        drop = progress(t, 0.29, 0.45);
      const stamp = progress(t, 0.41, 0.46) - progress(t, 0.46, 0.54);
      const leave = progress(t, 0.91, 1);
      press.position.y = -0.42 * (1 - enter) - 0.08 * stamp - 0.26 * leave;
      press.rotation.y = -0.33 * (1 - enter) + 0.09 * progress(t, 0.55, 0.88);
      const front = progress(t, 0.27, 0.76);
      camera.position.set(3.2 - 0.85 * front, 6.7 - 3.85 * front, 9);
      camera.lookAt(0, 0.35 - 0.52 * front, 0);
      capsule.visible = t < 0.45;
      capsule.position.set(
        -0.27 - 0.53 * (1 - tip),
        2.52 - 0.31 * tip - 1.79 * drop,
        0,
      );
      capsule.rotation.set(0.16 * (1 - tip), 0, 0.38 + 1.19 * tip);
      button.position.y = 0.82 - 0.096 * stamp;
      lamp.material.color.set(t < 0.45 ? "#493457" : "#5eead4");
      ticket.visible = t > 0.46;
      feed(
        0.4 * progress(t, 0.46, 0.56) +
          0.37 * progress(t, 0.565, 0.67) +
          0.23 * progress(t, 0.68, 0.78),
      );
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
