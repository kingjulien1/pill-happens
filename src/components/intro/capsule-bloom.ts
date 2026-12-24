import * as T from "three";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

const count = 72;
const turn = Math.PI * 2;
const ease = T.MathUtils.smootherstep;

/** Cross section of a single enamel lamella. Revolving this profile gives the
 * foil a rolled outer edge, a shallow dish and a polished eye through its center. */
function cutFoil() {
  const section = [
    [0.2, -0.78],
    [0.21, -1],
    [0.82, -0.98],
    [0.96, -0.78],
    [0.995, -0.4],
    [1, 0.3],
    [0.984, 0.68],
    [0.94, 0.94],
    [0.83, 1],
    [0.24, 0.68],
    [0.2, 0.44],
    [0.2, -0.78],
  ];
  return new T.LatheGeometry(
    section.map(([x, y]) => new T.Vector2(x, y)),
    80,
  );
}

// A small procedural studio reflected in the enamel. Long softboxes produce
// continuous highlights as the sculpture turns, without downloading an HDR map.
function enamel() {
  return new T.ShaderMaterial({
    vertexShader: `
      varying vec3 normalView, eye, pigment;
      varying float radius;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        mat3 basis = mat3(instanceMatrix);
        vec3 scaleSquared = vec3(dot(basis[0],basis[0]), dot(basis[1],basis[1]), dot(basis[2],basis[2]));
        normalView = normalMatrix * basis * (normal / scaleSquared);
        eye = -mv.xyz;
        pigment = instanceColor;
        radius = length(position.xz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 normalView, eye, pigment;
      varying float radius;
      void main() {
        vec3 n = normalize(normalView), v = normalize(eye);
        vec3 r = reflect(-v, n);
        float key = max(0., dot(n, normalize(vec3(-.6,.8,.9))));
        float rim = pow(1. - max(0.,dot(n,v)), 2.4);
        float softbox = exp(-10.*pow(r.x + .46 + .24*r.y, 2.)) * smoothstep(-.8,.85,r.y);
        float strip = exp(-110.*pow(r.x - .66 + .13*r.y, 2.)) * (.4 + .6*max(r.z,0.));
        vec3 metal = mix(pigment, vec3(.96,.61,.29), 1.-smoothstep(.20,.25,radius));
        vec3 light = metal*(.24 + .74*key + .34*softbox)
          + (.08+metal*.55)*rim + vec3(.76,.83,1.)*softbox*.83
          + vec3(1.,.88,.75)*strip*.87;
        gl_FragColor = vec4(light,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function playCapsuleBloom(host: HTMLElement, start: number) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(29, 1, 0.1, 60);
  const foils = new T.InstancedMesh(cutFoil(), enamel(), count);
  foils.frustumCulled = false;
  foils.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(foils);
  const pose = new T.Object3D();
  const lavender = new T.Color("#a999ff"),
    violet = new T.Color("#705bd2");
  const pool = new T.Color("#85eadc"),
    ocean = new T.Color("#397dba");
  const warm = new T.Color("#ffd9a6");
  const slices = Array.from({ length: count }, (_, i) => {
    const u = (i + 0.5) / count;
    const y = (u - 0.5) * 3.65;
    const cap = Math.max(0, Math.abs(y) - 0.99) / 0.835;
    const width = 0.835 * Math.sqrt(Math.max(0, 1 - cap * cap));
    const a = u * turn;
    const colour =
      u < 0.5
        ? ocean.clone().lerp(pool, 2 * u)
        : violet.clone().lerp(lavender, 2 * u - 1);
    if (Math.abs(u - 0.5) < 0.022) colour.copy(warm);
    foils.setColorAt(i, colour);
    return { u, y, width, a };
  });
  let frame = 0;
  let stopped = false;
  const observer = new ResizeObserver(resize);

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(1700000 / (width * height)),
      ),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = 10.4 * Math.max(1.15, 1 / camera.aspect);
    camera.updateProjectionMatrix();
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", dispose);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    foils.dispose();
    foils.geometry.dispose();
    foils.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  function draw() {
    if (stopped) return;
    const t = Math.min(1, (performance.now() - start) / INTRO_DURATION_MS);
    const open = ease(t, 0.09, 0.48);
    const close = ease(t, 0.6, 0.91);
    const bloom = open - close;
    foils.rotation.set(
      0.19 + 0.3 * Math.sin(t * turn) + 0.12 * bloom,
      -0.34 + 0.68 * ease(t, 0, 0.93),
      -0.57 + 0.94 * open - 0.88 * close,
      "ZXY",
    );
    for (let i = 0; i < count; i++) {
      const { u, y, width, a } = slices[i];
      // The seam unfurls first. Each foil banks into the next lobe, then the
      // reverse wave brings both rounded ends back onto the capsule's axis.
      const delay = 0.085 * Math.abs(2 * u - 1);
      const bend =
        ease(t, 0.08 + delay, 0.42 + delay) -
        ease(t, 0.58 + delay, 0.86 + delay);
      const angle = a + 0.32 * bloom;
      const r = 1.52 + 0.43 * Math.cos(4 * a);
      pose.position.set(
        r * Math.sin(angle) * bend,
        T.MathUtils.lerp(y, -r * Math.cos(angle), bend),
        bend * (0.5 * Math.sin(2 * a) + 0.18 * Math.sin(4 * a)),
      );
      pose.rotation.set(
        bend * (0.44 + 0.53 * Math.cos(2 * a)),
        0,
        bend * (angle - Math.PI / 2 + 0.72 * Math.sin(4 * a)),
        "ZXY",
      );
      const breadth = T.MathUtils.lerp(
        width,
        0.42 + 0.12 * Math.cos(4 * a),
        bend,
      );
      pose.scale.set(
        breadth,
        0.024 + 0.012 * bend,
        breadth * (1 - 0.17 * bend),
      );
      pose.updateMatrix();
      foils.setMatrixAt(i, pose.matrix);
    }
    foils.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    host.setAttribute("data-rendered", "");
    if (t < 1) frame = requestAnimationFrame(draw);
  }

  try {
    resize();
    observer.observe(host);
    renderer.domElement.addEventListener("webglcontextlost", dispose);
    host.append(renderer.domElement);
    draw();
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
