/* Hello Kitty + bouquet — clean ASCII linework, composed for a 160 x 54 grid. */
(function () {
  'use strict';
  const root = window.ASCIICraft;

  root.buildKittyArt = function (scene, T) {
    const {
      P, Grid, D, W, H, TAU, clamp, hash, pick,
      mixc
    } = T;

    /* ---------- small utilities ---------- */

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
      const x0 = Math.floor(cx - rx) - 1;
      const x1 = Math.ceil(cx + rx) + 1;
      const y0 = Math.floor(cy - ry) - 1;
      const y1 = Math.ceil(cy + ry) + 1;
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) {
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
          if (!test(x, y)) continue;
          const rim = boundaryOf(x, y, test);
          const nx = (x + 0.5 - cx) / rx;
          const ny = (y + 0.5 - cy) / ry;
          const out = paint(x, y, { rim, nx, ny, d: Math.sqrt(nx * nx + ny * ny) });
          if (out) g.put(x, y, out[0], out[1], out[2] || 0, out[3] || 0);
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
          if (out) g.put(x, y, out[0], out[1], out[2] || 0, out[3] || 0);
        }
      }
    }

    function fillEllipseSolid(g, cx, cy, rx, ry, paint) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const nx = (x + 0.5 - cx) / rx;
          const ny = (y + 0.5 - cy) / ry;
          if (nx * nx + ny * ny > 1) continue;
          const out = paint(x, y, { nx, ny });
          if (out) g.put(x, y, out[0], out[1], out[2] || 0, out[3] || 0);
        }
      }
    }

    function fillPolySolid(g, pts, paint) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of pts) {
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
        y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
      }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
        for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
          if (!inPoly(x, y, pts)) continue;
          const out = paint(x, y);
          if (out) g.put(x, y, out[0], out[1], out[2] || 0, out[3] || 0);
        }
      }
    }

    function outlinePoly(g, pts, ch, hex) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        D.line(g, a[0], a[1], b[0], b[1], ch, hex, 0);
      }
    }

    /* ---------- head silhouette ---------- */

    const head = { cx: 80, cy: 23.5, rx: 15.4, ry: 8.0 };

    const ears = [
      [[62.9, 19.1], [64.8, 15.3], [66.8, 12.3], [68.3, 10.8], [69.4, 12.4], [71.2, 15.0], [74.2, 17.7]],
      [[97.1, 19.1], [95.2, 15.3], [93.2, 12.3], [91.7, 10.8], [90.6, 12.4], [88.8, 15.0], [85.8, 17.7]]
    ];

    const innerEars = [
      [[66.1, 16.9], [67.5, 13.9], [68.7, 12.6], [69.6, 13.9], [71.2, 16.8]],
      [[93.9, 16.9], [92.5, 13.9], [91.3, 12.6], [90.4, 13.9], [88.8, 16.8]]
    ];

    root.kittyHead = { head, ears };

    function headCell(x, y) {
      const nx = (x + 0.5 - head.cx) / head.rx;
      const ny = (y + 0.5 - head.cy) / head.ry;
      if (nx * nx + ny * ny <= 1) return true;
      return inPoly(x, y, ears[0]) || inPoly(x, y, ears[1]);
    }

    function drawHeadShape(g) {
      for (let y = 9; y <= 33; y++) {
        for (let x = 61; x <= 99; x++) {
          if (!headCell(x, y)) continue;
          const rim = boundaryOf(x, y, headCell);
          const nx = (x + 0.5 - head.cx) / head.rx;
          const ny = (y + 0.5 - head.cy) / head.ry;
          const h = hash(x, y, 603);
          if (rim) {
            // a dotted pearl contour, like a pin-pricked line
            if (h < 0.05) continue;
            const ch = h < 0.36 ? ':' : h < 0.62 ? '.' : h < 0.8 ? '"' : h < 0.93 ? "'" : '#';
            const heat = clamp(0.65 - nx * 0.35 - ny * 0.38, 0, 1);
            const col = h < 0.58 ? P.ivory : h < 0.86 ? P.furShade : P.whiteWarm;
            g.put(x, y, ch, col, h > 0.6 && h < 0.78 ? 1 : 0);
            continue;
          }
          // the face is mostly light; these dots are the fur texture
          if (h < 0.07) continue;
          const shade = nx * 0.48 + ny * 0.7;
          let ch, col;
          if (shade > 0.7) {
            ch = h < 0.45 ? '.' : h < 0.78 ? ':' : ';';
            col = mixc(P.furShade, P.cream, 0.42);
          } else {
            ch = h < 0.33 ? ':' : h < 0.5 ? '.' : h < 0.64 ? '"' : h < 0.78 ? ';' : h < 0.92 ? '+' : '*';
            col = h < 0.3 ? P.ivory : h < 0.58 ? P.cream : h < 0.86 ? P.creamHi : P.whiteWarm;
          }
          g.put(x, y, ch, col, h > 0.96 ? 1 : 0);
        }
      }

      // dotted inner ears
      for (let e = 0; e < innerEars.length; e++) {
        const poly = innerEars[e];
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const pt of poly) {
          x0 = Math.min(x0, pt[0]); x1 = Math.max(x1, pt[0]);
          y0 = Math.min(y0, pt[1]); y1 = Math.max(y1, pt[1]);
        }
        for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
          for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
            if (!inPoly(x, y, poly)) continue;
            const h = hash(x, y, 610 + e);
            if (h < 0.55) continue;
            g.put(x, y, h < 0.55 ? ':' : '.', mixc(P.blush, P.cream, 0.55 + h * 0.2), 0);
          }
        }
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          D.line(g, a[0], a[1], b[0], b[1], (x, y) => hash(x, y, 612 + e) < 0.28 ? null : ':', mixc(P.rose, P.cream, 0.45), 0);
        }
      }

      // delicate shine on the fire side of the crown
      const shine = [[69.3, 17.5], [70.4, 16.8], [71.6, 16.3], [72.8, 16.0], [74.0, 15.9], [75.2, 16.1]];
      for (let i = 0; i < shine.length; i++) {
        g.put(shine[i][0], shine[i][1], i % 2 ? '+' : '*', P.whiteWarm, 1);
      }

      // rosy cheeks, a few pin dots
      for (const bx of [68.5, 90.0]) {
        g.put(bx, 27.4, ':', P.pink);
        g.put(bx + 1, 27.7, '.', P.roseHi);
        g.put(bx + 2, 27.4, ':', P.pink);
        g.put(bx + 1, 27.1, '.', P.blush);
      }
    }

    function drawEyes(g, closed) {
      const ex = [74, 87];
      for (const cx of ex) {
        if (!closed) {
          // a small black oval of dots, with one white glint
          for (let row = 22; row <= 24; row++) {
            for (let col = cx - 1; col <= cx + 1; col++) {
              g.put(col, row, '@', P.eye, 0, 2);
            }
          }
          g.put(cx - 1, 22, '+', P.eyeHi, 1);
          g.put(cx + 1, 24, '.', P.eye, 0);
        } else {
          g.put(cx - 1, 23, '.', P.eye, 0);
          g.put(cx, 23.4, '_', P.eye, 0);
          g.put(cx + 1, 23, '.', P.eye, 0);
          g.put(cx + 1.5, 22.6, "'", P.eye, 0);
        }
      }
    }

    function drawNose(g) {
      // tiny golden seed of a nose
      g.put(79, 25.8, '@', P.nose, 0, 2);
      g.put(80, 25.8, '@', P.noseHi, 0, 2);
      g.put(81, 25.8, '@', P.nose, 0, 2);
      g.put(79, 26.6, '@', P.nose, 0, 2);
      g.put(80, 26.6, '@', P.nose, 0, 2);
      g.put(81, 26.6, '@', P.nose, 0, 2);
      g.put(79, 25.8, '+', P.noseHi, 1);
      g.put(80, 27.1, '-', P.noseDeep, 0);
    }

    function drawSmile(g) {
      const smile = [
        [77.6, 27.9, '.'], [78.5, 28.3, ':'], [79.5, 28.5, '.'],
        [80.5, 28.5, ':'], [81.5, 28.3, '.'], [82.4, 27.9, ':']
      ];
      const col = mixc(P.blush, P.furShade, 0.55);
      for (const pt of smile) g.put(pt[0], pt[1], pt[2], col, 0);
    }

    function drawWhiskers(g) {
      const rows = [
        { y0: 22.0, y1: 21.2, inner: 69, outer: 63, seed: 4 },
        { y0: 23.9, y1: 23.8, inner: 68, outer: 62, seed: 5 },
        { y0: 25.8, y1: 26.5, inner: 69, outer: 63, seed: 6 }
      ];
      for (const r of rows) {
        for (let i = 0; i <= 5; i++) {
          const t = i / 5;
          const x = Math.round(r.inner + (r.outer - r.inner) * t);
          const y = Math.round(r.y0 + (r.y1 - r.y0) * t);
          if (hash(x, y, r.seed) < 0.08) continue;
          const ch = i === 5 ? "'" : i % 2 === 0 ? '-' : '.';
          const col = headCell(x, y) ? P.furShade2 : P.creamHi;
          g.put(x, y, ch, col, 0);
          g.put(160 - x, y, ch, col, 0);
        }
      }
    }

    function drawBow(g) {
      // the bow sits on the right ear, replacing its silhouette — iconic Hello Kitty
      const bcx = 92.2;
      const bcy = 14.6;
      const loops = [
        [[96.2, 16.4], [94.2, 13.4], [91.2, 12.4], [89.3, 13.8], [88.8, 16.2], [89.8, 18.8], [92.0, 19.4], [94.6, 18.4]],
        [[97.2, 16.4], [99.1, 12.8], [102.1, 11.9], [104.3, 13.2], [104.6, 16.6], [103.4, 19.3], [100.8, 19.7], [98.8, 18.6]]
      ];
      for (let i = 0; i < loops.length; i++) {
        const pts = loops[i].map((pt) => [bcx + (pt[0] - 97.2) * 0.82, bcy + (pt[1] - 15.6) * 0.82]);
        fillPolySolid(g, pts, (x, y) => {
          const t = clamp((y - 11.2) / 8, 0, 1);
          const base = t < 0.26 ? P.pinkHi : t < 0.7 ? P.rose : P.roseDeep;
          return ['@', base, 0, 2];
        });
        for (let j = 0; j < pts.length; j++) {
          const a = pts[j], b = pts[(j + 1) % pts.length];
          D.line(g, a[0], a[1], b[0], b[1], '#', P.roseDeep, 0);
        }
        const shine = i === 0
          ? [[87.6, 12.9], [88.7, 12.3], [89.7, 12.2]]
          : [[96.2, 11.8], [97.3, 11.3], [98.4, 11.4]];
        for (const pt of shine) g.put(pt[0], pt[1], '+', P.pinkPale, 1);
      }
      // centre band + knot
      for (let y = 12.5; y <= 17.5; y++) g.put(92.0, y, ':', P.roseDeep, 0);
      fillEllipseSolid(g, 92.1, 14.7, 1.7, 1.5, () => ['@', P.roseDeep, 0, 2]);
      fillEllipseSolid(g, 92.1, 14.7, 1.05, 0.9, () => ['@', P.roseHi, 0, 2]);
      g.put(91.4, 14.0, '+', P.pinkPale, 1);
      // streamers down the right side of the head
      const tails = [
        [[92.8, 15.9], [94.5, 16.2], [97.0, 22.3], [95.3, 22.9], [95.7, 19.7], [93.2, 17.6]],
        [[91.2, 16.1], [92.2, 16.6], [94.1, 21.2], [92.8, 21.6], [92.7, 18.7], [90.8, 17.4]]
      ];
      for (const tail of tails) {
        fillPolySolid(g, tail, (x, y) => ['@', y > 18.6 ? P.roseDeep : P.rose, 0, 1]);
        for (let j = 0; j < tail.length; j++) {
          const a = tail[j], b = tail[(j + 1) % tail.length];
          D.line(g, a[0], a[1], b[0], b[1], ':', P.roseDeep, 0);
        }
      }
      g.put(96.6, 12.2, '+', P.goldPale, 1);
    }

    function buildHead(closed) {
      const g = new Grid(W, H);
      drawHeadShape(g);
      drawEyes(g, closed);
      drawNose(g);
      drawSmile(g);
      drawWhiskers(g);
      drawBow(g);
      return g;
    }

    function buildHead(closed) {
      const g = new Grid(W, H);
      drawHeadShape(g);
      drawEyes(g, closed);
      drawNose(g);
      drawWhiskers(g);
      drawBow(g);
      return g;
    }

    /* ---------- body ---------- */

    const skirt = [
      [71.6, 31.4], [88.4, 31.4], [90.6, 36.0], [92.8, 41.0],
      [93.5, 44.9], [90.4, 46.4], [84.5, 46.8], [75.5, 46.8],
      [69.6, 46.4], [66.5, 44.9], [67.2, 41.0], [69.4, 36.0]
    ];

    function drawTail(g) {
      D.bezier(g, 92.4, 43.8, 100.6, 42.6, 99.4, 47.2, (x, y) => ':', P.furShade, 0, 30);
      D.bezier(g, 92.8, 44.5, 99.5, 44.2, 98.3, 46.4, (x, y) => '+', P.whiteWarm, 0, 28);
      D.bezier(g, 93.4, 45.2, 98.5, 45.6, 97.5, 46.3, (x, y) => '.', P.furShade, 0, 22);
      g.put(98.2, 46.3, '*', P.white, 1);
    }

    function drawFeet(g) {
      for (const f of [{ x: 71.4, y: 47.2 }, { x: 88.6, y: 47.2 }]) {
        fillEllipseSolid(g, f.x, f.y + 0.2, 3.7, 1.65, () => [':', P.furShade, 0]);
        fillEllipseSolid(g, f.x, f.y, 3.25, 1.35, () => ['+', P.whiteWarm, 0]);
        for (let i = -1; i <= 1; i++) {
          g.put(f.x + i * 1.1, f.y + 0.4, "'", P.blush, 0);
        }
      }
    }

    function drawDress(g) {
      fillPolyStyled(g, skirt, (x, y, rim) => {
        if (rim) return [':', P.crimsonDeep, 0];
        let base = x < 80 ? mixc(P.red, P.redHi, 0.16) : mixc(P.red, P.crimsonDeep, 0.34);
        if (y > 43) base = mixc(base, P.crimsonDeep, 0.24);
        const fold = Math.abs(x - 73.4) < 0.55 || Math.abs(x - 86.8) < 0.55;
        if (fold && y > 36) return [':', P.crimsonDeep, 0];
        if (x < 72 && y < 42) return ['+', P.redHi, 0];
        return ['%', base, 0, 1];
      });

      // one clean cream hem, following the silhouette
      for (let x = 67; x <= 93; x++) {
        let lowest = -1;
        for (let y = 45; y <= 48; y++) if (inPoly(x, y, skirt)) lowest = y;
        if (lowest < 0) continue;
        g.put(x, lowest, '=', P.creamHi, 0, 1);
        g.put(x, lowest - 0.9, '-', P.cream, 0);
      }
    }

    function drawArms(g) {
      for (const arm of [
        { x0: 72.2, y0: 33.2, cx: 66.8, cy: 36.6, x1: 68.2, y1: 39.8 },
        { x0: 87.8, y0: 33.2, cx: 93.4, cy: 36.4, x1: 91.8, y1: 39.4 }
      ]) {
        D.bezier(g, arm.x0, arm.y0, arm.cx, arm.cy, arm.x1, arm.y1, (x, y) => '#', P.red, 0, 26);
        D.bezier(g, arm.x0, arm.y0 + 0.9, arm.cx, arm.cy + 0.9, arm.x1, arm.y1 + 0.9, (x, y) => ':', P.crimsonDeep, 0, 26);
        D.bezier(g, arm.x0, arm.y0 - 0.35, arm.cx, arm.cy - 0.5, arm.x1 - 0.4, arm.y1 - 0.4, (x, y) => '+', P.redHi, 0, 26);
        for (let i = -1; i <= 1; i++) g.put(arm.x1 + i, 39.9, '=', P.cream, 0);
      }
    }

    function drawCollar(g) {
      fillEllipseStyled(g, 80, 32.4, 10.8, 1.5, (x, y, p) => {
        if (p.rim) return [':', P.furShade, 0];
        return ['=', p.ny < 0 ? P.whiteWarm : P.cream, 0];
      });
    }

    function buildBody() {
      const g = new Grid(W, H);
      drawTail(g);
      drawFeet(g);
      drawDress(g);
      drawArms(g);
      drawCollar(g);
      return g;
    }

    /* ---------- clean flower shapes ---------- */

    function leaf(g, x, y, angle, len, width) {
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const tx = x + (ca * len) / 0.6;
      const ty = y + sa * len;
      const px = (-sa * width) / 0.6;
      const py = ca * width;
      const mx = x + (ca * len * 0.43) / 0.6;
      const my = y + sa * len * 0.43;
      const bx = x - (ca * len * 0.22) / 0.6;
      const by = y - sa * len * 0.22;
      const pts = [[tx, ty], [mx + px, my + py], [bx, by], [mx - px, my - py]];
      fillPolyStyled(g, pts, (xx, yy, rim) => {
        if (rim) return [':', P.leafDeep, 0];
        const lit = clamp(0.5 - (xx - x) * 0.06 * ca - (yy - y) * 0.08 * sa, 0, 1);
        return [';', lit > 0.55 ? P.leafHi : P.leaf, 0];
      });
      D.line(g, x, y, tx, ty, '~', P.stemHi, 0);
    }

    function blossom(g, cx, cy, R, deep, mid, light) {
      // sparse evergreen halo
      fillEllipseSolid(g, cx, cy + 0.25, (R * 1.06) / 0.6, R * 1.02, (x, y, p) => {
        if (p.nx * p.nx + p.ny * p.ny < 0.3) return null;
        if (hash(x, y, 705) < 0.5) return null;
        return [':', P.leafDeep, 0];
      });
      // four big rounded petals, each with a dark edge
      for (let k = 0; k < 4; k++) {
        const ang = -Math.PI / 2 + (k * Math.PI) / 2;
        const px = cx + (Math.cos(ang) * R * 0.62) / 0.6;
        const py = cy + Math.sin(ang) * R * 0.62;
        const prx = (R * 0.33) / 0.6;
        const pry = R * 0.32;
        fillEllipseSolid(g, px, py, prx + 0.45, pry + 0.4, () => [':', deep, 0]);
        fillEllipseSolid(g, px, py, prx, pry, (x, y, p) => {
          if (p.ny < -0.34) return ['+', light, 0, 2];
          if (p.ny > 0.5) return ['=', mixc(mid, deep, 0.32), 0, 2];
          return ['@', mid, 0, 2];
        });
        // a highlight scale at the outer tip
        g.put(px + Math.cos(ang) * prx, py + Math.sin(ang) * pry * 0.7, '*', light, 1);
        // a small crease at the inner base
        g.put(cx + (Math.cos(ang) * R * 0.34) / 0.6, cy + Math.sin(ang) * R * 0.34, '.', deep, 0);
      }
      // warm seed centre
      fillEllipseSolid(g, cx, cy, 2.3, 1.3, () => ['#', P.goldDeep, 0]);
      fillEllipseSolid(g, cx, cy - 0.08, 1.55, 0.85, () => ['@', P.goldLight, 0, 2]);
      g.put(cx - 1, cy - 0.65, '+', P.goldPale, 1);
    }

    function drawStems(g) {
      const stems = [
        [81, 46, 75.0, 41.0, 69.0, 39.0],
        [81, 46, 80.0, 40.0, 80.2, 33.8],
        [81, 46, 88.0, 41.0, 91.2, 38.6]
      ];
      for (const st of stems) {
        D.bezier(g, st[0], st[1], st[2], st[3], st[4], st[5],
          (x, y, t) => (t > 0.5 ? '|' : ':'),
          (x, y, t) => (t > 0.55 ? P.stemHi : P.stem), 0, 36);
      }
    }

    function drawFoliage(g) {
      const leaves = [
        [66.4, 35.2, -2.25, 6.0, 1.1],
        [63.8, 39.6, -2.8, 6.4, 1.0],
        [64.2, 43.4, -2.95, 4.8, 0.85],
        [96.4, 35.6, -0.75, 6.0, 1.0],
        [97.2, 40.0, 0.3, 6.0, 0.95],
        [93.8, 43.6, 0.95, 4.8, 0.85]
      ];
      for (const l of leaves) leaf(g, l[0], l[1], l[2], l[3], l[4]);
      for (let i = 0; i < 3; i++) {
        g.put(66.8 + i * 0.5, 36.6 - i * 0.9, '*', i === 1 ? P.creamHi : P.pinkPale, 1);
      }
    }

    function drawBud(g, cx, cy, R, deep, mid, light) {
      D.ellipse(g, cx, cy + R * 0.18, R * 0.72 / 0.6, R * 0.64, () => [':', P.leafDeep, 0]);
      D.ellipse(g, cx, cy, R * 0.58 / 0.6, R * 0.52, (x, y, nx, ny) => {
        return [ny < -0.1 ? '+' : '#', ny < -0.1 ? light : mid, 0, 2];
      });
      g.put(cx - R * 0.3, cy - R * 0.3, '+', light, 1);
      for (let i = -1; i <= 1; i++) g.put(cx + i * 0.9, cy + R * 0.62, ':', P.leafDeep, 0);
    }

    function drawWrap(g) {
      const wrap = [[74.2, 42.4], [87.8, 42.4], [85.0, 47.8], [77.0, 47.8]];
      fillPolyStyled(g, wrap, (x, y, rim) => {
        if (rim) return [':', P.ivoryDeep, 0];
        const fold = Math.abs((x - 81) * 0.22 - (y - 45.2) * 0.48) < 0.55;
        if (fold) return ['/', P.ivoryDeep, 0];
        return ['=', x < 81 ? P.creamHi : P.cream, 0, 1];
      });
      for (let x = 77; x <= 85; x++) {
        if (hash(x, 48, 663) < 0.35) g.put(x, 48.5, '-', P.goldDeep, 0);
      }
    }

    function drawRibbon(g) {
      const left = [[80.4, 45.1], [78.7, 43.9], [77.2, 44.3], [77.5, 46.0], [79.2, 46.5]];
      const right = [[81.6, 45.1], [83.3, 43.8], [84.8, 44.2], [84.4, 46.0], [82.7, 46.5]];
      for (const pts of [left, right]) {
        fillPolySolid(g, pts, (x, y) => {
          return [y < 44.6 ? '+' : '%', y < 44.6 ? P.ribbonHi : P.ribbon, 0, 2];
        });
        outlinePoly(g, pts, ':', P.ribbonDeep);
      }
      fillEllipseSolid(g, 81, 45.2, 1.1, 0.9, () => ['#', P.ribbonDeep, 0]);
      fillEllipseSolid(g, 81, 45.2, 0.75, 0.65, () => ['@', P.roseHi, 0, 2]);
      const tails = [
        [[80.4, 45.8], [81.0, 46.2], [81.8, 48.6], [80.7, 48.2], [80.2, 46.8]],
        [[79.8, 45.8], [80.4, 46.2], [79.2, 48.2], [78.3, 47.7], [79.2, 46.4]]
      ];
      for (const t of tails) {
        fillPolySolid(g, t, (x, y) => ['@', y > 47.2 ? P.ribbonDeep : P.rose, 0, 2]);
        outlinePoly(g, t, ':', P.ribbonDeep);
      }
      g.put(83.2, 44.0, '+', P.pinkPale, 1);
    }

    function buildBouquet() {
      const g = new Grid(W, H);
      drawStems(g);
      drawFoliage(g);

      // two large blooms; the dark dress is the quiet ground between them
      blossom(g, 71.4, 38.7, 4.1, P.ivoryDeep, P.cream, P.whiteWarm);
      blossom(g, 88.9, 38.5, 3.95, P.roseDeep, P.pinkHi, P.pinkPale);

      // a green sprig and a single red rosebud in the gap
      D.bezier(g, 80.4, 42.4, 79.8, 37.6, 80.2, 33.6, (x, y) => '|', P.stem, 0, 22);
      leaf(g, 78.9, 37.2, -1.7, 2.8, 0.55);
      leaf(g, 81.2, 35.4, -1.3, 2.6, 0.5);
      drawBud(g, 80.2, 33.3, 1.35, P.roseDeep, P.red, P.redHi);

      drawWrap(g);
      drawRibbon(g);
      return g;
    }

    function buildPaws() {
      const g = new Grid(W, H);
      const paws = [
        { x: 66.8, y: 41.0, cuffX: 65.2, cuffY: 39.1 },
        { x: 94.4, y: 40.6, cuffX: 96.0, cuffY: 38.7 }
      ];
      for (const paw of paws) {
        fillEllipseSolid(g, paw.cuffX, paw.cuffY + 0.2, 2.7, 1.3, () => [':', P.furShade, 0]);
        fillEllipseSolid(g, paw.cuffX, paw.cuffY, 2.35, 1.0, () => ['=', P.creamHi, 0]);
        fillEllipseSolid(g, paw.x, paw.y + 0.2, 3.4, 2.1, () => [':', P.furShade, 0]);
        fillEllipseSolid(g, paw.x, paw.y, 3.0, 1.7, (x, y, p) => {
          return [p.ny < -0.2 ? '+' : '=', P.whiteWarm, 0];
        });
        for (let i = -1; i <= 1; i++) g.put(paw.x + i, paw.y + 0.55, "'", P.blush, 0);
      }
      return g;
    }

    /* ---------- mistletoe ---------- */

    function buildMistletoe() {
      const g = new Grid(W, H);
      for (let y = 0; y <= 4; y++) g.put(80, y, '|', P.ribbon, 0);
      // small hanging bow
      g.put(78.9, 4.3, '(', P.ribbonDeep, 0);
      g.put(80, 4.3, '#', P.roseHi, 0);
      g.put(81.1, 4.3, ')', P.ribbonDeep, 0);
      g.put(79, 5.0, '\\', P.ribbonDeep, 0);
      g.put(81, 5.0, '/', P.ribbonDeep, 0);
      // twigs
      D.bezier(g, 80, 5, 79, 8, 76, 11.0, (x, y) => '~', P.stem, 0, 20);
      D.bezier(g, 80, 5, 82, 8, 85, 10.2, (x, y) => '~', P.stem, 0, 20);
      D.bezier(g, 80, 6, 82, 9, 84, 12.0, (x, y) => '~', P.stemHi, 0, 16);
      // leaves
      const leaves = [
        [77.6, 8.0, -2.3, 3.5, 0.8], [74.6, 10.2, -2.8, 3.1, 0.7],
        [72.2, 11.4, -0.3, 2.8, 0.65], [82.3, 7.6, -0.7, 3.4, 0.8],
        [85.2, 9.6, 0.45, 3.0, 0.7], [86.0, 11.6, 2.1, 2.6, 0.6],
        [79.2, 11.2, 1.5, 2.7, 0.65], [83.0, 11.9, 2.6, 2.3, 0.55]
      ];
      for (const l of leaves) leaf(g, l[0], l[1], l[2], l[3], l[4]);
      const berries = [[75.8, 9.0], [78.4, 10.2], [81.7, 9.4], [83.9, 11.2], [79.4, 12.0]];
      for (let i = 0; i < berries.length; i++) {
        const x = berries[i][0];
        const y = berries[i][1];
        g.put(x, y, i % 2 ? 'o' : '*', i % 2 ? P.creamHi : P.whiteWarm, 1);
        g.put(x + 0.6, y + 0.6, '.', P.furShade, 0);
      }
      return g;
    }

    return {
      body: buildBody(),
      bouquet: buildBouquet(),
      paws: buildPaws(),
      headOpen: buildHead(false),
      headBlink: buildHead(true),
      mistletoe: buildMistletoe()
    };
  };
})();
