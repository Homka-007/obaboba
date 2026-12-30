export const TAU = Math.PI * 2;

export function clamp(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smooth(e0, e1, x) {
  const u = clamp((x - e0) / (e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
}

// Затухающие пружинные колебания (по мотивам sumytsuki/spider-lily)
export function spring(x) {
  if (x <= 0) return 0;
  const c = Math.exp(-4.2 * x);
  return 1 - c * (Math.cos(8.5 * x) + 0.49 * Math.sin(8.5 * x));
}

export function ramp(palette, t) {
  const maxIdx = palette.length - 1;
  const p = clamp(t, 0, 1) * maxIdx;
  const i = Math.min(Math.floor(p), maxIdx - 1);
  const f = p - i;
  const a = palette[i];
  const b = palette[i + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f
  ];
}

export function strokeChar(dx, dy) {
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  deg = ((deg % 180) + 180) % 180;
  if (deg < 22.5 || deg >= 157.5) return "-";
  if (deg < 67.5) return "\\";
  if (deg < 112.5) return "|";
  return "/";
}

export function bezier2(p0, p1, p2, t) {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
    mt * mt * p0[2] + 2 * mt * t * p1[2] + t * t * p2[2]
  ];
}

export function bezier3(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return [
    mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
    mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
    mt2 * mt * p0[2] + 3 * mt2 * t * p1[2] + 3 * mt * t2 * p2[2] + t2 * t * p3[2]
  ];
}

export function rotateY(p, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}

export function rotateX(p, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}

export function project3D(p, cx, horizonY, fov, camDist = 0, eyeY = 0) {
  const z = p[2] + camDist;
  if (z <= 0.15) return null;
  const scale = fov / z;
  return {
    x: cx + p[0] * scale,
    y: horizonY - (p[1] - eyeY) * scale,
    z,
    scale
  };
}

// Детерминированный генератор случайных чисел (Mulberry32)
export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}