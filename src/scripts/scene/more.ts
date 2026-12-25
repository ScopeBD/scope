/** Arrangements used on the inner pages. Same 960 blocks as the home page. */
import { BANGLADESH, DHAKA } from './bangladesh';
import { flat, hash, inside, smooth, type Block, type Formation } from './formations';

const hide = (o: Block, x: number, y: number, z = 0) => { flat(o, x, y, z, 0.0001, 0.2); };

/* ---------- Raw stock: a level field waiting to become something ---------- */
const stock: Formation = {
  width: 11, height: 6.4, tilt: [0.62, -0.5, 0.12], aside: 1,
  write(i, t, o) {
    const c = i % 40, r = Math.floor(i / 40);
    const x = (c - 19.5) * 0.25, z = (r - 11.5) * 0.25;
    const w = Math.sin(Math.hypot(x + 1.4, z - 0.6) * 1.7 - t * 1.1);
    o.x = x; o.y = w * 0.26; o.z = z;
    o.sx = o.sz = 0.2; o.sy = 0.2 + (w + 1) * 0.14;
    o.rx = o.ry = o.rz = 0;
    o.shade = 0.3 + (w + 1) * 0.3; o.glow = i === 497 ? 1 : 0;
  },
};

/* ---------- Websites: a shop page ---------- */
const store: Formation = {
  width: 8.4, height: 5.6, tilt: [-0.1, 0.4, -0.02], aside: 1,
  write(i, t, o) {
    const c = i % 40, r = Math.floor(i / 40), p = 0.2;
    let z = 0, shade = 0.92, glow = 0, sy = 1;
    if (r === 1) {
      if (c >= 2 && c <= 8) { z = 0.12; shade = 0.05; }
      if ((c >= 15 && c <= 17) || (c >= 20 && c <= 22) || (c >= 25 && c <= 27)) { z = 0.05; shade = 0.45; sy = 0.45; }
      if (c === 36 || c === 37) { z = 0.16; shade = 0.3; glow = 1; }
    }
    const col = Math.floor((c - 2) / 9), line = Math.floor((r - 4) / 10);
    const x = (c - 2) % 9, y = (r - 4) % 10;
    if (c >= 2 && c <= 37 && r >= 4 && r <= 22 && x <= 7 && y <= 8) {
      const n = col + line * 4;
      // One product after another steps forward
      const turn = (t * 0.45) % 8, near = Math.min(Math.abs(turn - n - 0.5), 8 - Math.abs(turn - n - 0.5));
      const lift = smooth(0.75, 0.2, near) * 0.42;
      if (y <= 5) {
        const back = [0.5, 0.3, 0.66, 0.42, 0.6, 0.46, 0.26, 0.54][n];
        z = 0.1 + lift; shade = back;
        const tall = n % 3 === 0 ? inside(x, y, 3, 1, 4, 5) : n % 3 === 1 ? inside(x, y, 2, 3, 5, 5) : inside(x, y, 3, 0, 4, 1) || inside(x, y, 2, 2, 5, 5);
        if (tall) { z = 0.3 + lift; shade = back > 0.45 ? 0.06 : 0.98; }
      } else if (y === 7) {
        if (x <= 4) { z = 0.08 + lift; shade = 0.08; sy = 0.55; }
        if (x === 7) { z = 0.1 + lift; shade = 0.55; glow = 1; }
      } else if (y === 8 && x <= 2) { z = 0.05 + lift; shade = 0.5; sy = 0.45; }
    }
    flat(o, (c - 19.5) * p, (11.5 - r) * p, z, p * 0.97, shade, 0.16);
    o.sy *= sy; o.glow = glow;
  },
};

