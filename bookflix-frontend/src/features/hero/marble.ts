// Marbled endpaper: domain-warped fractal noise drawn into combed bands, in ink, plum, oxblood and gilt.
export const marbleVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`

export const marbleFragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 rotate = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = rotate * p * 2.02;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0) * 2.0;
  float t = uTime * 0.03;
  p += uPointer * 0.12;

  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 3.2 * q + vec2(1.7, 9.2) + t * 0.6),
                fbm(p + 3.2 * q + vec2(8.3, 2.8) - t * 0.4));
  float f = fbm(p + 3.6 * r);
  float comb = sin((f + r.x * 0.55) * 22.0);

  vec3 ink = vec3(0.102, 0.082, 0.098);
  vec3 plum = vec3(0.20, 0.10, 0.17);
  vec3 oxblood = vec3(0.40, 0.09, 0.15);
  vec3 gilt = vec3(0.84, 0.70, 0.44);

  vec3 colour = mix(ink, plum, smoothstep(0.25, 0.85, f));
  colour = mix(colour, oxblood, smoothstep(0.5, 0.95, r.y) * 0.75);
  float vein = smoothstep(0.94, 1.0, comb) * smoothstep(0.35, 0.75, q.x);
  colour = mix(colour, gilt, vein * 0.5);
  colour *= 1.0 - 0.5 * length(vUv - vec2(0.62, 0.5));

  gl_FragColor = vec4(colour, 1.0);
}
`
