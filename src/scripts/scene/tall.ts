/** Upright versions of the wide shapes, for screens that are taller than they are wide. Same 960 blocks. */
import { flat, HOME, inside, smooth, type Formation } from './formations';

const P = 0.187;

/* ---------- Store: two products across, three down ---------- */
const store: Formation = {
  width: 5, height: 7.7, tilt: [-0.14, 0.44, -0.04], aside: 1,
  write(i, t, o) {
    const c = i % 24, r = Math.floor(i / 24);
    let z = 0, shade = 0.92, glow = 0, sy = 1;
    if (r === 1) {
      if (c >= 2 && c <= 8) { z = 0.14; shade = 0.05; }
      if (c >= 20 && c <= 21) { z = 0.18; glow = 1; }
    }
    const col = Math.floor((c - 2) / 11), line = Math.floor((r - 4) / 12), x = (c - 2) % 11, y = (r - 4) % 12;
    if (c >= 2 && c <= 21 && r >= 4 && r <= 38 && x <= 8 && y <= 10) {
      const n = col + line * 2;
      const turn = (t * 0.45) % 6, off = Math.abs(turn - n - 0.5), lift = smooth(0.75, 0.2, Math.min(off, 6 - off)) * 0.5;
      if (y <= 7) {
        const back = [0.5, 0.3, 0.62, 0.42, 0.26, 0.54][n];
        z = 0.1 + lift; shade = back;
        const thing = n % 3 === 0 ? inside(x, y, 3, 1, 5, 7) : n % 3 === 1 ? inside(x, y, 2, 4, 6, 7) : inside(x, y, 3, 0, 5, 2) || inside(x, y, 2, 3, 6, 7);
        if (thing) { z = 0.34 + lift; shade = back > 0.45 ? 0.06 : 0.98; }
      } else if (y === 9) {
        if (x <= 5) { z = 0.1 + lift; shade = 0.08; sy = 0.6; }
        if (x >= 7) { z = 0.16 + lift; glow = 1; }
      } else if (y === 10 && x <= 3) { z = 0.06 + lift; shade = 0.5; sy = 0.5; }
    }
    flat(o, (c - 11.5) * P, (19.5 - r) * P, z, P * 0.97, shade, 0.16);
    o.sy *= sy; o.glow = glow;
  },
};

/* ---------- Design above, code below, with teeth that close ---------- */
const halves: Formation = {
  width: 5, height: 8.2, tilt: [-0.16, -0.42, 0.03], aside: 1,
  write(i, t, o) {
    const c = i % 24, r = Math.floor(i / 24);
    const top = r < 20 + (Math.floor(c / 4) % 2 ? 2 : -2);
    const apart = 0.08 + Math.pow(Math.max(0, Math.sin(t * 0.55 + 1.2)), 2) * 0.7;
    let z = top ? 0.1 : 0, shade = top ? 0.92 : 0.16, sy = 1, glow = 0;
    if (top) {
      if (inside(c, r, 2, 2, 21, 9)) { z = 0.28; shade = 0.42; }
      if (r === 11 && c >= 2 && c <= 16) { z = 0.24; shade = 0.06; }
      if (r === 13 && c >= 2 && c <= 19) { z = 0.16; shade = 0.5; sy = 0.45; }
      if (inside(c, r, 2, 15, 7, 16)) { z = 0.34; glow = 1; }
    } else if (r >= 23 && r % 2 === 1 && r < 39) {
      const n = (r - 23) / 2, indent = 2 + [0, 2, 4, 4, 6, 4, 2, 0][n];
      if (c >= indent && c <= indent + [9, 12, 10, 13, 8, 11, 6, 4][n]) { z = 0.16; shade = c < indent + 3 ? 0.95 : 0.58; sy = 0.6; }
    }
    flat(o, (c - 11.5) * P, (19.5 - r) * P + (top ? apart : -apart) * 0.5, z + (top ? apart * 0.4 : 0), P * 0.97, shade, 0.2);
    o.sy *= sy; o.glow = glow;
  },
};

/* ---------- Calm: seen from higher up, so the wave fills the frame ---------- */
const calm: Formation = {
  ...HOME.calm, tilt: [0.62, 0, 0],
  write(i, t, o) { HOME.calm.write(i, t, o); o.y += 3; o.z -= 1; o.sx = o.sz = 0.46; o.sy = 0.26; o.shade = Math.min(1, o.shade * 1.5); },
};

export const TALL: Record<string, Formation> = { store, halves, calm };
