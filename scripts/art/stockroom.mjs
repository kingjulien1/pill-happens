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
const blue = "#537d88",
  lip = "#73a3ac",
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
// Keep the rectangular tag socket and its projection in model-space units.
// This lets real, selectable interface text follow the orthographic render.
const tag = { width: 2.88, height: 1.18, top: 1.43, z: 0.89 };
function crate(fill) {
  const c = new T.Group();
  block(c, 0, 0.13, 0, 3.54, 0.21, 1.66, inset, 0.08);
  block(c, 0, 0.24, 0, 3.4, 0.15, 1.55, black, 0.03);
  for (const end of [-1, 1]) {
    block(c, end * 1.72, 0.87, 0, 0.16, 1.45, 1.67, blue, 0.055);
    block(c, end * 1.73, 1.6, 0, 0.21, 0.11, 1.8, lip, 0.03);
    for (let i = 0; i < 4; i++)
      block(
        c,
        end * 1.81,
        0.68,
        -0.65 + i * 0.42,
        0.068,
        0.88,
        0.065,
        lip,
        0.014,
      );
    block(c, end * 1.805, 1.34, 0, 0.03, 0.19, 0.61, inset, 0.03);
    block(c, 0, 0.83, end * 0.79, 3.54, 1.42, 0.15, blue, 0.07);
    block(c, 0, 1.54, end * 0.8, 3.6, 0.105, 0.17, lip, 0.035);
    for (const x of [-1.57, 1.57]) {
      block(c, x, 0.85, end * 0.875, 0.075, 1.26, 0.06, lip, 0.012);
      block(c, x, 0.15, end * 0.84, 0.23, 0.17, 0.16, black, 0.022);
    }
    if (end === 1) {
      block(
        c,
        0,
        tag.top - tag.height / 2,
        0.871,
        tag.width + 0.09,
        tag.height + 0.07,
        0.04,
        inset,
        0.033,
      );
    } else {
      // The reverse is a moulded casting. Only the raised central rail carries ink.
      for (const x of [-1.33, -1.08, 1.08, 1.33]) {
        block(c, x, 0.86, -0.887, 0.078, 1.19, 0.095, lip, 0.025);
      }
      block(c, 0, 0.94, -0.891, 1.96, 0.55, 0.053, blue, 0.055);
      block(c, 0, 1.38, -0.879, 1.04, 0.1, 0.035, inset, 0.034);
      for (let i = 0; i < 6; i++)
        block(
          c,
          -0.55 + i * 0.22,
          0.43,
          -0.876,
          0.11,
          0.15,
          0.034,
          inset,
          0.025,
        );
    }
  }
  // An unestimated crate has a closed lid; it must not look out of stock.
  if (fill < 0) {
    block(c, 0, 1.65, 0, 3.56, 0.12, 1.79, blue, 0.055);
    for (const x of [-1.25, -0.65, 0, 0.65, 1.25])
      block(c, x, 1.73, 0, 0.055, 0.045, 1.51, lip, 0.015);
  }
  // Fill one lane at a time so the last front carton never hides five full slots behind it.
  const slots = [-1.28, -0.64, 0, 0.64, 1.28].flatMap((x) => [
    [x, -0.38],
    [x, 0.19],
  ]);
  for (let i = 0; i < Math.round((fill / 6) * slots.length); i++) {
    const [x, z] = slots[i];
    carton(c, x, 1.51 + (i % 3) * 0.035, z, i);
  }
  return c;
}
export function renderStockroom(canvas, hero = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const w = hero ? 1400 : 480,
    h = hero ? 510 : 292;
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
  const size = hero ? 1.86 : 2.42,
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
    scene.background = new T.Color("#24343b");
    const header = crate(6);
    // Two stamped handling arrows and a strip of ink on the header crate's face.
    for (const x of [0.78, 1.04]) {
      block(header, x, 0.94, 0.914, 0.06, 0.33, 0.014, "#a6b0a1");
      for (const sign of [-1, 1])
        block(
          header,
          x + sign * 0.044,
          1.06,
          0.916,
          0.048,
          0.155,
          0.014,
          "#a6b0a1",
        ).rotation.z = (sign * Math.PI) / 4;
    }
    for (let i = 0; i < 19; i++)
      block(
        header,
        0.62 + i * 0.036,
        0.56,
        0.915,
        i % 3 === 0 ? 0.025 : 0.012,
        0.14,
        0.012,
        "#9ba596",
      );
    header.scale.set(1.37, 1.05, 1);
    scene.add(header);
    for (const sign of [-1, 1]) {
      const next = crate(4);
      next.position.set(sign * 4.97, 0, -0.18);
      next.scale.set(1.32, 1, 1);
      scene.add(next);
    }
    camera.position.set(1.8, 3.2, 9);
    camera.lookAt(0.12, 0.99, 0);
  } else {
    camera.position.set(1.25, 3.0, 9);
    camera.lookAt(0, 0.98, 0);
  }
  camera.updateMatrixWorld();
  function projection(angle) {
    const dir = new T.Vector3(0, 0, 1).applyAxisAngle(
      new T.Vector3(0, 1, 0),
      angle,
    );
    const front = dir.dot(camera.getWorldDirection(new T.Vector3())) < 0;
    const sign = front ? 1 : -1;
    const point = (x, y) =>
      new T.Vector3(x * sign, y, tag.z * sign)
        .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
        .project(camera);
    const a = point(-tag.width / 2, tag.top),
      b = point(tag.width / 2, tag.top),
      d = point(-tag.width / 2, tag.top - tag.height);
    const width = tag.width / (size * ratio),
      height = tag.height / size;
    return {
      front,
      x: (a.x + 1) * 50,
      y: (1 - a.y) * 50,
      width: width * 100,
      height: height * 100,
      matrix: [
        (b.x - a.x) / (2 * width),
        (a.y - b.y) / (2 * width * ratio),
        ((d.x - a.x) * ratio) / (2 * height),
        (a.y - d.y) / (2 * height),
      ],
    };
  }
  return {
    projection,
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
