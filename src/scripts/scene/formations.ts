/**
 * Shared by every arrangement of the same 960 blocks. Each formation writes one block's
 * state for a moment in time, so it can stay alive while it is held on screen.
 */
export const COUNT = 960;

export interface Block {
  x: number; y: number; z: number;
  sx: number; sy: number; sz: number;
  rx: number; ry: number; rz: number;
  /** 0 graphite, 1 bone */
  shade: number;
  /** 0 none, 1 full orange signal */
  glow: number;
}

export interface Formation {
  /** Space the subject needs at z = 0, used to frame the camera. */
  width: number;
  height: number;
  /** Resting orientation of the whole group. */
  tilt: [number, number, number];
  /** 1 = make room for the text column, 0 = fill the screen. */
  aside: number;
  /** With aside 0: false fits the whole shape inside the canvas instead of bleeding off it. */
  fill?: boolean;
  /** Same blocks in the same places: change without leaving the ground. */
  gentle?: boolean;
  write(i: number, t: number, out: Block): void;
}

export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const inside = (c: number, r: number, c0: number, r0: number, c1: number, r1: number) =>
  c >= c0 && c <= c1 && r >= r0 && r <= r1;

export const flat = (o: Block, x: number, y: number, z: number, s: number, shade: number, depth = s) => {
  o.x = x; o.y = y; o.z = z;
  o.sx = s; o.sy = s; o.sz = depth;
  o.rx = 0; o.ry = 0; o.rz = 0;
  o.shade = shade; o.glow = 0;
};

/* ---------- Calm: everything lies down, one slow wave passes ---------- */
const calm: Formation = {
  width: 13, height: 9, tilt: [0.24, 0, 0], aside: 0,
  write(i, t, o) {
    const c = i % 48, r = Math.floor(i / 48);
    const x = (c - 23.5) * 0.56, z = (r - 13) * 0.62;
    const w = Math.sin(x * 0.42 - t * 0.55 + z * 0.35) * 0.5 + Math.sin(z * 0.7 + t * 0.3 + x * 0.15) * 0.22;
    o.x = x; o.y = -3.2 + w * 0.62; o.z = z;
    o.sx = 0.4; o.sy = 0.16; o.sz = 0.4;
    o.rx = Math.cos(z * 0.7 + t * 0.3) * 0.12; o.ry = 0; o.rz = Math.cos(x * 0.42 - t * 0.55 + z * 0.35) * -0.16;
    o.shade = (0.14 + smooth(-0.2, 0.7, w) * 0.42) * (1 - smooth(-1, 5, z) * 0.6);
    // The crest of the wave catches the brand colour
    o.glow = smooth(0.34, 0.66, w);
  },
};

export const HOME = { calm };