/* ---------- Automation: a conversation that answers itself ---------- */
export const BUBBLES = [
  { c0: 1, r0: 1, c1: 18, r1: 6, at: 0.2, me: false },
  { c0: 12, r0: 9, c1: 28, r1: 13, at: 1.1, me: true },
  { c0: 1, r0: 16, c1: 19, r1: 22, at: 2.4, me: false },
  { c0: 17, r0: 25, c1: 28, r1: 30, at: 3.6, me: true },
];
const chat: Formation = {
  width: 7, height: 7, tilt: [-0.12, -0.38, 0.03], aside: 1,
  write(i, t, o) {
    const c = i % 30, r = Math.floor(i / 30), p = 0.212;
    const x = (c - 14.5) * p, y = (15.5 - r) * p;
    // Starts mid-conversation, so there is always something to read.
    const now = (t * 1.25 + 7) % 13;
    for (let n = 0; n < BUBBLES.length; n++) {
      const b = BUBBLES[n];
      if (!inside(c, r, b.c0, b.r0, b.c1, b.r1)) continue;
      const w = b.c1 - b.c0, h = b.r1 - b.r0, u = c - b.c0, v = r - b.r0;
      const inn = smooth(b.at, b.at + 0.5, now - (b.me ? w - u : u) * 0.015) * (1 - smooth(12, 12.7, now + v * 0.02));
      const corner = (u === 0 || u === w) && (v === 0 || v === h);
      const tail = corner && v === h && (b.me ? u === w : u === 0);
      let z = 0, shade = b.me ? 0.45 : 0.92, glow = b === BUBBLES[BUBBLES.length - 1] ? 1 : 0, sy = 1;
      if (n < 3 && v % 2 === 1 && v < h && u >= 2 && u <= w - 2 - ((v * 5 + n * 3) % 7)) {
        z = 0.12; sy = 0.6;
        shade = 0.06; glow = 0;
      }
      if (n === 3) {
        // Booked: a single tick
        const tick = (u === 3 && v === 3) || (u === 4 && v === 4) || (u === 5 && v === 3) || (u === 6 && v === 2) || (u === 7 && v === 1);
        if (tick) { z = 0.24; shade = 0.98; glow = 0; }
      }
      const full = p * 0.97 * (corner && !tail ? 0.6 : 1);
      // Between messages the block waits as one point of the thread
      flat(o, x, y, inn > 0 ? z * inn + Math.sin(inn * Math.PI) * 0.7 + (b.me ? 0.35 : 0) * inn - 0.2 * (1 - inn) : -0.2, 0.035 + (full - 0.035) * inn, 0.45 + (shade - 0.45) * inn, 0.035 + 0.165 * inn);
      o.sy *= 1 + (sy - 1) * inn; o.glow = glow * inn;
      return;
    }
    // The empty thread, as a faint grid of points
    flat(o, x, y, -0.2, 0.035, 0.45);
  },
};

