import {
  Color,
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three";

/** Project the same animated instances when the browser cannot create a WebGL
 * context. The projected principal axes keep edge-on discs visibly thin. */
export function foilCanvas(foils: InstancedMesh) {
  const domElement = document.createElement("canvas");
  const ctx = domElement.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const matrix = new Matrix4();
  const view = new Matrix4();
  const center = new Vector3();
  const color = new Color();
  const ring = new Path2D();
  ring.arc(0, 0, 1, 0, 2 * Math.PI);
  ring.moveTo(0.2, 0);
  ring.arc(0, 0, 0.2, 0, 2 * Math.PI, true);
  const glaze = ctx.createLinearGradient(-1, -0.5, 1, 0.5);
  glaze.addColorStop(0, "#27245866");
  glaze.addColorStop(0.32, "#eaefff40");
  glaze.addColorStop(0.55, "#8092c900");
  glaze.addColorStop(1, "#22214c59");

  const discs = Array.from({ length: foils.instanceMatrix.count }, () => ({
    x: 0,
    y: 0,
    z: 0,
    major: 0,
    minor: 0,
    angle: 0,
    ink: "",
  }));
  const ordered = discs.slice();
  let pixelRatio = 1;
  return {
    domElement,
    setPixelRatio(ratio: number) {
      pixelRatio = ratio;
    },
    setSize(width: number, height: number) {
      domElement.width = Math.round(width * pixelRatio);
      domElement.height = Math.round(height * pixelRatio);
    },
    render(scene: Scene, camera: PerspectiveCamera) {
      const { width, height } = domElement;
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      view.multiplyMatrices(camera.matrixWorldInverse, foils.matrixWorld);
      const focal = (height * camera.projectionMatrix.elements[5]) / 2;
      ordered.length = foils.count;
      for (let i = 0; i < foils.count; i++) {
        foils.getMatrixAt(i, matrix);
        matrix.premultiply(view);
        center.setFromMatrixPosition(matrix);
        const scale = focal / -center.z;
        const m = matrix.elements;
        const xx = m[0] ** 2 + m[4] ** 2 + m[8] ** 2;
        const yy = m[1] ** 2 + m[5] ** 2 + m[9] ** 2;
        const xy = -(m[0] * m[1] + m[4] * m[5] + m[8] * m[9]);
        const spread = Math.hypot(xx - yy, 2 * xy);
        const disc = discs[i];
        disc.x = width / 2 + center.x * scale;
        disc.y = height / 2 - center.y * scale;
        disc.z = center.z;
        disc.major = scale * Math.sqrt((xx + yy + spread) / 2);
        disc.minor = scale * Math.sqrt(Math.max(0, (xx + yy - spread) / 2));
        disc.angle = 0.5 * Math.atan2(2 * xy, xx - yy);
        foils.getColorAt(i, color);
        disc.ink = color.getStyle();
        ordered[i] = disc;
      }
      ordered.sort((a, b) => a.z - b.z);
      ctx.clearRect(0, 0, width, height);
      for (const disc of ordered) {
        ctx.save();
        ctx.translate(disc.x, disc.y);
        ctx.rotate(disc.angle);
        ctx.scale(disc.major, disc.minor);
        ctx.fillStyle = disc.ink;
        ctx.fill(ring, "evenodd");
        ctx.fillStyle = glaze;
        ctx.fill(ring, "evenodd");
        ctx.restore();
      }
    },
  };
}
