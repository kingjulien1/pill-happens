/** A shoal lives in its crescent's orbital plane. Static seeds and one clock drive
 * recruitment, trailing motion, escape and the two sparks left by a departing star. */
import * as T from "three";

const vertexShader = `
attribute vec4 seed;
attribute float fragmentIndex;
uniform float time, radius, pixels, reveal;
varying float energy;
varying float tilt;
varying float accent;
void main() {
  accent = seed.w;
  float cycle = time * (.46 + seed.y * .32) + seed.x;
  float life = fract(cycle);
  float heading = 6.283185 * fract(seed.z + floor(cycle) * .38197);
  float tail = pow(seed.x, .78);
  float angle = .20 - 1.86 * tail + .38 * life + .09 * sin(time * 2.6 + tail * 7.);
  float spread = .047 + .18 * tail;
  float r = radius + spread * sin(heading + time * 1.5) + .048 * sin(5. * angle);
  vec3 p = vec3(r * cos(angle), r * sin(angle), spread * cos(heading) + .14 * sin(2. * angle));
  // New members sweep in from behind. Old members peel away on a tangent.
  p.y -= .47 * (1. - smoothstep(0., .3, life));
  float escape = smoothstep(.57, 1., life);
  vec3 outward = vec3(cos(heading), sin(heading), sin(heading * 2.));
  p += escape * (outward * (.28 + seed.z * .54) + vec3(-.14,.28,.08));
  float burst = smoothstep(.79,.91,life) * (1. - smoothstep(.92,1.,life));
  float light = smoothstep(0.,.16,life) * (1. - smoothstep(.9,1.,life));
  float twinkle = .65 + .35 * sin(time * (3.4 + seed.z * 1.8) + heading);
  energy = reveal * light * (twinkle + 1.2 * burst);
  float size = (3.8 + 14. * pow(seed.w, 4.)) * (1. + 1.3 * burst);
  if(fragmentIndex > 0.) {
    float a = heading + fragmentIndex * 3.14159;
    p += vec3(cos(a),sin(a),.3) * .22 * smoothstep(.80,1.,life);
    energy *= burst;
    size *= .44;
  }
  vec4 mv = modelViewMatrix * vec4(p,1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(size * pixels / max(1., -mv.z), 1., 90.);
  tilt = .25 * sin(heading + time * .75);
}`;

const fragmentShader = `
uniform vec3 tint;
varying float energy;
varying float tilt;
varying float accent;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  p = mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt)) * p;
  float d = dot(p,p);
  float halo = .22 * exp(-4.8*d);
  float rays = exp(-24.*min(abs(p.x),abs(p.y))) * exp(-2.2*max(abs(p.x),abs(p.y)));
  float core = exp(-36.*d);
  float light = halo + rays * .92 + core;
  float alpha = min(1., light * energy) * (1. - smoothstep(.74,1.,d));
  if(alpha < .008) discard;
  vec3 hue = mix(tint,vec3(.99,.48,.71),step(.966,accent));
  hue = mix(hue,vec3(.40,1.,.85),1.-step(.023,accent));
  gl_FragColor = vec4(mix(hue,vec3(1.),min(1., core + rays * .58)),alpha);
  #include <colorspace_fragment>
}`;

export function createShoal(radius: number, tint: string, index: number) {
  const seeds: number[] = [],
    fragments: number[] = [];
  let state = 48271 * (index + 1);
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let i = 0; i < 148; i++) {
    const seed = [random(), random(), random(), random()];
    const count = i % 5 === 0 ? 3 : 1;
    for (let j = 0; j < count; j++) {
      seeds.push(...seed);
      fragments.push(j);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(new Float32Array(fragments.length * 3), 3),
  );
  geometry.setAttribute("seed", new T.Float32BufferAttribute(seeds, 4));
  geometry.setAttribute(
    "fragmentIndex",
    new T.Float32BufferAttribute(fragments, 1),
  );
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      radius: { value: radius },
      pixels: { value: 8 },
      reveal: { value: 0 },
      tint: { value: new T.Color(tint) },
    },
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
