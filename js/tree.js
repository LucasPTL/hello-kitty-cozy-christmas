/* Christmas tree + gifts — layered evergreen boughs, ornaments, garland, star. */
(function () {
  'use strict';
  const root = window.ASCIICraft;

  root.buildTreeArt = function (scene, T) {
    const {
      P, Grid, D, W, H, TAU, clamp, hash, pick, tone, mixc
    } = T;

    const CX = 133;
    const TOP = 9;
    const BASE = 46;

    function halfAt(y) {
      const t = clamp((y - TOP) / (BASE - TOP - 1), 0, 1);
      return 2.1 + 23.1 * Math.pow(t, 0.93);
    }

    function inside(x, y) {
      return y >= TOP && y <= BASE && Math.abs(x - CX) <= halfAt(y);
    }

    function inPoly(x, y, pts) {
      return D.pointInPoly(x + 0.5, y + 0.5, pts);
    }

    function boundaryOf(x, y, test) {
      if (!test(x + 1, y) || !test(x - 1, y) || !test(x, y + 1) || !test(x, y - 1)) return true;
      if (!test(x + 1, y + 1) || !test(x - 1, y + 1) || !test(x + 1, y - 1) || !test(x - 1, y - 1)) return true;
      return false;
    }

    function fillEllipseStyled(g, cx, cy, rx, ry, paint) {
      const test = (x, y) => {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        return nx * nx + ny * ny <= 1;
      };
      for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++) {
        for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          if (!test(x, y)) continue;
          const rim = boundaryOf(x, y, test);
          const nx = (x + 0.5 - cx) / rx;
          const ny = (y + 0.5 - cy) / ry;
          const out = paint(x, y, { rim, nx, ny, d: Math.sqrt(nx * nx + ny * ny) });
          if (out) g.put(x, y, out[0], out[1], out[2] || 0);
        }
      }
    }

    function fillPolyStyled(g, pts, paint) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of pts) {
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
        y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
      }
      const test = (x, y) => inPoly(x, y, pts);
      for (let y = Math.max(0, Math.floor(y0) - 1); y <= Math.min(H - 1, Math.ceil(y1) + 1); y++) {
        for (let x = Math.max(0, Math.floor(x0) - 1); x <= Math.min(W - 1, Math.ceil(x1) + 1); x++) {
          if (!test(x, y)) continue;
          const rim = boundaryOf(x, y, test);
          const out = paint(x, y, rim);
          if (out) g.put(x, y, out[0], out[1], out[2] || 0);
        }
      }
    }

    /* ---------- tree ---------- */

    function drawFoliage(g, lights) {
      const tierBottoms = [16, 22, 28, 34, 40, 46];
      // dense evergreen silhouette; the boughs and tier tips carry the structure
      for (let y = TOP; y <= BASE; y++) {
        const half = halfAt(y);
        for (let x = Math.floor(CX - half); x <= Math.ceil(CX + half); x++) {
          if (x < 0 || x >= W) continue;
          const u = (x + 0.5 - CX) / Math.max(1, half);
          if (Math.abs(u) > 0.97) continue;
          const edge = Math.abs(u);
          let base;
          if (edge > 0.8) base = P.evergreen3;
          else if (edge > 0.55) base = P.evergreen2;
          else if (edge > 0.3) base = P.evergreen1;
          else base = P.evergreen0;
          if (u < -0.35) base = mixc(base, P.evergreen4, 0.18);
          if (u > 0.45) base = mixc(base, P.night3, 0.18);
          const h = hash(x, y, 700);
          if (h < 0.05) continue;
          const underTier = tierBottoms.some((yb) => y === yb + 1);
          if (underTier && h < 0.66) continue;
          let ch;
          if (h < 0.3) ch = '#';
          else if (h < 0.58) ch = '%';
          else if (h < 0.82) ch = ':';
          else ch = '.';
          g.put(x, y, ch, base, 0);
        }
      }

      // bright scalloped tier tips
      for (let t = 0; t < tierBottoms.length; t++) {
        const yb = tierBottoms[t];
        const half = halfAt(yb - 0.5);
        for (let x = Math.floor(CX - half); x <= Math.ceil(CX + half); x++) {
          if (hash(x, yb, 704) < 0.55) continue;
          const tip = hash(x, yb, 705) < 0.5 ? '^' : '*';
          g.put(x, yb - (hash(x, yb, 706) < 0.25 ? 1 : 0), tip, hash(x, yb, 707) < 0.5 ? P.evergreenHi : P.evergreen4, 0);
          if (hash(x, yb, 708) < 0.32) g.put(x, yb + 1, '.', P.evergreen0, 0);
        }
      }

      // structural boughs: the tree should look built, not sprayed.
      for (let t = 0; t < tierBottoms.length; t++) {
        const yb = tierBottoms[t];
        for (let side = -1; side <= 1; side += 2) {
          for (let j = 0; j < 3; j++) {
            const inset = 2 + j * 2.2;
            const startY = Math.max(TOP + 1, yb - 7 + j * 0.9);
            const endY = yb - 0.2 + j * 0.55;
            const endX = CX + side * (halfAt(endY) * (0.62 + j * 0.11));
            const cx = CX + side * (halfAt(startY) * 0.42);
            const cy = endY - 2.2 + j * 0.5;
            D.bezier(g, CX + side * 0.8, startY, cx, cy, endX, endY,
              (x, y, k) => {
                if (k > 0.84) return hash(x, y, 710) < 0.58 ? '^' : '*';
                return side < 0 ? (hash(x, y, 711) < 0.5 ? '/' : ',') : (hash(x, y, 712) < 0.5 ? '\\' : ',');
              },
              (x, y, k) => {
                if (k > 0.82) return P.evergreenHi;
                return side < 0 ? P.evergreen4 : P.evergreen3;
              }, 0, 24);

            // a darker shadow under each bough
            for (let i = 0; i <= 12; i++) {
              const k = i / 12;
              const x = (1 - k) * (CX + side * 0.8) + k * endX;
              const y = (1 - k) * startY + k * endY + 1.2;
              if (hash(Math.round(x), Math.round(y), 713) < 0.58) {
                g.put(x, y, '.', P.evergreen0, 0);
              }
            }
          }
          // tufted tier tips
          for (let k = 0; k < 5; k++) {
            const frac = 0.45 + k * 0.13;
            const tx = CX + side * halfAt(yb) * frac;
            const ty = yb + (hash(k, t, 714) - 0.5) * 1.4;
            if (hash(k, t, 715) < 0.3) continue;
            g.put(tx, ty, hash(k, t, 716) < 0.5 ? '^' : '*', hash(k, t, 717) < 0.5 ? P.evergreenHi : P.evergreen5, 0);
            if (hash(k, t, 718) < 0.25) g.put(tx - side, ty + 1, '.', P.evergreen1, 0);
          }
        }
      }

      // a few hanging branchlets at the silhouette
      for (let i = 0; i < 18; i++) {
        const y = 18 + hash(i, 1, 720) * 26;
        const side = i % 2 === 0 ? -1 : 1;
        const x = CX + side * halfAt(y) * (0.82 + hash(i, 2, 720) * 0.14);
        g.put(x, y, hash(i, 3, 720) < 0.5 ? '^' : '*', P.evergreen4, 0);
        if (hash(i, 4, 720) < 0.4) g.put(x + side, y + 1, '.', P.evergreen2, 0);
      }

      // garland: one gold spiral and a quieter red ribbon
      for (let s = 0; s < 2; s++) {
        const off = s === 0 ? 0.2 : 2.1;
        const steps = 150;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const y = 10 + t * 33;
          const half = halfAt(y) * 0.82;
          const ang = t * TAU * 3.1 + off;
          const x = CX + Math.sin(ang) * half;
          if (Math.abs(x - CX) > halfAt(y) - 1) continue;
          if (hash(i, s, 730) < 0.42) continue;
          if (s === 0) {
            g.put(x, y, hash(i, s, 731) < 0.3 ? '*' : '~', hash(i, s, 732) < 0.3 ? P.goldLight : P.gold, hash(i, s, 733) < 0.14 ? 1 : 0);
          } else {
            g.put(x, y, ',', P.roseDeep, 0);
          }
        }
      }
      // three small bows on the garland
      for (const b of [[117, 23], [149, 31], [126, 39]]) {
        g.put(b[0] - 1, b[1], '(', P.redDeep, 0);
        g.put(b[0], b[1], '@', P.red, 0);
        g.put(b[0] + 1, b[1], ')', P.redDeep, 0);
        g.put(b[0], b[1] + 1, '|', P.ribbonDeep, 0);
      }

      // tree trunk, just visible between the branches and the skirt
      for (let y = 41; y <= 46; y++) {
        for (let x = 131; x <= 135; x++) {
          g.put(x, y, hash(x, y, 740) < 0.55 ? '|' : ':', x < 133 ? P.trunkHi : P.trunk, 0);
        }
      }
    }

    function drawStar(g) {
      const cx = CX;
      const cy = 6.3;
      const outer = 4.7;
      const inner = 1.95;
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? outer : inner;
        pts.push([cx + (Math.cos(a) * r) / 0.6, cy + Math.sin(a) * r]);
      }
      // short static rays
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const len = 5.3;
        const x = cx + (Math.cos(ang) * len) / 0.6;
        const y = cy + Math.sin(ang) * len;
        D.line(g, cx + (Math.cos(ang) * 3.8) / 0.6, cy + Math.sin(ang) * 3.8, x, y,
          (xx, yy) => (Math.abs(xx - cx) < 2 ? '+' : '.'), P.gold, 0);
      }
      fillPolyStyled(g, pts, (x, y, rim) => {
        if (rim) return ['#', P.goldDeep, 1];
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        return [d < 1.6 ? '+' : d < 3.1 ? '*' : '%', d < 1.6 ? P.goldPale : d < 3.1 ? P.goldLight : P.goldHi, 1];
      });
      for (let i = 0; i < pts.length; i++) {
        const a2 = pts[i];
        const b2 = pts[(i + 1) % pts.length];
        D.line(g, a2[0], a2[1], b2[0], b2[1], ':', P.goldDeep, 0);
      }
      // a hand-set eight-point sparkle, clear even at small sizes
      const sparkle = [
        '    *    ',
        '    *    ',
        '  * * *  ',
        '* * * * *',
        '  * * *  ',
        '    *    ',
        '    *    '
      ];
      for (let yy = 0; yy < sparkle.length; yy++) {
        for (let xx = 0; xx < sparkle[yy].length; xx++) {
          if (sparkle[yy][xx] !== '*') continue;
          g.put(cx - 4 + xx, cy - 3 + yy, '*', yy === 3 && xx === 4 ? P.whiteWarm : P.goldPale, 2, 2);
        }
      }
      // halo seeds
      g.put(cx - 2, cy - 3, '+', P.goldPale, 1);
      g.put(cx + 3, cy + 1, '+', P.goldLight, 1);
    }

    function drawOrnaments(g, lights, sparkles) {
      const palette = [
        { deep: P.crimsonDeep, mid: P.red, light: P.redHi, hi: P.redGlow },
        { deep: P.goldDeep, mid: P.gold, light: P.goldHi, hi: P.goldPale },
        { deep: P.roseDeep, mid: P.rose, light: P.pink, hi: P.pinkPale },
        { deep: P.ivoryDeep, mid: P.ivory, light: P.creamHi, hi: P.whiteWarm }
      ];
      const orn = [];
      const count = 16;
      for (let i = 0; i < count; i++) {
        let x, y, ok = false;
        for (let tries = 0; tries < 22 && !ok; tries++) {
          const t = 0.12 + ((i + hash(i, tries, 750) * 0.8) / count) * 0.78;
          y = 12 + t * 30;
          const half = halfAt(y) * 0.78;
          x = CX + (hash(i, tries, 751) * 2 - 1) * half;
          ok = true;
          for (const o of orn) {
            if (Math.hypot(o.x - x, (o.y - y) * 1.5) < 5.2) { ok = false; break; }
          }
        }
        if (!ok) continue;
        const color = palette[Math.floor(hash(i, 77, 752) * palette.length)];
        const big = hash(i, 78, 753) < 0.36;
        orn.push({ x, y, color, big, i });
      }

      for (const o of orn) {
        const rx = o.big ? 1.55 : 1.15;
        const ry = o.big ? 1.25 : 0.92;
        // hanging thread
        g.put(o.x, o.y - ry - 1.1, '|', P.goldDeep, 0);
        // cap
        g.put(o.x, o.y - ry - 0.15, '_', P.gold, 0);
        g.put(o.x + 0.8, o.y - ry - 0.15, '_', P.goldDeep, 0);
        fillEllipseStyled(g, o.x, o.y, rx / 0.6, ry, (x, y, p) => {
          if (p.rim) return ['#', o.color.deep, 0];
          const lit = clamp(0.62 - p.nx * 0.35 - p.ny * 0.4, 0, 1);
          const col = lit > 0.62 ? o.color.hi : lit > 0.32 ? o.color.light : o.color.mid;
          const ch = lit > 0.62 ? '+' : lit > 0.32 ? '*' : '%';
          return [ch, col, lit > 0.72 ? 1 : 0];
        });
        if (o.big) {
          g.put(o.x - 1, o.y - 1, '+', o.color.hi, 1);
          sparkles.push({ x: o.x + rx + 1.2, y: o.y - 0.6, phase: hash(o.i, 3, 760) * TAU });
        }
      }

      // lights are dynamic; distribute them through the branches
      const lightCount = 22;
      for (let i = 0; i < lightCount; i++) {
        const t = 0.08 + (i / lightCount) * 0.84 + (hash(i, 1, 770) - 0.5) * 0.025;
        const y = 11 + t * 32;
        const half = halfAt(y) * 0.82;
        const x = CX + (hash(i, 2, 771) * 2 - 1) * half;
        const r = hash(i, 3, 772);
        lights.push({
          x: Math.round(x),
          y: Math.round(y),
          phase: hash(i, 4, 773) * TAU,
          speed: 3 + Math.floor(hash(i, 5, 773) * 4),
          color: r < 0.58 ? 'warm' : r < 0.86 ? 'rose' : 'cool',
          big: r < 0.18
        });
      }
    }

    function drawSkirt(g) {
      fillEllipseStyled(g, 133, 45.6, 22.5, 2.4, (x, y, p) => {
        if (p.rim) return [':', P.crimsonDeep, 0];
        const scallop = Math.abs((x - 133) / 4) % 1 < 0.25;
        if (p.d > 0.82) return [scallop ? '=' : '-', P.cream, 0];
        return [hash(x, y, 780) < 0.28 ? '+' : '%', p.ny < 0 ? P.red : P.redDeep, 0];
      });
      // gold trim dots
      for (let i = 0; i < 12; i++) {
        g.put(115 + i * 3.2, 45.0 + Math.sin(i * 0.8), '*', P.gold, 0);
      }
    }

    /* ---------- gifts ---------- */

    function drawShadow(g, cx, cy, rx) {
      fillEllipseStyled(g, cx, cy, rx, 1.1, (x, y, p) => {
        if (p.rim) return null;
        return [':', P.shadow, 0];
      });
    }

    function drawGift(g, cfg) {
      const { x, y, w, h, body, deep, light, ribbon, ribbonHi, style, bow } = cfg;
      const cx = x + w / 2;
      drawShadow(g, cx, y + h + 0.7, w * 0.6);
      const lidY = y + 2;
      const ribbonW = 2;
      for (let yy = y; yy < y + h; yy++) {
        for (let xx = x; xx < x + w; xx++) {
          const rim = xx === x || xx === x + w - 1 || yy === y || yy === y + h - 1;
          if (rim) {
            g.put(xx, yy, (xx === x || yy === y) ? '|' : ':', deep, 0);
            continue;
          }
          // ribbon
          const rib = Math.abs(xx - cx) < ribbonW / 2 || (yy >= lidY - 1 && yy <= lidY);
          if (rib) {
            const hi = xx < cx || (yy === lidY - 1);
            g.put(xx, yy, hi ? '+' : '%', hi ? ribbonHi : ribbon, 0);
            continue;
          }
          let ch = '+';
          let col = body;
          if (style === 'dots') {
            if (hash(xx, yy, 790) < 0.16) { ch = '*'; col = light; }
            else if (hash(xx, yy, 791) < 0.12) { ch = 'o'; col = deep; }
          } else if (style === 'stripe') {
            if ((xx - x) % 4 < 2) { ch = '='; col = light; }
            else { ch = '-'; col = body; }
          } else if (style === 'plaid') {
            if ((xx - x) % 4 === 0) { ch = '|'; col = light; }
            else if ((yy - y) % 3 === 0) { ch = '-'; col = light; }
          } else if (style === 'snow') {
            if (hash(xx, yy, 792) < 0.11) { ch = '*'; col = P.whiteWarm; }
          } else if (style === 'spots') {
            if (hash(xx, yy, 793) < 0.18) { ch = 'o'; col = light; }
          }
          if (yy === y + 1 || yy === y + 2) {
            ch = yy === y + 1 ? '=' : '-';
            col = light;
          }
          if (xx === x + 1 && yy > y + 2 && yy < y + h - 2) col = light;
          g.put(xx, yy, ch, col, 0);
        }
      }
      // lid rim
      for (let xx = x; xx < x + w; xx++) {
        g.put(xx, lidY, '-', deep, 0);
        if (xx % 2 === 0) g.put(xx, lidY + 1, '.', light, 0);
      }
      // bow
      if (bow !== false) {
        const by = y - 1.2;
        g.put(cx - 2.4, by, '(', P.ribbonDeep, 0);
        g.put(cx - 1.4, by - 0.5, '@', ribbon, 0);
        g.put(cx - 0.2, by, '*', ribbonHi, 1);
        g.put(cx + 1.0, by - 0.5, '@', ribbon, 0);
        g.put(cx + 2.2, by, ')', P.ribbonDeep, 0);
        g.put(cx, by + 0.8, '|', ribbon, 0);
        g.put(cx - 2.2, by + 1.4, '/', ribbonHi, 0);
        g.put(cx + 2.2, by + 1.4, '\\', ribbon, 0);
      }
      // tiny gift tag
      if (hash(x, y, 794) < 0.55) {
        g.put(x + w - 2.5, y + h - 3, '`', P.cream, 0);
        g.put(x + w - 2.0, y + h - 2.2, '*', P.goldHi, 0);
      }
    }

    function drawGifts(g) {
      drawSkirt(g);
      const gifts = [
        { x: 107, y: 44, w: 11, h: 8, body: P.cream, deep: P.ivoryDeep, light: P.whiteWarm, ribbon: P.red, ribbonHi: P.redHi, style: 'dots' },
        { x: 119, y: 45, w: 10, h: 7, body: P.red, deep: P.crimsonDeep, light: P.redHi, ribbon: P.gold, ribbonHi: P.goldPale, style: 'snow' },
        { x: 130, y: 47, w: 7, h: 5, body: P.gold, deep: P.goldDeep, light: P.goldLight, ribbon: P.cream, ribbonHi: P.whiteWarm, style: 'stripe' },
        { x: 137, y: 43, w: 10, h: 8, body: P.rose, deep: P.roseDeep, light: P.pinkHi, ribbon: P.cream, ribbonHi: P.pinkPale, style: 'plaid' },
        { x: 147, y: 44, w: 8, h: 7, body: P.evergreen3, deep: P.evergreen1, light: P.evergreenHi, ribbon: P.red, ribbonHi: P.redHi, style: 'plain' },
        { x: 112, y: 50, w: 6, h: 3, body: P.pink, deep: P.roseDeep, light: P.pinkPale, ribbon: P.gold, ribbonHi: P.goldPale, style: 'spots', bow: false }
      ];
      // back to front, large first
      for (let i = 0; i < gifts.length; i++) drawGift(g, gifts[i]);
    }

    function build() {
      const tree = new Grid(W, H);
      const gifts = new Grid(W, H);
      const lights = [];
      const sparkles = [];
      drawFoliage(tree, lights);
      drawOrnaments(tree, lights, sparkles);
      drawStar(tree);
      drawGifts(gifts);
      return { tree, gifts, lights, sparkles };
    }

    return build();
  };
})();
