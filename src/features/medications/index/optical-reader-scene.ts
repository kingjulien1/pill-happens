import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { gsap } from "gsap";

/** Seven glass sample wells on a machined rail. The renderer wakes only for a
 * resize, a new reading or the short travel of the inspection collar. */
export function mountOpticalReader(canvas: HTMLCanvasElement) {
  const options = {
    alpha: true,
    antialias: true,
    powerPreference: "low-power" as const,
  };
  const context = canvas.getContext("webgl2", options);
  if (!context || !(context instanceof WebGL2RenderingContext))
    throw new Error("WebGL2 unavailable");
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7.3, 7.3, 2, -2, 0.1, 60);
  camera.position.set(0, 5.2, 13);
  camera.lookAt(0, 0.35, 0);
  const geos = new Set<THREE.BufferGeometry>(),
    materials = new Set<THREE.Material>();
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = scene,
  ) => {
    geos.add(geometry);
    materials.add(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const enamel = (color: number, metalness = 0.4) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.36 });
  scene.add(new THREE.HemisphereLight(0xffefff, 0x645380, 2.45));
  const key = new THREE.DirectionalLight(0xe4eeff, 3.4);
  key.position.set(-4, 8, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xa788ff, 2.2);
  fill.position.set(5, 2, -3);
  scene.add(fill);
  const alloy = enamel(0x9e99bc),
    black = enamel(0x332c4a),
    copper = enamel(0xb78c70);
  const box = (w: number, h: number, d: number, radius: number) =>
    new RoundedBoxGeometry(w, h, d, 2, radius);
  add(box(14.15, 0.29, 1.56, 0.13), black, 0, -0.28, 0.04);
  add(box(14.05, 0.13, 1.5, 0.06), alloy, 0, -0.1, 0);
  add(box(13.76, 0.1, 1.33, 0.045), black, 0, -0.015, 0);
  add(box(13.65, 0.025, 0.045, 0.01), copper, 0, 0.065, 0.59);
  const tick = new THREE.BoxGeometry(0.032, 0.027, 0.12);
  for (let i = 0; i < 35; i++) add(tick, alloy, (i - 17) * 0.386, 0.055, 0.42);
  const centers = Array.from({ length: 7 }, (_, i) => (i - 3) * 1.94);
  const well = new THREE.CylinderGeometry(0.56, 0.6, 0.11, 32);
  const lens = new THREE.SphereGeometry(
    0.49,
    36,
    18,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const seat = new THREE.CylinderGeometry(0.51, 0.52, 0.06, 36);
  const lip = new THREE.TorusGeometry(0.545, 0.027, 6, 40);
  const inset = enamel(0x28213d, 0.29);
  const wells = centers.map((x, i) => {
    add(well, alloy, x, 0.09, -0.04);
    add(seat, inset, x, 0.164, -0.04);
    add(lip, copper, x, 0.154, -0.04).rotation.x = -Math.PI / 2;
    // View-dependent rim light and a reflected strip distinguish each curved lens from the carrier.
    const glass = new THREE.ShaderMaterial({
      uniforms: {
        tint: { value: new THREE.Color().setHSL(0.77 - i * 0.05, 0.69, 0.5) },
        level: { value: 0 },
      },
      vertexShader: `varying vec3 n; varying vec3 eye;
        void main(){ vec4 p=modelViewMatrix*vec4(position,1.); eye=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform vec3 tint; uniform float level; varying vec3 n; varying vec3 eye;
        void main(){vec3 N=normalize(n),V=normalize(eye);float rim=pow(1.-max(dot(N,V),0.),2.5);
        float glint=smoothstep(.94,.997,dot(N,normalize(vec3(-.48,.65,.85))));
        float edge=pow(1.-abs(N.y),3.);
        vec3 c=tint*(.13+.66*level+.22*N.y)+rim*vec3(.18,.30,.39)+edge*vec3(.035,.045,.055)+glint*vec3(.60,.66,.76);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    const m = add(lens, glass, x, 0.195, -0.04);
    return m;
  });
  const collar = new THREE.Group();
  scene.add(collar);
  const brass = enamel(0xe9b38e, 0.48);
  for (const z of [-0.74, 0.76])
    add(box(1.48, 0.13, 0.12, 0.05), brass, 0, 0.14, z, collar);
  for (const x of [-0.73, 0.73])
    add(box(0.12, 0.13, 1.53, 0.05), brass, x, 0.14, 0, collar);
  add(box(0.34, 0.1, 0.2, 0.045), brass, 0, 0.025, 0.79, collar);
  let timeline: gsap.core.Timeline | undefined;
  let ready = false;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function render() {
    renderer.render(scene, camera);
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = (7.15 * h) / w;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  function finish() {
    timeline?.progress(1);
  }
  function visibility() {
    if (document.hidden) finish();
  }
  document.addEventListener("visibilitychange", visibility);
  motion.addEventListener("change", finish);
  size();
  return {
    update(counts: readonly number[], selected: number) {
      const max = Math.max(1, ...counts);
      timeline?.kill();
      wells.forEach((well, i) => {
        const level = (counts[i] ?? 0) / max;
        well.visible = level > 0;
        well.scale.set(1, 0.06 + level * 1.77, 1);
        if (well.material instanceof THREE.ShaderMaterial)
          well.material.uniforms.level.value = level;
      });
      const x = centers[selected];
      if (!ready || motion.matches || document.hidden) {
        collar.position.x = x;
        render();
      } else {
        timeline = gsap
          .timeline({ onUpdate: render })
          .addLabel("index")
          .to(
            collar.position,
            { x, duration: 0.38, ease: "power3.out" },
            "index",
          )
          .fromTo(
            collar.position,
            { y: 0.09 },
            { y: 0, duration: 0.2, ease: "sine.out" },
            "index+=0.12",
          );
      }
      ready = true;
    },
    dispose() {
      resize.disconnect();
      timeline?.kill();
      motion.removeEventListener("change", finish);
      document.removeEventListener("visibilitychange", visibility);
      for (const g of geos) g.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
}