/* ---------- Apps: one phone, a delivery on its way ---------- */
const ROUTE: [number, number][] = [[4, 24], [4, 18], [11, 18], [11, 11], [18, 11], [18, 6]];
const LEGS = ROUTE.slice(1).map((b, n) => Math.abs(b[0] - ROUTE[n][0]) + Math.abs(b[1] - ROUTE[n][1]));
const TOTAL = LEGS.reduce((a, b) => a + b, 0);
const onRoute = (c: number, r: number) => {
  let run = 0;
  for (let n = 0; n < LEGS.length; n++) {
    const [ac, ar] = ROUTE[n], [bc, br] = ROUTE[n + 1];
    if (c >= Math.min(ac, bc) && c <= Math.max(ac, bc) && r >= Math.min(ar, br) && r <= Math.max(ar, br)) {
      return (run + Math.abs(c - ac) + Math.abs(r - ar)) / TOTAL;
    }
    run += LEGS[n];
  }
  return -1;
};
const route: Formation = {
  width: 5.2, height: 8, tilt: [-0.14, 0.42, -0.06], aside: 1,
  write(i, t, o) {
    const c = i % 24, r = Math.floor(i / 24), p = 0.187;
    const edge = c === 0 || c === 23 || r === 0 || r === 39;
    const corner = (c === 0 || c === 23) && (r === 0 || r === 39);
    let z = 0, shade = 0.3, glow = 0, sy = 1;
    if (edge) { z = 0.12; shade = 0.07; }
    else if (r === 1 && c >= 9 && c <= 14) { z = 0.14; shade = 0.02; }
    else if (r <= 27) {
      const street = c === 4 || c === 11 || c === 18 || r === 6 || r === 11 || r === 18 || r === 24;
      if (street) shade = 0.62;
      else { const b = hash(Math.floor((c + 3) / 7) + Math.floor((r + 1) / 6) * 9); z = 0.08 + b * 0.24; shade = 0.12 + b * 0.16; }
      const k = onRoute(c, r), head = Math.min(1, ((t * 0.12) % 1.25));
      if (k >= 0) {
        z = 0.1; shade = 0.98;
        const near = Math.exp(-Math.pow((k - head) * TOTAL * 0.8, 2));
        z += near * 0.42; glow = near;
        if (k === 1) { z = Math.max(z, 0.34); glow = 1; }
      }
    } else {
      // Order card
      z = 0.2; shade = 0.93;
      if (r === 30 && c >= 3 && c <= 13) { z = 0.3; shade = 0.06; }
      if (r === 32 && c >= 3 && c <= 17) { z = 0.26; shade = 0.45; sy = 0.5; }
      if (r >= 35 && r <= 37 && c >= 3 && c <= 20) { z = 0.34; glow = 1; }
    }
    flat(o, (c - 11.5) * p, (19.5 - r) * p, z, p * 0.97 * (corner ? 0.55 : 1), shade, 0.2);
    o.sy *= sy; o.glow = glow;
  },
};

/* ---------- Systems: the numbers, standing up ---------- */
const figures: Formation = {
  width: 9.6, height: 6.6, tilt: [0.5, -0.66, 0], aside: 1,
  write(i, t, o) {
    const c = i % 32, r = Math.floor(i / 32), p = 0.215;
    const g = Math.floor(c / 4), k = Math.floor(r / 5);
    const gap = c % 4 === 3 || r % 5 === 4;
    const seed = g + k * 9;
    const trend = 0.35 + Math.pow((g + 1) / 8, 1.5) * 1.9;
    const h = gap ? 0.05 : trend * (0.45 + hash(seed) * 0.7) * (0.92 + 0.08 * Math.sin(t * 0.9 + seed)) * (1 - k * 0.07);
    // A reading light moves along the rows
    const scan = Math.exp(-Math.pow((g - ((t * 0.7) % 11) + 1.2) * 1.3, 2));
    o.x = (c - 15.5) * p; o.z = (r - 14.5) * p; o.y = -0.9 + h / 2;
    o.sx = o.sz = p * 0.95; o.sy = h;
    o.rx = o.ry = o.rz = 0;
    o.shade = gap ? 0.12 : 0.3 + (5 - k) * 0.08 + scan * 0.3;
    o.glow = !gap && g === 7 && k === 0 ? 1 : 0;
  },
};

/* ---------- About ---------- */
const land: Array<[number, number]> = [];
BANGLADESH.forEach((line, r) => [...line].forEach((ch, c) => { if (ch === '#') land.push([c, r]); }));
const home: Formation = {
  width: 6.4, height: 8, tilt: [-0.5, -0.24, -0.06], aside: 1,
  write(i, t, o) {
    const p = 0.142;
    if (i >= land.length) { hide(o, 0, 0); return; }
    const [c, r] = land[i];
    const d = Math.hypot(c - DHAKA[0], r - DHAKA[1]);
    const ring = Math.sin(d * 0.42 - t * 1.5) * Math.exp(-d * 0.055);
    const here = d < 1.1;
    const depth = 0.2 + (ring + 1) * 0.16 + (here ? 0.75 : 0);
    flat(o, (c - 19) * p, (26.5 - r) * p, depth / 2, p * 0.95, 0.42 + ring * 0.34 + hash(i) * 0.12, depth);
    o.glow = here ? 1 : 0;
  },
};

