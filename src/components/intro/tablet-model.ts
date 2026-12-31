import {
  AmbientLight,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export type Acting = {
  eyes: number;
  reach: number;
  tuck: number;
  glance: number;
  breath: number;
};

/** A bevelled pressed tablet, with the score, facial features, mittens and
 * booties attached to the same rig. Render only when the story clock asks. */
export function tabletRenderer(canvas: HTMLCanvasElement, portrait = false) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: portrait,
  });
  renderer.setClearColor(0, 0);
  const size = portrait
    ? 384
    : Math.min(
        348,
        Math.ceil(
          (canvas.parentElement?.clientWidth || 160) *
            Math.min(devicePixelRatio, 1.7),
        ),
      );
  renderer.setSize(size, size, false);
  const scene = new Scene(),
    rig = new Group(),
    body = new Group();
  scene.add(rig);
  rig.add(body);
  const camera = new OrthographicCamera(-1.48, 1.48, 1.48, -1.48, 0.1, 15);
  camera.position.z = 5;
  const clay = (color: string, roughness = 0.76) =>
    new MeshStandardMaterial({ color, roughness });
  const shell = clay("#e3d8f6"),
    mitt = clay("#eee5fd"),
    shoe = clay("#aca2df"),
    ink = clay("#33263f", 0.33),
    blush = clay("#e6a8bb");
  const crease = clay("#b9aaca"),
    glint = clay("#ffffff");
  const pea = new SphereGeometry(1, 24, 16);
  function oval(
    parent: Group,
    material: MeshStandardMaterial,
    pos: number[],
    scale: number[],
  ) {
    const mesh = new Mesh(pea, material);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    parent.add(mesh);
    return mesh;
  }
  function stroke(
    parent: Group,
    mat: MeshStandardMaterial,
    points: number[][],
    radius: number,
  ) {
    const curve = new CatmullRomCurve3(
      points.map(([x, y, z]) => new Vector3(x, y, z)),
    );
    const mesh = new Mesh(new TubeGeometry(curve, 12, radius, 7, false), mat);
    parent.add(mesh);
    return mesh;
  }
  const edge = [
    [0.001, -0.237],
    [0.68, -0.236],
    [0.77, -0.21],
    [0.84, -0.13],
    [0.868, -0.02],
    [0.866, 0.07],
    [0.83, 0.16],
    [0.75, 0.222],
    [0.56, 0.252],
    [0.3, 0.27],
    [0.001, 0.277],
  ];
  const tablet = new Mesh(
    new LatheGeometry(
      edge.map(([r, d]) => new Vector2(r, d)),
      72,
    ),
    shell,
  );
  tablet.rotation.x = Math.PI / 2;
  tablet.scale.z = 1.025;
  body.add(tablet);
  stroke(
    body,
    crease,
    [
      [-0.39, 0.6, 0.222],
      [-0.27, 0.53, 0.244],
      [-0.12, 0.445, 0.257],
    ],
    0.018,
  );
  stroke(
    body,
    mitt,
    [
      [-0.39, 0.58, 0.227],
      [-0.27, 0.507, 0.249],
      [-0.12, 0.425, 0.26],
    ],
    0.011,
  );
  const eyes = [-1, 1].map((side) => {
    const group = new Group();
    group.position.set(side * 0.28, 0.075, 0.268);
    body.add(group);
    oval(group, ink, [0, 0, 0], [0.076, 0.103, 0.045]);
    oval(group, glint, [-0.018, 0.034, 0.039], [0.021, 0.021, 0.009]);
    const lid = stroke(
      body,
      ink,
      [
        [side * 0.28 - 0.085, 0.056, 0.269],
        [side * 0.28, 0.031, 0.278],
        [side * 0.28 + 0.085, 0.06, 0.268],
      ],
      0.018,
    );
    oval(body, blush, [side * 0.47, -0.078, 0.236], [0.105, 0.05, 0.025]);
    return { group, lid };
  });
  stroke(
    body,
    ink,
    [
      [-0.085, -0.102, 0.281],
      [0, -0.153, 0.29],
      [0.085, -0.102, 0.281],
    ],
    0.019,
  );
  const limbs = [-1, 1].map((side) => {
    const arm = new Group();
    body.add(arm);
    arm.position.set(0.785 * side, -0.16, -0.02);
    const sleeve = oval(
      arm,
      shell,
      [side * 0.056, -0.092, 0],
      [0.066, 0.13, 0.073],
    );
    sleeve.rotation.z = side * 0.45;
    const hand = oval(
      arm,
      mitt,
      [side * 0.112, -0.225, 0.042],
      [0.097, 0.138, 0.104],
    );
    hand.rotation.z = side * 0.49;
    const foot = new Group();
    body.add(foot);
    foot.position.set(0.39 * side, -0.72, 0.005);
    oval(foot, shoe, [side * 0.017, -0.12, 0.068], [0.148, 0.151, 0.158]);
    oval(foot, mitt, [side * 0.05, -0.183, 0.145], [0.158, 0.085, 0.148]);
    return { arm, foot, side };
  });
  scene.add(
    new AmbientLight(0xffeff8, 0.57),
    new HemisphereLight(0xfaf1ff, 0xa198de, 1.15),
  );
  const key = new DirectionalLight(0xffefdf, 2.1);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rim = new DirectionalLight(new Color("#b5d5ff"), 2.4);
  rim.position.set(3, 2, -1);
  scene.add(rim);
  function paint({ eyes: opening, reach, tuck, glance, breath }: Acting) {
    rig.rotation.set(
      -0.07 + reach * 0.12,
      -0.2 + glance * 0.34,
      -0.065 + glance * 0.035,
    );
    body.position.y = 0.045 + breath * 0.017;
    for (const eye of eyes) {
      eye.group.visible = opening > 0.1;
      eye.lid.visible = opening < 0.34;
      eye.group.scale.y = Math.max(0.04, opening);
    }
    for (const { arm, foot, side } of limbs) {
      arm.position.set(
        side * (0.785 - 0.09 * reach),
        -0.16 + 0.68 * reach,
        -0.02 + 0.17 * reach,
      );
      arm.scale.set(1, 1 + 0.63 * reach, 1);
      arm.rotation.z = side * (0.04 + reach * 2.45 + tuck * 0.06);
      arm.rotation.x = -reach * 0.37;
      foot.rotation.x = tuck * 0.63 - reach * 0.45;
      foot.rotation.z = side * (0.05 + tuck * 0.38);
    }
    renderer.render(scene, camera);
  }
  return {
    paint,
    dispose() {
      const shapes = new Set<import("three").BufferGeometry>([pea]);
      scene.traverse((obj) => {
        if (obj instanceof Mesh) shapes.add(obj.geometry);
      });
      shapes.forEach((shape) => shape.dispose());
      [shell, mitt, shoe, ink, blush, crease, glint].forEach((m) =>
        m.dispose(),
      );
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
