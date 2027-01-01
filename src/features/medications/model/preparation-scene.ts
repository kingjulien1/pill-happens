import * as THREE from "three";
import { gsap } from "gsap";
import type { Medication } from "@/lib/domain";
import { preparationGeometry } from "./preparation-geometry";

export function mountPreparation(
  canvas: HTMLCanvasElement,
  med: Pick<Medication, "form" | "color" | "icon" | "iconRotation">,
  still: boolean,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.z = 8;
  const sample = preparationGeometry(med),
    pivot = new THREE.Group();
  scene.add(pivot);
  pivot.add(sample.root);
  const home = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-0.24, med.form === "tablet" ? 0.64 : -0.44, -0.13),
  );
  pivot.quaternion.copy(home);
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0x726385, 1.8));
  for (const [x, y, z, intensity, color] of [
    [-3, 5, 4, 2.9, 0xfff0d7],
    [2, 1, -2, 3, 0xcebdff],
    [3, -1, 4, 0.7, 0xbadfff],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const xAxis = new THREE.Vector3(1, 0, 0),
    yAxis = new THREE.Vector3(0, 1, 0),
    turn = new THREE.Quaternion();
  let active = false,
    paused = still,
    reduced = still,
    dragging = false,
    frame = 0,
    last = 0;
  let glideX = 0,
    glideY = 0;
  const intro = gsap
    .timeline({ paused: true })
    .fromTo(
      sample.root.scale,
      { x: 0.92, y: 0.92, z: 0.92 },
      { x: 1, y: 1, z: 1, duration: 0.65, ease: "power3.out" },
    );
  if (still) intro.progress(1);
  function paint() {
    renderer.render(scene, camera);
  }
  function spin(x: number, y: number) {
    pivot.quaternion
      .premultiply(turn.setFromAxisAngle(xAxis, y))
      .premultiply(turn.setFromAxisAngle(yAxis, x))
      .normalize();
  }
  function tick(time: number) {
    frame = 0;
    if (!active) return;
    const elapsed = time - last;
    if (elapsed >= 1000 / 30 - 1) {
      const dt = last ? Math.min(elapsed / 1000, 0.065) : 0;
      last = time;
      if (!dragging) {
        spin((paused ? 0 : 0.31) * dt + glideX * dt, glideY * dt);
        const decay = Math.exp(-6 * dt);
        glideX *= decay;
        glideY *= decay;
      }
      paint();
    }
    if (
      !paused ||
      Math.abs(glideX) + Math.abs(glideY) > 0.012 ||
      intro.isActive()
    )
      frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (active && !frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const span = 1.79 * Math.max(1, h / w);
    camera.left = (-span * w) / h;
    camera.right = (span * w) / h;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (active) paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    visible(value: boolean) {
      active = value;
      if (!value) {
        cancelAnimationFrame(frame);
        frame = 0;
        intro.pause();
      } else {
        if (!reduced && intro.progress() < 1) intro.play();
        paint();
        wake();
      }
    },
    motion(userPaused: boolean, reduce: boolean) {
      paused = userPaused || reduce;
      reduced = reduce;
      if (paused) {
        glideX = glideY = 0;
        intro.progress(1).pause();
      }
      if (active) paint();
      wake();
    },
    begin() {
      dragging = true;
      glideX = glideY = 0;
    },
    move(dx: number, dy: number) {
      spin(dx * 0.014, dy * 0.014);
      if (active) paint();
    },
    end(vx: number, vy: number) {
      dragging = false;
      if (!paused) {
        glideX = THREE.MathUtils.clamp(vx * 0.01, -4, 4);
        glideY = THREE.MathUtils.clamp(vy * 0.01, -4, 4);
      }
      wake();
    },
    reset() {
      pivot.quaternion.copy(home);
      glideX = glideY = 0;
      if (active) paint();
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      intro.kill();
      observer.disconnect();
      sample.dispose();
      renderer.dispose();
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}