const W = 10, H = 12, D = 8, Q = 0.4;
const EDGES: Array<[number[], number[]]> = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  EDGES.push([[-1, a, b], [1, a, b]], [[a, -1, b], [a, 1, b]], [[a, b, -1], [a, b, 1]]);
}
/** The requirement first: an outline of exactly what is needed. */
const outline: Formation = {
  width: 6.4, height: 7, tilt: [0.34, 0.62, 0], aside: 1,
  write(i, t, o) {
    const e = EDGES[Math.floor(i / 80)], k = (i % 80) / 79;
    const run = Math.exp(-Math.pow((((t * 0.22 + Math.floor(i / 80) * 0.31) % 1.6) - k - 0.2) * 9, 2));
    const at = (n: number, size: number) => (e[0][n] + (e[1][n] - e[0][n]) * k) * size * Q * 0.5;
    flat(o, at(0, W), at(1, H), at(2, D), 0.085 + run * 0.07, 0.6);
    o.glow = smooth(0.15, 0.6, run);
  },
};

/** Two halves that only make sense together. */
const halves: Formation = {
  width: 8.6, height: 5.6, tilt: [-0.12, -0.34, 0.02], aside: 1,
  write(i, t, o) {
    const c = i % 40, r = Math.floor(i / 40), p = 0.2;
    const seam = 20 + (Math.floor(r / 4) % 2 ? 3 : -3);
    const left = c < seam;
    const apart = 0.12 + Math.pow(Math.max(0, Math.sin(t * 0.55 + 1.2)), 2) * 0.95;
    let z = left ? 0.1 : 0, shade = left ? 0.92 : 0.16, sy = 1, glow = 0;
    if (left) {
      if (inside(c, r, 2, 2, 11, 9)) { z = 0.26; shade = 0.42; }
      if (r === 12 && c >= 2 && c <= 13) { z = 0.22; shade = 0.06; }
      if ((r === 14 || r === 16) && c >= 2 && c <= 14 - (r - 14)) { z = 0.16; shade = 0.5; sy = 0.45; }
      if (inside(c, r, 2, 19, 7, 20)) { z = 0.32; glow = 1; }
    } else if (r % 2 === 1 && r < 23) {
      const indent = 25 + [0, 2, 4, 4, 2, 4, 6, 4, 2, 0, 0][(r - 1) / 2];
      const len = 3 + Math.floor(hash(r * 3) * 8);
      if (c >= indent && c <= Math.min(37, indent + len)) { z = 0.14; shade = c < indent + 2 ? 0.95 : 0.58; sy = 0.6; }
    }
    flat(o, (c - 19.5) * p + (left ? -apart : apart) * 0.6, (11.5 - r) * p, z + (left ? apart * 0.35 : 0), p * 0.97, shade, 0.2);
    o.sy *= sy; o.glow = glow;
  },
};

/** Everything left over, resolved into one clean solid. 10 x 12 x 8 = 960. */
const solid: Formation = {
  width: 6.4, height: 7, tilt: [0.34, 0.62, 0], aside: 1,
  write(i, t, o) {
    const c = i % W, r = Math.floor(i / W) % H, d = Math.floor(i / (W * H));
    const breathe = 1 + Math.max(0, Math.sin(t * 0.5)) * 0.035;
    flat(o, (c - 4.5) * Q * breathe, (r - 5.5) * Q * breathe, (d - 3.5) * Q * breathe, Q * 0.985, 0.8 + hash(i) * 0.06);
    o.glow = r === H - 1 && c >= W - 3 && d >= D - 3 ? 1 : 0;
  },
};

