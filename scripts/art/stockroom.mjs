/** Offline artwork master. Bundle this module for a browser and call renderStockroom
 * with a WebGL2 canvas, then export its pixels. The PWA ships the baked WebPs:
 * every crate shares the same meshes and lighting without a live GPU context. */
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const geometry = new Map(),
  materials = new Map();
function paint(color, metal = false) {
  const key = color + metal;
  if (materials.has(key)) return materials.get(key);
  const m = new T.MeshStandardMaterial({
    color,
    roughness: metal ? 0.48 : 0.76,
    metalness: metal ? 0.35 : 0.03,
  });
  // Fine, stationary mould grain and scuffed paint without texture downloads.
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 vPaint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvPaint = position;",
      );
    shader.fragmentShader =
      "varying vec3 vPaint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec3 cell = floor(vPaint * 49.0); float grain = fract(sin(dot(cell, vec3(12.1, 37.7, 17.3))) * 13897.1);
      diffuseColor.rgb *= 0.94 + 0.10 * grain;`,
      );
  };
  materials.set(key, m);
  return m;
}
function block(parent, x, y, z, w, h, d, color, r = 0, metal = false) {
  const key = [w, h, d, r].join("/");
  if (!geometry.has(key))
    geometry.set(
      key,
      r
        ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w / 2, h / 2, d / 2, r))
        : new T.BoxGeometry(w, h, d),
    );
  const mesh = new T.Mesh(geometry.get(key), paint(color, metal));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const blue = "#537881",
  lip = "#73969b",
  inset = "#273f49",
  black = "#253641";
function carton(group, x, y, z, index) {
  const band = ["#d39153", "#699e96", "#beaa88", "#9a8dba"][index % 4];
  block(group, x, y, z, 0.49, 0.79, 0.43, "#e1d7bc", 0.023);
  block(group, x, y - 0.12, z, 0.496, 0.13, 0.435, band, 0.006);
  block(group, x + 0.12, y + 0.215, z + 0.218, 0.104, 0.047, 0.009, band);
  for (let i = 0; i < 3; i++)
    block(
      group,
      x - 0.047,
      y + 0.12 - i * 0.066,
      z + 0.218,
      0.27 - (i === 2 ? 0.1 : 0),
      0.017,
      0.009,
      "#626565",
    );
  block(group, x, y + 0.398, z, 0.012, 0.007, 0.395, "#b3a68e");
}
function crate(fill) {
  const c = new T.Group();
  block(c, 0, 0.12, 0, 2.12, 0.22, 1.52, inset, 0.09);
  block(c, 0, 0.54, -0.74, 2.18, 1, 0.11, blue, 0.055);
  for (const sign of [-1, 1]) {
    block(c, sign * 1.03, 0.54, 0, 0.15, 1, 1.52, blue, 0.06);
    block(c, sign * 1.03, 1.02, 0, 0.2, 0.11, 1.64, lip, 0.035);
    for (let i = 0; i < 3; i++)
      block(
        c,
        sign * 1.113,
        0.49,
        -0.5 + i * 0.47,
        0.055,
        0.73,
        0.082,
        lip,
        0.016,
      );
  }
  block(c, 0, 1.025, -0.75, 2.22, 0.11, 0.15, lip, 0.04);
  // Lowered front, high ears and two moulded lifting channels are readable at 72px.
  block(c, 0, 0.38, 0.745, 2.13, 0.63, 0.115, blue, 0.057);
  block(c, 0, 0.687, 0.75, 2.16, 0.11, 0.14, lip, 0.043);
  for (const sign of [-1, 1]) {
    block(c, sign * 0.91, 0.815, 0.745, 0.35, 0.36, 0.13, blue, 0.045);
    block(c, sign * 0.91, 0.984, 0.75, 0.39, 0.082, 0.15, lip, 0.03);
    block(c, sign * 0.88, 0.37, 0.817, 0.083, 0.46, 0.057, lip, 0.017);
    block(c, sign * 0.86, 0.115, 0.8, 0.25, 0.13, 0.12, inset, 0.026);
  }
  block(c, 0, 0.45, 0.816, 0.93, 0.28, 0.036, black, 0.03);
  block(c, 0, 0.454, 0.84, 0.8, 0.181, 0.019, "#dad0b6", 0.018);
  for (let i = 0; i < 14; i++)
    block(
      c,
      -0.29 + i * 0.034,
      0.45,
      0.854,
      i % 3 === 0 ? 0.025 : 0.011,
      0.096,
      0.008,
      "#343c3d",
    );
  block(c, 0.25, 0.45, 0.855, 0.105, 0.07, 0.009, "#ab7948");
  const slots = [
    [-0.62, -0.43],
    [0, -0.43],
    [0.62, -0.43],
    [-0.62, 0.12],
    [0, 0.12],
    [0.62, 0.12],
  ];
  for (let i = 0; i < fill; i++) {
    const [x, z] = slots[i];
    carton(c, x, 0.825 + (i % 3) * 0.035, z, i);
  }
  return c;
}
function rack(scene, x, z, levels) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  for (const end of [-1, 1])
    for (const side of [-0.9, 0.9]) {
      block(g, end * 3.65, 2.4, side, 0.135, 4.9, 0.12, "#586875", 0.014, true);
      for (let i = 0; i < 13; i++)
        block(
          g,
          end * 3.65,
          0.23 + i * 0.355,
          side + 0.066,
          0.045,
          0.095,
          0.008,
          black,
        );
    }
  for (let lev = 0; lev < levels; lev++) {
    const y = 0.3 + lev * 1.55;
    block(g, 0, y, 0, 7.48, 0.13, 2.11, "#67797e", 0.035, true);
    block(g, 0, y - 0.09, 1.02, 7.5, 0.2, 0.1, "#b17f4b", 0.018, true);
    for (let i = 0; i < 3; i++) {
      const c = crate(((lev * 2 + i) % 6) + 1);
      c.position.set((i - 1) * 2.34, y + 0.09, 0);
      g.add(c);
    }
  }
}
export function renderStockroom(canvas, hero = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const w = hero ? 1240 : 226,
    h = hero ? 520 : 176;
  renderer.setSize(w, h, false);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight("#fff1db", "#788899", 2));
  const key = new T.DirectionalLight("#ffdfaa", 3.3);
  key.position.set(-3, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  key.shadow.camera.left = -9;
  key.shadow.camera.right = 9;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  scene.add(key);
  const rim = new T.DirectionalLight("#aedafe", 2.1);
  rim.position.set(6, 4, -3);
  scene.add(rim);
  const size = hero ? 6.2 : 1.99,
    ratio = w / h;
  const camera = new T.OrthographicCamera(
    (-size * ratio) / 2,
    (size * ratio) / 2,
    size / 2,
    -size / 2,
    0.01,
    100,
  );
  const model = new T.Group();
  scene.add(model);
  if (hero) {
    scene.background = new T.Color("#29363f");
    scene.fog = new T.FogExp2("#283440", 0.047);
    block(scene, 0, -0.13, 0, 38, 0.22, 28, "#4e585c", 0, true);
    block(scene, 0, 4, -5.7, 32, 8, 0.35, "#535d65", 0, true);
    for (let i = -16; i < 17; i++)
      block(scene, i * 0.95, 4, -5.47, 0.1, 8, 0.12, "#59646b", 0.02, true);
    rack(scene, 0.4, 0, 3);
    rack(scene, -7.2, -2.4, 3);
    rack(scene, 8, -2, 3);
    camera.position.set(7.7, 5.6, 13);
    camera.lookAt(-0.55, 2.65, 0);
  } else {
    camera.position.set(2.85, 2.36, 5.5);
    camera.lookAt(0, 0.64, 0);
  }
  return {
    draw(fill = 0, angle = 0) {
      if (!hero) {
        if (model.userData.fill !== fill) {
          model.clear();
          model.add(crate(fill));
          model.userData.fill = fill;
        }
        model.rotation.y = angle;
      }
      renderer.render(scene, camera);
    },
    close() {
      renderer.dispose();
    },
  };
}
