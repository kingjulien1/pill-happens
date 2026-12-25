import * as T from "three";
import { foilCanvas } from "./foil-canvas";
import { INTRO_DURATION_MS } from "./refresh-intro-boot";

import { capsuleFrame, COMPANIONS, FOILS, poseFoil } from "./capsule-motion";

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
    56,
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
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(29, 1, 0.1, 60);
  const foils = new T.InstancedMesh(cutFoil(), enamel(), FOILS + COMPANIONS);
  let gpu: T.WebGLRenderer | undefined;
  try {
    gpu = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    gpu.setClearColor(0, 0);
  } catch {
    // The projected version uses the same choreography and clock.
  }
  let renderer = gpu ?? foilCanvas(foils);
  foils.frustumCulled = false;
  foils.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(foils);
  const pose = new T.Object3D();
  const color = new T.Color();
  // Allocate the color attribute for the full cast before hiding the outer rings.
  foils.setColorAt(0, color);
  foils.instanceColor!.setUsage(T.DynamicDrawUsage);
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

  function switchToCanvas() {
    renderer.domElement.removeEventListener("webglcontextlost", switchToCanvas);
    renderer.domElement.remove();
    gpu?.dispose();
    gpu = undefined;
    try {
      renderer = foilCanvas(foils);
      resize();
      host.append(renderer.domElement);
    } catch {
      dispose();
    }
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", switchToCanvas);
    renderer.domElement.remove();
    host.removeAttribute("data-rendered");
    foils.dispose();
    foils.geometry.dispose();
    foils.material.dispose();
    gpu?.dispose();
    gpu?.forceContextLoss();
  }

  function draw() {
    if (stopped) return;
    const t = Math.min(1, (performance.now() - start) / INTRO_DURATION_MS);
    const motion = capsuleFrame(t);
    const phase = 2 * Math.PI * t;
    foils.rotation.set(
      0.19 + 0.48 * Math.sin(phase),
      -0.34 + 0.68 * t + 0.37 * Math.sin(2 * phase),
      0.57 - 1.14 * t + 0.11 * Math.sin(phase),
      "ZXY",
    );
    foils.count = FOILS + (motion.companions > 0.001 ? COMPANIONS : 0);
    for (let i = 0; i < foils.count; i++) {
      poseFoil(motion, i, pose, color);
      pose.updateMatrix();
      foils.setMatrixAt(i, pose.matrix);
      foils.setColorAt(i, color);
    }
    foils.instanceMatrix.needsUpdate = true;
    foils.instanceColor!.needsUpdate = true;
    renderer.render(scene, camera);
    host.setAttribute("data-rendered", "");
    if (t < 1) frame = requestAnimationFrame(draw);
  }

  try {
    resize();
    observer.observe(host);
    renderer.domElement.addEventListener("webglcontextlost", switchToCanvas);
    host.append(renderer.domElement);
    draw();
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