/* ---------- Contact: a telephone booth with its front open and a payphone on the back wall ---------- */
type Part = 'frame' | 'sign' | 'ink' | 'wall' | 'floor' | 'dark' | 'handset' | 'key';
interface Piece { x: number; y: number; z: number; sx: number; sy: number; sz: number; part: Part }

/** Laid out in cells: 10 wide, 10 deep, 24 rows counted from the top. */
const BOOTH: Piece[] = (() => {
  const out: Piece[] = [];
  const put = (part: Part, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => out.push({ x: x - 4.5, y: 11.5 - y, z: z - 4.5, sx, sy, sz, part });
  const inner = [1, 2, 3, 4, 5, 6, 7, 8];

  for (const x of [0, 9]) for (const z of [0, 9]) for (let r = 0; r < 24; r++) put('frame', x, r, z);
  // Bands above the opening and around the foot
  for (const r of [0, 3, 22, 23]) for (const n of inner) { put('frame', n, r, 0); put('frame', n, r, 9); put('frame', 0, r, n); put('frame', 9, r, n); }
  // The sign: a white strip on every side, lettered on the front
  for (const r of [1, 2]) for (const n of inner) { put('sign', n, r, 0); put('sign', 0, r, n); put('sign', 9, r, n); }
  for (const r of [1, 2]) for (const n of inner) put('sign', n, r, 9);
  const word = ['XXX X X XXX X  X XXX', 'X X X X X X XX X X  ', 'XXX XXX X X X XX XX ', 'X   X X X X X  X X  ', 'X   X X XXX X  X XXX'];
  word.forEach((line, r) => [...line].forEach((ch, c) => { if (ch === 'X') put('ink', 0.89 + c * 0.38, 0.82 + r * 0.34, 9.5, 0.4, 0.36, 0.4); }));
  // Stepped roof
  for (const x of inner) for (const z of inner) put('frame', x, -0.9, z);
  for (let x = 2; x < 8; x++) for (let z = 2; z < 8; z++) if (!((x === 2 || x === 7) && (z === 2 || z === 7))) put('frame', x, -1.7, z);
  for (let x = 3; x < 7; x++) for (let z = 3; z < 7; z++) put('frame', x, -2.2, z, 1, 0.5, 1);
  // Inside: floor and back wall
  for (const x of inner) for (const z of inner) put('floor', x, 21.6, z, 1, 0.4, 1);
  for (let r = 4; r < 22; r++) for (const x of inner) put('wall', x, r, 0.2, 1, 1, 0.5);
  // Side windows: thin bars, open between
  for (const x of [0, 9]) {
    for (let r = 4; r < 22; r++) for (const z of [3, 6]) put('frame', x, r, z, 0.36, 1, 0.36);
    for (const r of [6.5, 9.5, 12.5, 15.5, 18.5]) for (const z of [1, 2, 4, 5, 7, 8]) put('frame', x, r, z, 0.36, 0.36, 1);
  }
  // The payphone
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) put('dark', 2.4 + c, 8.5 + r, 1.2, 1, 1, 1.4);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) put('key', 3.95 + c * 0.66, 11.4 + r * 0.8, 2.05, 0.46, 0.5, 0.4);
  put('key', 4.6, 9.7, 2.05, 1.8, 1, 0.3);
  for (let r = 0; r < 5; r++) put('handset', 2.45, 9.5 + r, 2.75, 0.62, 1.02, 0.6);
  for (const r of [9, 14]) put('handset', 2.45, r, 2.4, 1.05, 1, 1.2);
  for (let k = 0; k < 18; k++) {
    const u = (k / 17) * Math.PI;
    put('dark', 3.15 - Math.cos(u) * 0.7, 14.4 + Math.sin(u) * 2, 2.3, 0.3);
  }
  for (const x of inner) for (const z of [1, 2]) put('frame', x, 17.4, z, 1, 0.4, 1);
  // Plinth, doorstep, and any spare blocks tucked inside the roof
  for (let n = 0; n < 10; n++) { put('dark', n, 24, 9, 1.12, 0.8, 1.12); put('dark', n, 24, 0, 1.12, 0.8, 1.12); }
  for (const n of inner) { put('dark', 0, 24, n, 1.12, 0.8, 1.12); put('dark', 9, 24, n, 1.12, 0.8, 1.12); }
  for (const z of [10, 11]) for (let x = 0; x < 10; x++) put('dark', x, 24.1, z, 1, 0.6, 1);
  while (out.length < 960) put('frame', 4.5, -0.9, 4.5, 0.1);
  return out;
})();
if (import.meta.env.DEV && BOOTH.length !== 960) console.error('booth uses', BOOTH.length);

