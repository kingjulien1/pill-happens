/** Object-space pigment travels with the globe; view-space light stays put.
 * Both materials are opaque, texture-free and shade just the projected disc. */
export const globeVertex = /* glsl */ `
varying vec3 surface;
varying vec3 facing;
void main() {
  surface = position;
  facing = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
`;

const shared = /* glsl */ `
varying vec3 surface;
varying vec3 facing;
float hash3(vec3 p) {
  p = fract(p * vec3(.1031,.1030,.0973));
  p += dot(p,p.yxz + 33.33);
  return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;

export const moonFragment =
  shared +
  /* glsl */ `
float basin(vec3 p, vec3 centre, float radius) {
  vec3 d = p-normalize(centre);
  float q = length(d)/radius;
  float floorMask = 1.-smoothstep(.72,1.,q);
  float rim = smoothstep(.72,.93,q)*(1.-smoothstep(.95,1.14,q));
  return -.115*floorMask + rim*(.17 + .24*dot(d,vec3(.6,-.7,.0))/radius);
}
void main() {
  vec3 p=normalize(surface), n=normalize(facing);
  float terrain=.63*noise3(3.3*p+5.)+.26*noise3(8.*p)+.11*noise3(24.*p);
  float maria=smoothstep(.42,.64,terrain);
  float relief=basin(p,vec3(-.38,.22,.91),.22)+basin(p,vec3(.27,.49,.82),.18)
    +basin(p,vec3(.57,-.31,.76),.13)+basin(p,vec3(-.28,-.48,.84),.14)
    +basin(p,vec3(-.64,.52,.57),.085)+basin(p,vec3(.24,-.62,.73),.068)
    +basin(p,vec3(-.14,.68,.72),.048)+basin(p,vec3(.41,.10,.9),.056)
    +basin(p,vec3(.02,-.26,.96),.043)+basin(p,vec3(-.52,-.22,.82),.074)
    +basin(p,vec3(.72,.20,-.63),.19)+basin(p,vec3(-.71,-.42,-.57),.23);
  vec2 ejecta=p.xy-vec2(-.28,-.48);
  float streak=pow(.5+.5*cos(17.*atan(ejecta.y,ejecta.x)+3.*terrain),12.)
    *exp(-7.*length(ejecta))*smoothstep(.25,.68,p.z);
  vec3 pigment=mix(vec3(.47,.57,.69),vec3(.91,.955,.99),maria)
    + relief + .19*streak + .057*(noise3(79.*p)-.5);
  float key=clamp(dot(n,normalize(vec3(-.43,.57,.83))),0.,1.);
  vec3 light=mix(vec3(.51,.61,.76),vec3(.97,1.,1.02),smoothstep(-.15,.88,key));
  vec3 rim=vec3(.13,.18,.24)*pow(1.-max(n.z,0.),3.);
  gl_FragColor=vec4(max(pigment*light+rim,vec3(.015)),1.);
  #include <colorspace_fragment>
}
`;

export const sunFragment =
  shared +
  /* glsl */ `
uniform float flow;
void main() {
  vec3 p=normalize(surface), n=normalize(facing);
  vec3 drift=vec3(flow*.032,-flow*.018,0.);
  float convection=noise3(p*3.8+drift);
  float grain=noise3(p*22.+convection*2.+drift);
  float filaments=sin(21.*p.y+10.*convection+3.*noise3(7.*p+drift));
  float heat=clamp(.24+.54*convection+.29*grain+.075*filaments,0.,1.);
  vec3 plasma=mix(vec3(.99,.225,.07),vec3(1.,.88,.43),heat);
  float spots=smoothstep(.71,.81,noise3(p*8.+convection))*smoothstep(.57,.7,convection);
  plasma*=1.-.39*spots;
  float limb=1.-pow(1.-max(n.z,0.),1.8);
  vec3 light=mix(vec3(.98,.29,.12),plasma,limb);
  light+=vec3(.10,.055,.012)*pow(max(dot(n,normalize(vec3(-.2,.35,1.))),0.),4.);
  gl_FragColor=vec4(light,1.);
  #include <colorspace_fragment>
}
`;
