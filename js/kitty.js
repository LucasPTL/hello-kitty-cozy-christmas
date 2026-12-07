/* Hello Kitty — compact ASCII hologram, cyber-Christmas edition. */
(function () {
  'use strict';
  const root = window.ASCIICraft;

  root.buildKittyArt = function (scene, T) {
    const { P, Grid, D, W, H, clamp, hash, mixc } = T;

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
          const p = paint(x, y, {
            rim: boundaryOf(x, y, test),
            nx: (x + 0.5 - cx) / rx,
            ny: (y + 0.5 - cy) / ry
          });
          if (p) g.put(x, y, p[0], p[1], p[2] || 0, p[3] || 0);
        }
      }
    }

    function fillPolyStyled(g, pts, paint) {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const x0 = Math.max(0, Math.floor(Math.min.apply(null, xs)) - 1);
      const x1 = Math.min(W - 1, Math.ceil(Math.max.apply(null, xs)) + 1);
      const y0 = Math.max(0, Math.floor(Math.min.apply(null, ys)) - 1);
      const y1 = Math.min(H - 1, Math.ceil(Math.max.apply(null, ys)) + 1);
      const test = (x, y) => inPoly(x, y, pts);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (!test(x, y)) continue;
          const p = paint(x, y, { rim: boundaryOf(x, y, test) });
          if (p) g.put(x, y, p[0], p[1], p[2] || 0, p[3] || 0);
        }
      }
    }

    /* ---------- head ---------- */

    const head = { cx: 80, cy: 23.5, rx: 13.2, ry: 6.8 };

    const ears = [
      [[65.2, 18.9], [66.5, 16.4], [68.0, 14.6], [69.2, 14.2], [70.3, 15.1], [71.4, 16.7], [73.2, 18.4]],
      [[94.8, 18.9], [93.5, 16.4], [92.0, 14.6], [90.8, 14.2], [89.7, 15.1], [88.6, 16.7], [86.8, 18.4]]
    ];

    const innerEars = [
      [[67.1, 17.5], [68.0, 15.8], [69.0, 15.1], [69.8, 16.0], [71.2, 17.5]],
      [[92.9, 17.5], [92.0, 15.8], [91.0, 15.1], [90.2, 16.0], [88.8, 17.5]]
    ];

    function headCell(x, y) {
      const nx = Math.abs((x + 0.5 - head.cx) / head.rx);
      const ny = Math.abs((y + 0.5 - head.cy) / head.ry);
      if (Math.pow(nx, 2.6) + Math.pow(ny, 2.6) <= 1) return true;
      return inPoly(x, y, ears[0]) || inPoly(x, y, ears[1]);
    }

    root.kittyHead = { head: head, ears: ears, innerEars: innerEars };

    function drawFaceFill(g) {
      const test = (x, y) => headCell(x, y);
      const x0 = Math.floor(head.cx - head.rx) - 1;
      const x1 = Math.ceil(head.cx + head.rx) + 1;
      const y0 = 12;
      const y1 = 31;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (!test(x, y)) continue;
          const rim = boundaryOf(x, y, test);
          const nx = (x + 0.5 - head.cx) / head.rx;
          const ny = (y + 0.5 - head.cy) / head.ry;
          const h = hash(x, y, 301);
          if (rim) {
            const edge = hash(x, y, 302);
            const ch = edge < 0.5 ? '#' : edge < 0.82 ? '%' : '+';
            const col = edge < 0.6 ? P.holoEdge : P.holoDeep;
            g.put(x, y, ch, col, 1, 1);
            continue;
          }
          // a clean, regular dot-matrix face: one glyph, three light bands
          const shade = ny * 0.75 + nx * 0.25;
          const ch = '@';
          let col = P.holo;
          if (shade < -0.18) col = P.holoHi;
          else if (shade > 0.48) col = P.holo2;
          g.put(x, y, ch, col, 0, 1);
        }
      }
      // inner ears: sparse rose dots, clearly part of the head
      for (const pts of innerEars) {
        fillPolyStyled(g, pts, (x, y, p) => {
          if (p.rim) return [':', P.holoDeep, 0];
          const hh = hash(x, y, 303);
          if (hh < 0.25) return null;
          return [hh < 0.7 ? '.' : ':', hh < 0.35 ? P.roseDeep : P.rose, 0];
        });
      }
    }

    function drawEyes(g, closed) {
      if (closed) {
        for (const ex of [74.5, 85.5]) {
          g.put(ex - 1, 22.1, '.', P.roseDeep, 0);
          g.put(ex, 22.6, '^', P.roseDeep, 0, 1);
          g.put(ex + 1, 22.1, '.', P.roseDeep, 0);
        }
        return;
      }
      for (const ex of [74, 86]) {
        for (let y = 21; y <= 23; y++) {
          for (let x = ex - 1; x <= ex + 1; x++) g.put(x, y, '@', P.eye, 0, 2);
        }
        g.put(ex - 1, 21, '+', P.eyeHi, 1);
        g.put(ex + 1, 22, '+', P.eyeHi, 0, 1);
        g.put(ex - 1, 20, "'", P.holoDeep, 0);
        g.put(ex + 1, 20, "'", P.holoDeep, 0);
      }
    }

    function drawNose(g) {
      g.put(80, 24.8, 'v', P.nose, 1);
      g.put(80, 25.5, '.', P.noseDeep, 0);
    }

    function drawMouth(g) {
      const smile = [
        [76.8, 26.2, '.'],
        [77.7, 26.7, '-'],
        [78.6, 27.0, '_'],
        [79.6, 27.2, '_'],
        [80.5, 27.2, '_'],
        [81.4, 27.0, '_'],
        [82.3, 26.7, '-'],
        [83.2, 26.2, '.']
      ];
      for (const pt of smile) g.put(pt[0], pt[1], pt[2], P.roseDeep, 0);
      g.put(79.6, 27.2, '_', P.pinkHi, 0);
      g.put(80.5, 27.2, '_', P.pinkHi, 0);
      g.put(81.4, 27.0, '_', P.roseHi, 0);
      g.put(80, 27.6, 'w', P.roseDeep, 0);
    }

    function drawWhiskers(g) {
      const lines = [
        [68.0, 23.5, 72.4, 24.1],
        [67.4, 25.1, 72.4, 25.1],
        [68.0, 26.7, 72.4, 26.2],
        [92.0, 23.5, 87.6, 24.1],
        [92.6, 25.1, 87.6, 25.1],
        [92.0, 26.7, 87.6, 26.2]
      ];
      for (const l of lines) {
        D.line(g, l[0], l[1], l[2], l[3], (x, y) => (hash(x, y, 305) < 0.45 ? '.' : '-'), P.holoDeep, 0);
      }
      for (const bx of [69.0, 91.0]) {
        g.put(bx, 25.7, ':', P.roseHi, 0);
        g.put(bx + 1, 25.7, ',', P.pink, 0);
        g.put(bx + 0.5, 26.3, '.', P.roseHi, 0);
      }
    }

    const bowRows = [
      '   .---.   .---.   ',
      '  /#####\ /#####\  ',
      ' |######| |######| ',
      '  \#####/ \#####/  ',
      "   '---'   '---'   "
    ];

    function drawBow(g) {
      const ox = 85;
      const oy = 11;
      for (let y = 0; y < bowRows.length; y++) {
        for (let x = 0; x < bowRows[y].length; x++) {
          const ch = bowRows[y][x];
          if (ch === ' ') continue;
          if (ch === '#') {
            const h = hash(ox + x, oy + y, 306);
            g.put(ox + x, oy + y, h < 0.22 ? '*' : h < 0.5 ? '&' : '%', h < 0.2 ? P.pinkHi : P.pink, 0);
          } else {
            g.put(ox + x, oy + y, ch, P.roseDeep, 0, 1);
          }
        }
      }
      // knot in the gap
      for (let y = 13; y <= 15; y++) {
        for (let x = 93; x <= 95; x++) {
          const edge = x === 93 || x === 95 || y === 13 || y === 15;
          g.put(x, y, edge ? '#' : '@', edge ? P.roseDeep : P.holoHi, edge ? 0 : 1);
        }
      }
      g.put(94, 14, '+', P.white, 1);
      // tails
      const tails = [
        [[94.4, 15.0], [95.8, 15.4], [97.7, 20.3], [96.4, 20.9], [96.6, 17.8], [94.8, 16.5]],
        [[93.2, 15.1], [94.1, 15.5], [94.8, 19.4], [93.5, 20.0], [93.6, 17.5], [92.6, 16.4]]
      ];
      for (const tail of tails) {
        fillPolyStyled(g, tail, (x, y, p) => {
          if (p.rim) return [':', P.roseDeep, 0];
          return [hash(x, y, 307) < 0.3 ? '&' : '@', hash(x, y, 308) < 0.45 ? P.pink : P.rose, 0];
        });
      }
    }

    function buildHead(closed) {
      const g = new Grid(W, H);
      drawFaceFill(g);
      drawEyes(g);
      drawNose(g);
      drawMouth(g);
      drawWhiskers(g);
      drawBow(g);
      return g;
    }

    /* ---------- body ---------- */

    const dressPoly = [
      [73.0, 29.0], [87.0, 29.0], [89.6, 33.4], [92.4, 40.7],
      [89.0, 41.7], [71.0, 41.7], [67.6, 40.7], [70.4, 33.4]
    ];

    function buildBody() {
      const g = new Grid(W, H);

      // tail (behind the dress)
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const x = 91.8 + t * 5.2;
        const y = 38.3 + Math.sin(t * Math.PI) * 2.2;
        g.put(x, y, i < 6 ? '~' : 'o', i % 3 ? P.creamHi : P.cream, 0);
      }
      g.put(97.0, 38.8, '.', P.ivoryDeep, 0);

      // dress
      fillPolyStyled(g, dressPoly, (x, y, p) => {
        if (p.rim) return [':', P.roseDeep, 0];
        const left = x < 80 ? 0.16 : 0;
        let base = mixc(P.red, P.redHi, 0.16 + left);
        if (y > 37) base = mixc(base, P.crimsonDeep, 0.28);
        const fold = Math.abs(x - 75.5) < 0.55 || Math.abs(x - 85.0) < 0.55;
        if (fold && y > 33) return [':', P.crimsonDeep, 0];
        if (x < 72 && y < 37) return ['+', P.redHi, 0];
        return ['@', base, 0, 1];
      });

      // cream hem
      for (let x = 69; x <= 92; x++) {
        g.put(x, 40.4, '=', P.creamHi, 0, 1);
        g.put(x, 41.0, '-', P.cream, 0);
        g.put(x, 41.5, ':', P.ivoryDeep, 0);
      }

      // Peter-pan collar
      fillEllipseStyled(g, 76.7, 30.3, 3.2, 1.0, (x, y, p) => {
        if (p.rim) return [':', P.ivoryDeep, 0];
        return [p.ny < -0.2 ? '+' : '=', p.ny < -0.2 ? P.holoHi : P.cream, 0, 1];
      });
      fillEllipseStyled(g, 83.3, 30.3, 3.2, 1.0, (x, y, p) => {
        if (p.rim) return [':', P.ivoryDeep, 0];
        return [p.ny < -0.2 ? '+' : '=', p.ny < -0.2 ? P.holoHi : P.cream, 0, 1];
      });

      // short puffed sleeves
      for (const side of [-1, 1]) {
        fillEllipseStyled(g, 80 + side * 10.5, 31.4, 2.1, 1.65, (x, y, p) => {
          if (p.rim) return [':', P.roseDeep, 0];
          return [p.ny < -0.2 ? '+' : '@', p.ny < -0.2 ? P.redHi : P.redDeep, 0, 1];
        });
      }

      // left arm goes to the bouquet; right paw rests on the dress
      D.bezier(g, 71.5, 31.8, 73.6, 35.0, 75.4, 38.6, (x, y) => '|', P.redDeep, 0, 408);
      D.line(g, 75.4, 38.6, 76.0, 39.4, ':', P.crimsonDeep, 0);
      D.bezier(g, 88.5, 31.8, 87.0, 35.2, 86.0, 39.3, (x, y) => '|', P.redDeep, 0, 409);
      D.line(g, 86.0, 39.3, 85.6, 40.0, ':', P.crimsonDeep, 0);

      // feet
      for (const side of [-1, 1]) {
        fillEllipseStyled(g, 80 + side * 6.0, 42.4, 1.55, 0.85, (x, y, p) => {
          if (p.rim) return [':', P.ivoryDeep, 0];
          return [p.ny < -0.2 ? '+' : '=', p.ny < -0.2 ? P.holoHi : P.cream, 0, 1];
        });
        g.put(80 + side * 6.0, 42.5, '.', P.blush, 0);
      }

      return g;
    }

    /* ---------- bouquet ---------- */

    const flowerRows = [
      '  .---.  ',
      ' /#####\\ ',
      '|###o###|',
      ' \\#####/ ',
      "  '---'  "
    ];

    function stampFlower(g, ox, oy, fill, fillHi, outline, center) {
      for (let y = 0; y < flowerRows.length; y++) {
        for (let x = 0; x < flowerRows[y].length; x++) {
          const ch = flowerRows[y][x];
          if (ch === ' ') continue;
          if (ch === '#') {
            const h = hash(ox + x, oy + y, 321);
            g.put(ox + x, oy + y, h < 0.35 ? '+' : '#', h < 0.22 ? fillHi : fill, 0);
          } else if (ch === 'o') {
            g.put(ox + x, oy + y, 'o', center, 1);
          } else {
            g.put(ox + x, oy + y, ch, outline, 0);
          }
        }
      }
    }

    function buildBouquet() {
      const g = new Grid(W, H);

      // stems
      for (const st of [[80, 39.0, 71.5, 36.0], [80, 39.0, 80, 33.0], [80, 39.0, 88.5, 36.0]]) {
        D.line(g, st[0], st[1], st[2], st[3], '|', P.stem, 0);
      }

      // leaves
      for (const l of [[67.2, 36.8, -2.1, 4.0, 0.9], [65.8, 39.2, -2.5, 3.4, 0.8],
                       [92.8, 36.8, -1.0, 4.0, 0.9], [94.2, 39.2, -0.6, 3.4, 0.8]]) {
        const cx = l[0];
        const cy = l[1];
        const ca = Math.cos(l[2]);
        const sa = Math.sin(l[2]);
        const tx = cx + ca * l[3];
        const ty = cy + sa * l[3];
        const nx = -sa;
        const ny = ca;
        const mx = cx + ca * l[3] * 0.5;
        const my = cy + sa * l[3] * 0.5;
        const pts = [[cx, cy], [mx + nx * l[4], my + ny * l[4]], [tx, ty], [mx - nx * l[4], my - ny * l[4]]];
        fillPolyStyled(g, pts, (x, y, p) => {
          if (p.rim) return [':', P.leafDeep, 0];
          const h = hash(x, y, 322);
          if (h < 0.22) return null;
          return [h < 0.6 ? ';' : '~', h < 0.5 ? P.leaf : P.leafHi, 0];
        });
        D.line(g, cx, cy, tx, ty, '-', P.stemHi, 0);
      }

      // paper wrap
      const wrap = [[73.8, 38.3], [86.2, 38.3], [83.8, 43.0], [76.2, 43.0]];
      fillPolyStyled(g, wrap, (x, y, p) => {
        if (p.rim) return [':', P.ivoryDeep, 0];
        const fold = Math.abs(x - 80) < 0.55 || Math.abs(x - 77.2) < 0.55;
        if (fold) return ['/', P.ivoryDeep, 0];
        return ['=', x < 80 ? P.creamHi : P.cream, 0, 1];
      });

      // three flowers, center high
      stampFlower(g, 67, 34.5, P.roseHi, P.pinkHi, P.roseDeep, P.gold);
      stampFlower(g, 84, 34.5, P.pink, P.pinkHi, P.crimsonDeep, P.goldHi);
      stampFlower(g, 76, 31.5, P.red, P.redHi, P.holoHi, P.goldPale);

      // red berries
      for (const b of [[69.5, 38.8], [90.5, 38.8], [80.5, 30.9]]) {
        g.put(b[0], b[1], 'o', P.redHi, 1);
        g.put(b[0] + 0.7, b[1] + 0.5, '.', P.crimsonDeep, 0);
      }

      // ribbon on the wrap
      for (const side of [-1, 1]) {
        g.put(80 + side * 1.7, 41.0, '%', side < 0 ? P.roseHi : P.pink, 0);
        g.put(80 + side * 2.5, 41.0, '.', P.roseDeep, 0);
      }
      g.put(80, 40.8, '@', P.holoHi, 1);
      g.put(80, 41.8, ':', P.roseDeep, 0);
      g.put(80, 42.4, '|', P.rose, 0);

      return g;
    }

    function buildPaws() {
      const g = new Grid(W, H);

      // cream cuffs
      fillEllipseStyled(g, 76.2, 38.5, 1.35, 0.9, (x, y, p) => {
        if (p.rim) return [':', P.ivoryDeep, 0];
        return ['=', p.ny < -0.2 ? P.holoHi : P.cream, 0, 1];
      });
      fillEllipseStyled(g, 86.0, 39.2, 1.3, 0.85, (x, y, p) => {
        if (p.rim) return [':', P.ivoryDeep, 0];
        return ['=', p.ny < -0.2 ? P.holoHi : P.cream, 0, 1];
      });

      // the left paw holds the wrap; the right paw rests on the dress
      fillEllipseStyled(g, 76.2, 39.7, 1.45, 1.0, (x, y, p) => {
        if (p.rim) return [':', P.holoDeep, 0];
        return [p.ny < -0.2 ? '+' : '@', p.ny < -0.2 ? P.holoHi : P.creamHi, 0, 1];
      });
      g.put(76.2, 40.0, '.', P.blush, 0);
      g.put(75.8, 39.4, '+', P.white, 1);
      fillEllipseStyled(g, 86.0, 40.3, 1.4, 0.95, (x, y, p) => {
        if (p.rim) return [':', P.holoDeep, 0];
        return [p.ny < -0.2 ? '+' : '@', p.ny < -0.2 ? P.holoHi : P.creamHi, 0, 1];
      });
      g.put(86.0, 40.6, '.', P.blush, 0);
      g.put(85.6, 39.9, '+', P.white, 1);

      return g;
    }

    function buildMistletoe() {
      const g = new Grid(W, H);
      const cx = 80;
      const cy = 5.3;
      for (const a of [-2.4, -1.9, -1.2, -0.7, -0.15, 0.4]) {
        const bx = cx + Math.cos(a) * 3.6;
        const by = cy + Math.sin(a) * 1.7;
        g.put(bx, by, '~', P.leaf, 0);
        g.put(bx + 0.7, by + 0.4, ';', P.leafHi, 0);
      }
      for (const b of [[77.0, 5.6], [79.4, 4.2], [82.2, 5.3], [84.2, 4.4]]) {
        g.put(b[0], b[1], 'o', P.creamHi, 1);
        g.put(b[0] + 0.5, b[1] + 0.4, '.', P.holoDeep, 0);
      }
      g.put(80, 2.0, '*', P.goldLight, 1);
      return g;
    }

    function shiftX(grid, dx) {
      const out = new Grid(W, H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (!grid.ch[i]) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= W) continue;
          const j = y * W + nx;
          out.ch[j] = grid.ch[i];
          out.col[j] = grid.col[i];
          out.glow[j] = grid.glow[i];
          out.wt[j] = grid.wt[i];
        }
      }
      return out;
    }

    return {
      body: buildBody(),
      bouquet: shiftX(buildBouquet(), -12),
      paws: buildPaws(),
      headOpen: buildHead(false),
      headBlink: buildHead(true),
      mistletoe: buildMistletoe()
    };
  };
})();
