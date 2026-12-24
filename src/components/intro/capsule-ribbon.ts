/** An eight-second capsule duet. The two shells, striped ribbon and particles
 * sample one moving spine, so the choreography holds together at any frame rate. */
import * as T from "three";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

const palette = ["#f027c5", "#a477ff", "#64e8dc", "#ffc9fa"];
const tau = Math.PI * 2;
const steps = 96;
const phase = T.MathUtils.smootherstep;

/** Zero radius at the mouths keeps the ends attached as the helix winds and unwinds. */
function spine(
  out: T.Vector3,
  u: number,
  opening: number,
  wind: number,
  roll: number,
) {
  const envelope = Math.sin(Math.PI * u) ** 2 * opening;
  const angle = tau * wind * u + roll;
  return out.set(
    (2 * u - 1) * 1.8 * opening + 0.83 * envelope * Math.cos(angle),
    envelope * (1.24 * Math.sin(angle) + 0.28 * Math.sin(Math.PI * u)),
    envelope * 1.13 * Math.cos(angle),
  );
}

export function playCapsuleRibbon(host: HTMLElement, start: number) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, 0.1, 30);
  const dance = new T.Group();
  scene.add(dance);
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  let frame = 0,
    disposed = false;
  let observer: ResizeObserver | undefined;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", dispose);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    scene.traverse((object) => {
      if (object instanceof T.InstancedMesh) object.dispose();
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }

  try {
    scene.add(new T.HemisphereLight("#ffffff", "#a788b9", 1.9));
    const key = new T.DirectionalLight("#fff5fd", 1.8);
    key.position.set(-3, 6, 6);
    scene.add(key);
    function solid(geometry: T.BufferGeometry, color: string, parent: T.Group) {
      const material = new T.MeshLambertMaterial({ color });
      geometries.add(geometry);
      materials.add(material);
      const mesh = new T.Mesh(geometry, material);
      parent.add(mesh);
      return mesh;
    }

    // Turn the wall back inside the mouth. The reveal exposes a real recessed interior.
    const radius = 0.37;
    const profile = [
      new T.Vector2(0, 0.14),
      new T.Vector2(radius * 0.83, 0.14),
      new T.Vector2(radius * 0.84, 0.025),
      new T.Vector2(radius * 0.88, 0),
      new T.Vector2(radius * 0.97, 0),
      new T.Vector2(radius, 0.025),
      new T.Vector2(radius, 0.43),
    ];
    for (let i = 1; i <= 20; i++) {
      const a = ((i / 20) * Math.PI) / 2;
      profile.push(
        new T.Vector2(radius * Math.cos(a), 0.43 + radius * Math.sin(a)),
      );
    }
    const half = new T.LatheGeometry(profile, 56);
    const rim = new T.TorusGeometry(radius * 0.92, 0.012, 8, 56);
    const shells = [-1, 1].map((side, i) => {
      const shell = new T.Group();
      dance.add(shell);
      const body = solid(half, palette[i], shell);
      body.rotation.z = (-side * Math.PI) / 2;
      solid(rim, i === 0 ? palette[3] : palette[2], shell).rotation.y =
        Math.PI / 2;
      return shell;
    });

    // Duplicate the stripe edges so the three ink colors meet sharply as the strip twists.
    const ribbon = new T.BufferGeometry();
    const positions = new T.Float32BufferAttribute(
      new Float32Array((steps + 1) * 6 * 3),
      3,
    );
    positions.setUsage(T.DynamicDrawUsage);
    const colors: number[] = [],
      indices: number[] = [];
    const stripes = [palette[2], palette[1], palette[0]].map(
      (c) => new T.Color(c),
    );
    for (let row = 0; row <= steps; row++) {
      for (let stripe = 0; stripe < 3; stripe++) {
        const c = stripes[stripe];
        colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
        const j = row * 6 + stripe * 2;
        if (row < steps) indices.push(j, j + 6, j + 1, j + 1, j + 6, j + 7);
      }
    }
    ribbon.setAttribute("position", positions);
    ribbon.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    ribbon.setIndex(indices);
    const fabric = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    geometries.add(ribbon);
    materials.add(fabric);
    const strip = new T.Mesh(ribbon, fabric);
    strip.frustumCulled = false;
    dance.add(strip);

    const grains = new T.IcosahedronGeometry(1, 0);
    const dye = new T.MeshLambertMaterial({ flatShading: true });
    geometries.add(grains);
    materials.add(dye);
    const flecks = new T.InstancedMesh(grains, dye, 60);
    flecks.frustumCulled = false;
    flecks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    dance.add(flecks);
    const particlePose = new T.Object3D();
    // Seeded offsets make the release reproducible, including when a slow frame is skipped.
    const seeds = Array.from({ length: flecks.count }, (_, i) => {
      const beat = i % 3;
      const jitter = (i * 0.41421356) % 1;
      const f = (i * 0.61803398875) % 1;
      return {
        angle: tau * f,
        beat,
        jitter,
        begins:
          [0.19, 0.33, 0.664][beat] + jitter * (beat === 1 ? 0.18 : 0.038),
        duration: [0.21, 0.24, 0.155][beat],
        size: 0.026 + 0.039 * ((i * 0.75487766) % 1),
      };
    });
    const center = new T.Vector3(),
      ahead = new T.Vector3(),
      side = new T.Vector3(),
      depth = new T.Vector3();
    const towardsCamera = new T.Vector3(0, 0, 1);
    const edges = [-1, -0.6, 0.31, 1];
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
      const arrival = phase(t, 0, 0.19),
        split = phase(t, 0.17, 0.43),
        catchUp = phase(t, 0.62, 0.82),
        exit = phase(t, 0.86, 1);
      const opening = split - catchUp;
      const roll = -0.65 + tau * (0.64 * split + 0.73 * phase(t, 0.37, 0.76));
      const wind = 0.78 + 0.67 * phase(t, 0.3, 0.59) - 0.56 * catchUp;
      camera.position.z = 10.4 - 1.0 * arrival + 0.72 * opening - 0.5 * exit;
      dance.position.set(
        -2.6 * (1 - arrival) + 2.56 * exit,
        1.22 * (1 - arrival) -
          0.52 * Math.sin(arrival * Math.PI) -
          0.15 * Math.sin(t * tau) +
          1.55 * exit,
        0,
      );
      dance.rotation.set(
        0.15 + 0.4 * Math.sin(t * tau) + 0.75 * exit,
        -0.22 + 0.4 * Math.sin(t * tau * 1.1),
        -0.9 +
          1.3 * arrival +
          0.5 * split -
          1.42 * phase(t, 0.4, 0.77) +
          1.68 * exit,
      );
      const squash =
        Math.sin(Math.PI * phase(t, 0.115, 0.245)) * 0.105 +
        Math.sin(Math.PI * phase(t, 0.77, 0.87)) * 0.1;
      dance.scale.set(1 - squash, 1 + squash * 0.72, 1 + squash * 0.72);
      dance.scale.multiplyScalar((0.08 + 0.92 * arrival) * (1 - exit));
      shells.forEach((shell, i) => {
        const sign = i === 0 ? -1 : 1;
        shell.position.set(sign * 1.8 * opening, 0, 0);
        shell.rotation.y = sign * 0.47 * opening * Math.cos(roll);
        shell.rotation.z = sign * 0.32 * opening * Math.sin(roll);
      });
      strip.visible = opening > 0.003;
      if (strip.visible) {
        for (let row = 0; row <= steps; row++) {
          const u = row / steps;
          spine(center, u, opening, wind, roll);
          spine(ahead, u + 0.0005, opening, wind, roll)
            .sub(center)
            .normalize();
          side.crossVectors(towardsCamera, ahead).normalize();
          depth.crossVectors(ahead, side);
          const twist =
            0.7 * Math.sin(tau * u + roll) +
            1.12 * Math.sin(Math.PI * u) * Math.cos(roll + 0.6);
          side
            .multiplyScalar(Math.cos(twist))
            .addScaledVector(depth, Math.sin(twist));
          side.multiplyScalar((0.115 + 0.17 * Math.sin(Math.PI * u)) * opening);
          for (let stripe = 0; stripe < 3; stripe++) {
            for (let edge = 0; edge < 2; edge++) {
              const d = edges[stripe + edge];
              positions.setXYZ(
                row * 6 + stripe * 2 + edge,
                center.x + d * side.x,
                center.y + d * side.y,
                center.z + d * side.z,
              );
            }
          }
        }
        positions.needsUpdate = true;
        ribbon.computeVertexNormals();
      }
      flecks.count = 0;
      seeds.forEach(({ angle, jitter, size, begins, beat, duration }, i) => {
        // One spray at the opening seam, one stream along the ribbon and a final
        // inward spiral at the catch. Only particles inside their beat are drawn.
        const life = (t - begins) / duration;
        if (life <= 0 || life >= 1) return;
        const radius = (beat === 2 ? 1 - life : life) * (0.55 + 0.78 * jitter);
        const a = angle + (beat === 2 ? 2.45 : -0.7) * life;
        const u = beat === 1 ? life : 0.5;
        spine(center, u, opening, wind, roll);
        const spread = beat === 1 ? 0.24 : radius;
        particlePose.position.set(
          center.x + Math.cos(a) * spread,
          center.y + Math.sin(a) * spread,
          center.z + Math.sin(angle * 2.7) * spread,
        );
        particlePose.rotation.set(a, angle + life * 3, a + 0.5);
        const scale = size * Math.sin(life * Math.PI) ** 0.55;
        particlePose.scale.set(scale * 1.85, scale * 0.76, scale);
        particlePose.updateMatrix();
        flecks.setMatrixAt(flecks.count, particlePose.matrix);
        flecks.setColorAt(flecks.count, particleColors[i % 4]);
        flecks.count++;
      });
      flecks.instanceMatrix.needsUpdate = true;
      if (flecks.instanceColor) flecks.instanceColor.needsUpdate = true;
      renderer.render(scene, camera);
      if (!host.hasAttribute("data-rendered"))
        host.setAttribute("data-rendered", "");
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    const particleColors = palette.map((c) => new T.Color(c));
    draw();
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
