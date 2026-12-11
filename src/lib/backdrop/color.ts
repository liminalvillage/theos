// SPDX-FileCopyrightText: 2026 Rigenerativa SRL
// SPDX-License-Identifier: LicenseRef-Proprietary
//
// The small colour and easing helpers the canvas skins draw with: a theme
// token read as RGB, written back as a canvas colour, and a soft ramp.

export type RGB = [number, number, number];

/** Parse #rgb(a), #rrggbb(aa), rgb()/rgba(); anything else → `fallback`. */
export function parseColor(s: string, fallback: RGB): RGB {
  const t = s.trim();
  if (t.startsWith("#")) {
    let h = t.slice(1);
    if (h.length === 3 || h.length === 4)
      h = h.slice(0, 3).replace(/./g, (c) => c + c);
    if (h.length >= 6) {
      const n = parseInt(h.slice(0, 6), 16);
      if (!Number.isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
  }
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(t);
  if (m) return [+m[1], +m[2], +m[3]];
  return fallback;
}

export const clamp = (x: number, a: number, b: number) =>
  x < a ? a : x > b ? b : x;

/** 0 below `a`, 1 above `b`, an eased ramp between. */
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const rgb = (c: RGB) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
export const rgba = (c: RGB, a: number) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
