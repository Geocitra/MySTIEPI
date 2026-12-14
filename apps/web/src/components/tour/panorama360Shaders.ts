export const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAG_SRC = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec3 uForward;
uniform vec3 uRight;
uniform vec3 uUp;
uniform float uTanHalfFov;
uniform float uAspect;

void main() {
  vec3 dir = normalize(
    uForward +
    vUv.x * uAspect * uTanHalfFov * uRight +
    vUv.y * uTanHalfFov * uUp
  );
  float lon = atan(dir.x, dir.z);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  float u = fract(lon / 6.28318530718 + 0.5);
  float v = clamp(0.5 - lat / 3.14159265359, 0.001, 0.999);
  gl_FragColor = texture2D(uTex, vec2(u, v));
}
`;

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeBasis(yaw: number, pitch: number) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);

  const forward: [number, number, number] = [cp * sy, sp, cp * cy];
  const right: [number, number, number] = [cy, 0, -sy];
  const up: [number, number, number] = [
    forward[1] * right[2] - forward[2] * right[1],
    forward[2] * right[0] - forward[0] * right[2],
    forward[0] * right[1] - forward[1] * right[0],
  ];
  return { forward, right, up };
}
