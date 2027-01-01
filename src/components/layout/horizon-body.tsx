"use client";

import { Canvas, useThree } from "@react-three/fiber";
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { Mesh, ShaderMaterial } from "three";
import type { OrbitClock } from "./horizon-choreography";
import type { BodyKind } from "./horizon-motion";
import { globeVertex, moonFragment, sunFragment } from "./horizon-shaders";

type BodyProps = {
  kind: BodyKind;
  actor: RefObject<HTMLDivElement | null>;
  bindPaint: (draw: NonNullable<OrbitClock["paint"]>) => () => void;
};

function Globe({
  kind,
  actor,
  bindPaint,
  onLoss,
}: BodyProps & { onLoss: () => void }) {
  const mesh = useRef<Mesh>(null);
  const material = useRef<ShaderMaterial>(null);
  const { gl, invalidate } = useThree();
  const uniforms = useMemo(() => ({ flow: { value: 0 } }), []);
  const moon = kind === "moon";
  useLayoutEffect(() => {
    const object = mesh.current!,
      surface = material.current!,
      node = actor.current;
    const draw = (elapsed: number, turn: number) => {
      const spin = elapsed * (moon ? 0.055 : 0.04);
      const turnScale = moon ? 4 / 3 : 1;
      object.rotation.set(
        -0.12 + turnScale * (0.75 * spin + turn * 0.29),
        -0.1 + turnScale * (spin + turn * (moon ? 0.72 : 0.46)),
        moon ? -0.11 : 0.18,
      );
      surface.uniforms.flow.value = 1.75 + elapsed;
      invalidate();
    };
    const release = bindPaint(draw);
    // Keep the illustrated surface until the GPU has actually drawn the mesh.
    object.onAfterRender = () => {
      node?.setAttribute("data-rendered", "");
      object.onAfterRender = () => {};
    };
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onLoss);
    return () => {
      release();
      canvas.removeEventListener("webglcontextlost", onLoss);
      node?.removeAttribute("data-rendered");
    };
  }, [actor, bindPaint, gl, invalidate, moon, onLoss]);
  return (
    <mesh ref={mesh}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={material}
        vertexShader={globeVertex}
        fragmentShader={moon ? moonFragment : sunFragment}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export default function CelestialBody(props: BodyProps) {
  const [lost, setLost] = useState(false);
  const fallback = useCallback(() => setLost(true), []);
  if (lost) return null;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      resize={{ scroll: false, offsetSize: true }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        stencil: false,
      }}
      camera={{ position: [0, 0, 3.9], fov: 30.5, near: 0.1, far: 8 }}
      fallback={null}
    >
      <Globe {...props} onLoss={fallback} />
    </Canvas>
  );
}