/** lit: how bright it is inside. ringing: the call is going through. */
const phoneBooth = (lit: number, ringing: boolean): Formation => ({
  width: 4.7, height: 8, tilt: [0.13, -0.36, 0], aside: 1.5, gentle: true,
  write(i, t, o) {
    const p = 0.28, b = BOOTH[i];
    // Two short rings, then a pause, as a phone does
    const beat = t % 2.6, bell = ringing && (beat < 0.5 || (beat > 0.75 && beat < 1.25)) ? 1 : 0;
    const shake = bell * Math.sin(t * 46) * (b.part === 'handset' ? 0.09 : 0.022);
    const hop = b.part === 'handset' ? bell * (0.05 + 0.05 * Math.abs(Math.sin(t * 23))) : 0;
    flat(o, b.x * p + shake, b.y * p + 0.12 + hop, b.z * p + hop, p * 0.985, 0.9);
    o.sx *= b.sx; o.sy *= b.sy; o.sz *= b.sz;
    o.glow = b.part === 'frame' || b.part === 'handset' ? 1 : 0;
    if (b.part === 'sign') o.shade = 0.98;
    if (b.part === 'ink' || b.part === 'dark') o.shade = 0.04;
    if (b.part === 'key') o.shade = 0.35 + lit * 0.6;
    if (b.part === 'wall' || b.part === 'floor') o.shade = 0.3 + lit * 0.7;
  },
});
const booth = phoneBooth(0.1, false);
const boothLit = phoneBooth(1, false);
const boothRinging = phoneBooth(1, true);

/* ---------- 404 ---------- */
const FOUR = ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#'];
const ZERO = ['####', '#..#', '#..#', '#..#', '#..#', '#..#', '####'];
const lost: Formation = {
  width: 9.4, height: 5.4, tilt: [-0.1, -0.3, 0.02], aside: 1,
  write(i, t, o) {
    const c = i % 40, r = Math.floor(i / 40), p = 0.215;
    const n = Math.floor(c / 14), x = Math.floor((c % 14) / 3), y = Math.floor((r - 1) / 3);
    const on = x < 4 && y >= 0 && y < 7 && n < 3 && (n === 1 ? ZERO : FOUR)[y][x] === '#';
    const px = (c - 19) * p, py = (11 - r) * p;
    if (!on) { flat(o, px, py, -0.3, 0.035, 0.42); return; }
    const sway = n === 1 ? Math.sin(t * 0.7) * 0.14 : 0;
    const cx = (20 - 19) * p, dx = px - cx;
    flat(o, cx + dx * Math.cos(sway) - py * Math.sin(sway), dx * Math.sin(sway) + py * Math.cos(sway), n === 1 ? 0.5 : 0, p * 0.97, n === 1 ? 0.9 : 0.5, 0.4);
    o.rz = sway;
    o.glow = n === 1 && x === 3 && y === 0 ? 1 : 0;
  },
};

export const MORE = { stock, store, chat, route, figures, home, outline, halves, solid, booth, boothLit, boothRinging, lost };
