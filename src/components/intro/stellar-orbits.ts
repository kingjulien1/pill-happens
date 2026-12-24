/** A kinetic orrery with a scored tablet at its center. Three separately banked
 * crescents carry their own star shoals through arrival and alignment into a single ring. */
import * as T from "three";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";
import { createShoal } from "./star-shoal";

const turn = Math.PI * 2;
const ease = T.MathUtils.smootherstep;
const orbits = [
  {
    radius: 2.08,
    ink: "#7166ff",
    edge: "#c6bbff",
    stars: "#ab98ff",
    tilt: 0.88,
    bank: -0.5,
  },
  {
    radius: 1.75,
    ink: "#388cf9",
    edge: "#99ebff",
    stars: "#81d7ff",
    tilt: -0.82,
    bank: 0.48,
  },
  {
    radius: 1.43,
    ink: "#ab62ff",
    edge: "#f3c6ff",
    stars: "#e2b9ff",
    tilt: 1.09,
    bank: 1.38,
  },
];

/** A tapered crescent with a raised ridge and a narrow bright lip. Split faces
 * keep the edge legible even as the front and back trade places. */
function crescent(radius: number, ink: string, edge: string) {
  const vertices: number[] = [],
    colors: number[] = [],
    ring: number[] = [],
    pearl: number[] = [],
    indices: number[] = [];
  const shades = [
    new T.Color(ink).multiplyScalar(0.66),
    new T.Color(ink),
    new T.Color(edge),
  ];
  const pearlShades = ["#635cb5", "#a9aff7", "#e7faff"].map(color => new T.Color(color));
  const edges = [-1, 0.25, 0.78, 1];
  for (let row = 0; row <= 120; row++) {
    const u = row / 120,
      a = -4.85 * (1 - u),
      width = 0.012 + 0.155 * Math.sin(Math.PI * u) ** 0.76;
    for (let strip = 0; strip < 3; strip++) {
      for (let side = 0; side < 2; side++) {
        const w = edges[strip + side],
          r = radius + w * width;
        vertices.push(
          r * Math.cos(a),
          r * Math.sin(a),
          0.14 * Math.sin(2 * a) + width * (1 - Math.abs(w)),
        );
        // Each finished blade spans one third of the same flat annulus.
        const endAngle = turn * (u - 1) / 3;
        const endRadius = 1.68 + w * .066;
        ring.push(endRadius * Math.cos(endAngle), endRadius * Math.sin(endAngle), 0);
        const finishColor = pearlShades[strip];
        pearl.push(finishColor.r, finishColor.g, finishColor.b);
        const c = shades[strip].clone().multiplyScalar(1 - .21 * Math.sin(u * Math.PI * 32) ** 16);
        colors.push(c.r, c.g, c.b);
      }
      const j = row * 6 + 2 * strip;
      if (row < 120) indices.push(j, j + 1, j + 6, j + 1, j + 7, j + 6);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.morphAttributes.position = [new T.Float32BufferAttribute(ring, 3)];
  geometry.morphAttributes.color = [new T.Float32BufferAttribute(pearl, 3)];
  geometry.morphAttributes.normal = [new T.Float32BufferAttribute(ring.map((_, i) => i % 3 === 2 ? 1 : 0), 3)];
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function playStellarOrbits(host: HTMLElement, start: number) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 45);
  renderer.setClearColor(0, 0);
  const sculpture = new T.Group();
  scene.add(sculpture);
  let frame = 0,
    stopped = false,
    observer: ResizeObserver | undefined;
  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", dispose);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    const geometry = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>();
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        geometry.add(obj.geometry);
        for (const m of Array.isArray(obj.material)
          ? obj.material
          : [obj.material])
          materials.add(m);
      }
    });
    geometry.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  try {
    scene.add(new T.HemisphereLight("#faf5ff", "#9c83d6", 1.65));
    const key = new T.DirectionalLight("#f0f9ff", 1.9);
    key.position.set(-4, 6, 6);
    scene.add(key);
    const tablet = new T.Group();
    sculpture.add(tablet);
    const face = new T.Shape();
    face.moveTo(0.042, -0.49);
    face.lineTo(0.042, 0.49);
    face.bezierCurveTo(0.29, 0.49, 0.5, 0.27, 0.5, 0);
    face.bezierCurveTo(0.5, -0.27, 0.29, -0.49, 0.042, -0.49);
    const wafer = new T.ExtrudeGeometry(face, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.034,
      bevelSegments: 4,
      curveSegments: 26,
    });
    wafer.translate(0, 0, -0.065);
    const halves = ["#d9d5ff", "#adc9ff"].map((color, i) => {
      const part = new T.Mesh(wafer, new T.MeshLambertMaterial({ color }));
      part.rotation.z = i * Math.PI;
      tablet.add(part);
      return part;
    });

    const bladeMaterial = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    const lanes = orbits.map((spec, i) => {
      const gimbal = new T.Group(),
        rotor = new T.Group();
      sculpture.add(gimbal);
      gimbal.add(rotor);
      const blade = new T.Mesh(crescent(spec.radius, spec.ink, spec.edge), bladeMaterial);
      rotor.add(blade);
      const stars = createShoal(spec.radius, spec.stars, i);
      rotor.add(stars);
      return { gimbal, rotor, blade, stars, spec };
    });

    // A fixed-depth field behind the moving blades.
    const skyGeometry = new T.BufferGeometry(),
      skyPositions: number[] = [];
    for (let i = 0; i < 650; i++) {
      const noise = (n: number) => {
        const x = Math.sin((i + 1) * n) * 43758.5453;
        return x - Math.floor(x);
      };
      skyPositions.push(
        (noise(13.13) - 0.5) * 35,
        (noise(31.48) - 0.5) * 23,
        -2 - noise(8.42) * 12,
      );
    }
    skyGeometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(skyPositions, 3),
    );
    const skyLight = new T.ShaderMaterial({
      uniforms: { seconds: { value: 0 }, pixelRatio: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float seconds, pixelRatio;
        varying float brightness;
        void main() {
          float seed=fract(sin(dot(position.xy,vec2(12.9,78.2)))*4375.3);
          brightness=.58+.32*sin(seconds*(.65+seed)+seed*30.);
          vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(pixelRatio*(1.+8.*pow(seed,9.))*15./(-mv.z),1.,16.);
        }`,
      fragmentShader: `
        varying float brightness;
        void main(){
          vec2 uv=abs(gl_PointCoord*2.-1.);
          float light=exp(-6.*dot(uv,uv))+.65*exp(-16.*min(uv.x,uv.y)-3.*max(uv.x,uv.y));
          gl_FragColor=vec4(.74,.82,1.,min(1.,light)*brightness);
        }`,
    });
    const sky = new T.Points(skyGeometry, skyLight);
    scene.add(sky);
    let framing = 1;
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(
        devicePixelRatio || 1,
        1.8,
        Math.sqrt(2300000 / (width * height)),
      );
      skyLight.uniforms.pixelRatio.value = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      framing = Math.max(1, 1 / camera.aspect);
      camera.updateProjectionMatrix();
      for (const { stars } of lanes)
        stars.material.uniforms.pixels.value =
          dpr * framing * Math.min(1.35, Math.min(width, height) / 410) * 8;
    }
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(host);
    renderer.domElement.addEventListener("webglcontextlost", dispose);
    host.append(renderer.domElement);
    const draw = () => {
      if (stopped) return;
      const t = Math.min(1, (performance.now() - start) / INTRO_DURATION_MS);
      const arrive = ease(t, 0, 0.24),
        swing = ease(t, 0.17, 0.63),
        align = ease(t, 0.53, 0.80);
      const travel = 0.68 * t + 0.7 * swing;
      const free = 1 - align;
      camera.position.set(
        0.32 * Math.sin(turn * t) * free,
        0.36 * Math.cos(turn * t) * free,
        framing * (9.6 - 1.6 * arrive - 0.58 * swing),
      );
      camera.lookAt(0, 0, 0);
      sculpture.rotation.set(
        0.26 * Math.sin(turn * t) * free,
        (-0.6 + 0.7 * arrive + 0.85 * swing) * free,
        (0.42 - 0.86 * swing) * free,
      );
      tablet.rotation.set(
        0.3 + turn * (0.8 * t + 0.38 * swing),
        turn * (1.12 * t + 0.54 * swing),
        0.45 + turn * 0.65 * t,
      );
      tablet.scale.setScalar(
        (0.12 + 0.88 * arrive) * free,
      );
      halves.forEach((part, i) => {
        part.position.x = (i === 0 ? 1 : -1) * 0.14 * Math.sin(Math.PI * swing);
      });
      lanes.forEach(({ gimbal, rotor, blade, stars, spec }, i) => {
        const entry = ease(t, 0.018 * i, 0.25 + 0.028 * i),
          direction = i === 1 ? -1 : 1;
        gimbal.position.set(
          (i - 1) * 3.3 * (1 - entry),
          (i === 1 ? -2.8 : 1.9) * (1 - entry),
          -2 * (1 - entry),
        );
        gimbal.scale.setScalar(0.32 + 0.68 * entry);
        gimbal.rotation.set(
          (spec.tilt + 0.62 * Math.sin(turn * t + 2 * i)) * free +
            direction * turn * ease(t, 0.18 + 0.06 * i, 0.56 + 0.064 * i),
          (0.5 * Math.cos(turn * t + i) + direction * 0.77 * swing) * free,
          (spec.bank + direction * 0.38 * Math.sin(turn * t)) * free,
        );
        rotor.rotation.z = direction * turn * (travel * free + align) + i * turn / 3;
        blade.morphTargetInfluences![0] = align;
        stars.material.uniforms.time.value = (t * INTRO_DURATION_MS) / 1000;
        stars.material.uniforms.reveal.value = (0.25 + 0.75 * entry) * free;
      });
      skyLight.uniforms.seconds.value = (t * INTRO_DURATION_MS) / 1000;
      sky.rotation.z = 0.03 + 0.12 * travel;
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
