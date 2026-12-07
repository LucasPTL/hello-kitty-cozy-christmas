/* Cozy Christmas — ASCII cell grid and drawing primitives. */
(function () {
  'use strict';
  const root = (window.ASCIICraft = window.ASCIICraft || {});
  const color = root.color;

  class Grid {
    constructor(w, h) {
      this.w = w;
      this.h = h;
      this.ch = new Uint16Array(w * h);
      this.col = new Uint16Array(w * h);
      this.glow = new Uint8Array(w * h);
      this.wt = new Uint8Array(w * h);
    }

    clear() {
      this.ch.fill(0);
      this.col.fill(0);
      this.glow.fill(0);
      this.wt.fill(0);
    }

    clone() {
      const g = new Grid(this.w, this.h);
      g.ch.set(this.ch);
      g.col.set(this.col);
      g.glow.set(this.glow);
      g.wt.set(this.wt);
      return g;
    }

    put(x, y, ch, hex, glow, weight) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      if (typeof ch === 'number') {
        if (ch < 33 || ch > 126) return;
      } else {
        if (!ch || ch.length === 0) return;
        const code = ch.charCodeAt(0);
        if (code < 33 || code > 126) return;
        ch = code;
      }
      const i = y * this.w + x;
      this.ch[i] = ch;
      this.col[i] = color.id(hex);
      this.glow[i] = glow || 0;
      this.wt[i] = weight || 0;
    }

    setWeight(x, y, weight) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.wt[y * this.w + x] = weight || 0;
    }

    /** Put only if empty — useful when layering texture without holes. */
    putIfEmpty(x, y, ch, hex, glow) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      if (this.ch[y * this.w + x] !== 0) return;
      this.put(x, y, ch, hex, glow);
    }

    erase(x, y) {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x;
      this.ch[i] = 0;
      this.col[i] = 0;
      this.glow[i] = 0;
      this.wt[i] = 0;
    }

    glyph(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
      return this.ch[y * this.w + x];
    }

    forEachRect(x0, y0, x1, y1, fn) {
      x0 = Math.max(0, Math.floor(x0));
      y0 = Math.max(0, Math.floor(y0));
      x1 = Math.min(this.w - 1, Math.ceil(x1));
      y1 = Math.min(this.h - 1, Math.ceil(y1));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          fn(x, y);
        }
      }
    }

    cell(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      const i = y * this.w + x;
      if (!this.ch[i]) return null;
      return { ch: String.fromCharCode(this.ch[i]), col: color.hex(this.col[i]), glow: this.glow[i], x, y, i };
    }
  }

  /* ---------------- deterministic helpers ---------------- */

  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695040) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /** Stable per-cell glyph dither: picks a glyph from a ramp by luminance. */
  function glyphForDensity(ramp, density, x, y, seed) {
    const d = clamp(density, 0, 0.999);
    let i = Math.floor(d * ramp.length);
    // add a tiny deterministic jitter so fields do not look banded
    if (hash2(x, y, seed) < 0.18) i = Math.max(0, i - 1);
    return ramp[Math.min(ramp.length - 1, i)];
  }

  /** Bresenham line; puts a glyph on each visited cell. */
  function line(g, x0, y0, x1, y1, ch, hex, glow) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let guard = 0;
    while (guard++ < 2000) {
      const glyph = typeof ch === 'function' ? ch(x0, y0) : ch;
      if (glyph) g.put(x0, y0, glyph, typeof hex === 'function' ? hex(x0, y0) : hex, glow || 0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** Quadratic Bézier line. */
  function bezier(g, x0, y0, cx, cy, x1, y1, ch, hex, glow, steps) {
    const n = steps || Math.max(18, Math.round((Math.abs(x1 - x0) + Math.abs(y1 - y0)) * 3));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      const glyph = typeof ch === 'function' ? ch(x, y, t) : ch;
      if (glyph) g.put(x, y, glyph, typeof hex === 'function' ? hex(x, y, t) : hex, glow || 0);
    }
  }

  /** Filled ellipse. callback(x, y, nx, ny, insideEdge) paints each cell. */
  function ellipse(g, cx, cy, rx, ry, fn) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (let y = Math.max(0, y0); y <= Math.min(g.h - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(g.w - 1, x1); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d <= 1) {
          const out = fn(x, y, nx, ny, Math.sqrt(d));
          if (out) g.put(x, y, out[0], out[1], out[2] || 0);
        }
      }
    }
  }

  function ellipseRing(g, cx, cy, rx, ry, fn) {
    const steps = Math.max(48, Math.round((rx + ry) * 5));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      const out = fn(x, y, Math.cos(a), Math.sin(a));
      if (out) g.put(x, y, out[0], out[1], out[2] || 0);
    }
  }

  function pointInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function poly(g, pts, fn) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) {
      x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
    }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(g.h - 1, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(g.w - 1, Math.ceil(x1)); x++) {
        if (!pointInPoly(x + 0.5, y + 0.5, pts)) continue;
        const out = fn(x, y);
        if (out) g.put(x, y, out[0], out[1], out[2] || 0);
      }
    }
  }

  /** A neat horizontal or diagonal hand-written dashed line. */
  function dashed(g, x0, y0, x1, y1, ramp, hex, seed) {
    const steps = Math.max(1, Math.round(Math.abs(x1 - x0) + Math.abs(y1 - y0)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(lerp(x0, x1, t));
      const y = Math.round(lerp(y0, y1, t));
      if (hash2(x, y, seed || 7) < 0.35) continue;
      g.put(x, y, ramp[i % ramp.length], hex, 0);
    }
  }

  root.Grid = Grid;
  root.draw = {
    hash2, mulberry32, clamp, lerp, smoothstep, glyphForDensity,
    line, bezier, ellipse, ellipseRing, poly, pointInPoly, dashed
  };
})();
