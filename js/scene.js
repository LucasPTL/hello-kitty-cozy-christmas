/* Cozy Christmas — the scene, drawn entirely as printable ASCII glyphs.
   All art is composed in a 160 x 54 cell grid. Cell aspect is 0.6. */
(function () {
  'use strict';
  const root = (window.ASCIICraft = window.ASCIICraft || {});
  const P = root.P;
  const color = root.color;
  const Grid = root.Grid;
  const D = root.draw;

  const W = 160;
  const H = 54;
  root.SCENE_W = W;
  root.SCENE_H = H;

  const TAU = Math.PI * 2;
  const clamp = D.clamp;
  const lerp = D.lerp;
  const smooth = D.smoothstep;
  const hash = D.hash2;

  /* ---------------- color helpers (quantized) ---------------- */

  const TONE_F = [0.42, 0.56, 0.7, 0.84, 0.96, 1.08, 1.2];
  const toneCache = new Map();
  const tintCache = new Map();

  function tone(hex, level) {
    const key = hex + '|' + level;
    let v = toneCache.get(key);
    if (v) return v;
    v = color.shade(hex, TONE_F[clamp(level, 0, TONE_F.length - 1)]);
    toneCache.set(key, v);
    return v;
  }

  function mixc(hex, target, amount) {
    const key = hex + '|' + target + '|' + amount;
    let v = tintCache.get(key);
    if (v) return v;
    v = color.tint(hex, target, amount);
    tintCache.set(key, v);
    return v;
  }

  function warm(hex, amount) { return mixc(hex, P.brickWarm, amount == null ? 0.18 : amount); }
  function cool(hex, amount) { return mixc(hex, P.night3, amount == null ? 0.16 : amount); }

  function pick(arr, x, y, seed) {
    return arr[Math.floor(hash(x, y, seed) * arr.length) % arr.length];
  }

  /** Stable tiny row stamper; spaces are transparent. */
  function stamp(g, rows, ox, oy, colorFn) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === ' ') continue;
        const out = typeof colorFn === 'function' ? colorFn(ch, ox + x, oy + y, x, y) : colorFn;
        if (!out) continue;
        if (Array.isArray(out)) g.put(ox + x, oy + y, ch, out[0], out[1] || 0);
        else g.put(ox + x, oy + y, ch, out, 0);
      }
    }
  }

  /* ---------------- room geometry ---------------- */

  const fireplace = {
    cx: 22.5,
    bodyX0: 3,
    bodyX1: 42,
    chimneyX0: 4,
    chimneyX1: 41,
    mantelY: 12,
    openY0: 20,
    openY1: 43
  };

  function openHalf(y) {
    if (y < fireplace.openY0 || y > fireplace.openY1) return -1;
    if (y < 27) {
      return 3.2 + 9.1 * Math.sin(((y - fireplace.openY0) / 7) * Math.PI * 0.5);
    }
    return 12.3;
  }

  function insideOpening(x, y) {
    const half = openHalf(y);
    return half >= 0 && Math.abs(x - fireplace.cx) <= half;
  }

  function insideMasonry(x, y) {
    if (y < 0 || y > 43) return false;
    if (y <= fireplace.mantelY) return x >= 4 && x <= 41;
    return x >= 3 && x <= 42;
  }

  const windowGeom = {
    x0: 118,
    x1: 153,
    y0: 0,
    y1: 22,
    cx: 135.5,
    panes: [
      { x0: 123, x1: 133, y0: 5, y1: 9 },
      { x0: 138, x1: 148, y0: 5, y1: 9 },
      { x0: 123, x1: 133, y0: 12, y1: 18 },
      { x0: 138, x1: 148, y0: 12, y1: 18 }
    ]
  };

  function windowTop(x) {
    const t = clamp(Math.abs(x - windowGeom.cx) / 14.5, 0, 1);
    return 2 + 6.2 * Math.pow(t, 1.7);
  }

  function insideWindowGlass(x, y) {
    if (x < 122 || x > 149 || y < 2 || y > 19) return false;
    if (y < windowTop(x) + 1.6) return false;
    if (x >= 134 && x <= 136) return false; // mullion
    if (y >= 10 && y <= 11) return false; // transom
    return true;
  }

  /* ---------------- backdrop ---------------- */

  function drawWall(g) {
    for (let y = 0; y <= 43; y++) {
      for (let x = 0; x < W; x++) {
        const v = y / 54;
        let base = mixc(P.wall, P.wallDeep, smooth(0.08, 0.72, v) * 0.62);
        const fireAmt = Math.pow(clamp(1 - Math.hypot((x - 24) / 42, (y - 37) / 34), 0, 1), 2.1);
        base = mixc(base, P.wallWarm, fireAmt * 0.42);
        const coolAmt = Math.pow(clamp(1 - Math.hypot((x - 136) / 26, (y - 10) / 24), 0, 1), 2.2);
        base = mixc(base, P.night3, coolAmt * 0.22);

        const h = hash(x, y, 17);
        if (h < 0.33) continue;
        let ch, lvl = 3;
        if (h < 0.58) { ch = '.'; lvl = 2; }
        else if (h < 0.8) { ch = ':'; lvl = 2; }
        else if (h < 0.93) { ch = ','; lvl = 1; }
        else { ch = "'"; lvl = 3; }

        // faint damask-ish wallpaper: tiny diamonds every 11 x 9 cells
        const mx = (x + 2) % 11;
        const my = (y + 1) % 9;
        if ((mx === 4 || mx === 6) && (my === 3 || my === 5)) {
          ch = mx === 4 ? '(' : ')';
          lvl = 2;
        } else if (mx === 5 && my === 4) {
          ch = 'o';
          lvl = 1;
        }
        g.put(x, y, ch, tone(base, lvl), 0);
      }
    }

    // baseboard
    for (let y = 41; y <= 43; y++) {
      for (let x = 0; x < W; x++) {
        const lit = x < 52 ? 1 : 0;
        let base = y === 41 ? tone(P.trim, 6) : y === 42 ? P.trim : P.trimDeep;
        if (lit) base = warm(base, 0.24);
        if (hash(x, y, 4) < 0.2) continue;
        const ch = y === 41 ? (hash(x, y, 5) < 0.5 ? '=' : '-') : (hash(x, y, 6) < 0.5 ? '.' : ':');
        g.put(x, y, ch, base, 0);
      }
    }
  }

  function drawFloor(g) {
    for (let y = 44; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let base = mixc(P.floor, P.floorDeep, smooth(44, 54, y) * 0.5);
        const fireAmt = Math.pow(clamp(1 - Math.hypot((x - 22) / 38, (y - 47) / 13), 0, 1), 1.8);
        base = mixc(base, P.floorHi, fireAmt * 0.34);
        const treeAmt = Math.pow(clamp(1 - Math.hypot((x - 135) / 35, (y - 47) / 11), 0, 1), 2);
        base = mixc(base, P.night3, treeAmt * 0.11);
        const h = hash(x, y, 22);
        if (h < 0.24) continue;
        let ch = '.';
        let lvl = 2;
        if (h < 0.5) { ch = '~'; lvl = 2; }
        else if (h < 0.72) { ch = '-'; lvl = 3; }
        else if (h < 0.9) { ch = ','; lvl = 1; }
        else { ch = "'"; lvl = 3; }
        if (y >= 45 && (y - 45) % 3 === 0 && h > 0.34) {
          ch = h < 0.5 ? '-' : '_';
          lvl = 3;
        }
        g.put(x, y, ch, tone(base, lvl), 0);
      }
    }
    // plank seams
    for (let y = 46; y < H; y += 3) {
      for (let x = 0; x < W; x += 1) {
        if (hash(x, y, 31) < 0.4) continue;
        g.put(x, y, '-', tone(P.floorLine, 3), 0);
      }
    }
    // reflected tree lights and hearth glow
    for (let i = 0; i < 24; i++) {
      const x = 108 + Math.floor(hash(i, 1, 91) * 47);
      const y = 48 + Math.floor(hash(i, 2, 91) * 5);
      const c = i % 3 === 0 ? P.red : i % 3 === 1 ? P.gold : P.rose;
      g.put(x, y, pick(['.', ',', '`'], x, y, 8), color.alpha(c, 0.5), 0);
    }
    for (let i = 0; i < 18; i++) {
      const x = 2 + Math.floor(hash(i, 3, 44) * 38);
      const y = 47 + Math.floor(hash(i, 4, 44) * 6);
      g.put(x, y, pick(['.', ',', '`'], x, y, 9), color.alpha(P.fireAmber, 0.35), 0);
    }
  }

  function drawWindow(g) {
    for (let y = 0; y <= 21; y++) {
      for (let x = 116; x <= 155; x++) {
        const glass = insideWindowGlass(x, y);
        if (glass) {
          // night sky
          const moonD = Math.hypot((x - 146) / 2.4, (y - 4.5) / 1.9);
          let base = mixc(P.night, P.night2, (y - 2) / 18);
          base = mixc(base, P.night3, Math.pow(clamp(1 - moonD / 6, 0, 1), 2) * 0.5);
          let ch = '.', lvl = 1;
          const h = hash(x, y, 52);
          if (h < 0.42) continue;
          if (h > 0.8) { ch = ':'; lvl = 2; }
          if (h > 0.96) { ch = "'"; lvl = 2; }
          if (y > 17) {
            ch = h > 0.55 ? '~' : '_';
            base = mixc(P.snow3, P.snow2, hash(x, y, 53) * 0.5);
            lvl = 2;
          }
          if (moonD < 1) {
            ch = pick(['@', '*', '+'], x, y, 54);
            base = y < 5 ? P.moonPale : P.moonlight;
            lvl = 4;
            if (moonD > 0.7) { ch = '#'; base = P.moon; lvl = 3; }
            if (hash(x, y, 55) < 0.22 && moonD < 0.7) { ch = '.'; base = P.ivory; }
            g.put(x, y, ch, tone(base, lvl), 1);
            continue;
          }
          // a couple of distant stars
          if (y < 8 && hash(x, y, 56) < 0.025) {
            g.put(x, y, '+', tone(P.moonPale, 4), 1);
            continue;
          }
          g.put(x, y, ch, tone(base, lvl), 0);
        }
      }
    }

    // window frame, arch and sill
    for (let y = 0; y <= 21; y++) {
      for (let x = 117; x <= 153; x++) {
        if (insideWindowGlass(x, y)) continue;
        const archTop = windowTop(x);
        const inOuter = x >= 118 && x <= 152 && y >= archTop - 0.5 && y <= 21;
        if (!inOuter) continue;
        // don't paint frame over wall far from the window
        if (x < 120 && y < 6) continue;
        const isSill = y >= 20;
        const isInnerEdge = (x === 121 || x === 122 || x === 149 || x === 150 || y === 19) && !isSill;
        let base = isSill ? P.wood : P.frame;
        base = y < 5 ? tone(base, 4) : base;
        if (x < 124 || (y < 8 && x < 133)) base = warm(base, 0.18);
        if (isSill) {
          g.put(x, y, hash(x, y, 61) < 0.55 ? '=' : '-', tone(base, 5), 0);
        } else {
          const ch = (y + x) % 7 === 0 ? '|' : hash(x, y, 62) < 0.6 ? '.' : ':';
          g.put(x, y, ch, tone(base, isInnerEdge ? 5 : 3), 0);
        }
      }
    }
    // mullions
    for (let y = 4; y <= 19; y++) {
      for (let x = 134; x <= 136; x++) {
        if (y < windowTop(x) + 1) continue;
        g.put(x, y, x === 135 && (y % 4 === 0) ? '+' : '|', tone(P.frame, 4), 0);
      }
    }
    for (let x = 123; x <= 148; x++) {
      for (let y = 10; y <= 11; y++) {
        g.put(x, y, y === 10 ? '=' : '-', tone(P.frame, 4), 0);
      }
    }
    // sill highlight / snow on sill
    for (let x = 118; x <= 152; x++) {
      g.put(x, 20, hash(x, 20, 63) < 0.4 ? '=' : '-', tone(P.frameHi, 4), 0);
      if (hash(x, 21, 64) < 0.35) g.put(x, 21, '.', P.snow3, 0);
    }
  }

  function drawFireplace(g, scene) {
    // fireplace mass with brick coursing
    for (let y = 0; y <= 43; y++) {
      for (let x = 2; x <= 43; x++) {
        if (!insideMasonry(x, y)) continue;
        if (insideOpening(x, y)) continue;
        const row = Math.floor(y / 3);
        const off = (row % 2) * 4;
        const bx = Math.floor((x + off) / 9);
        const lx = (x + off) % 9;
        const mortar = y % 3 === 0 || lx === 0;
        const warmth = Math.pow(clamp(1 - Math.hypot((x - 22) / 24, (y - 35) / 25), 0, 1), 1.7);
        const brickHex = pick([P.brickDeep, P.brick, P.brick2], bx, row, 71);
        let base = warm(brickHex, 0.18 + warmth * 0.34);
        if (y < 10) base = tone(base, 2);
        else if (y < 17) base = tone(base, 4);
        else base = tone(base, 3 + (hash(bx, row, 72) < 0.4 ? 1 : 0));
        if (mortar) {
          const ch = y % 3 === 0 ? (hash(x, y, 73) < 0.5 ? '-' : '_') : '|';
          g.put(x, y, ch, tone(P.mortar, 4 + (warmth > 0.4 ? 1 : 0)), 0);
        } else {
          const h = hash(x, y, 74);
          let ch;
          if (warmth > 0.58 && h > 0.78) { ch = '+'; }
          else if (h < 0.2) { ch = ':'; }
          else if (h < 0.55) { ch = '.'; }
          else if (h < 0.8) { ch = ','; }
          else { ch = '~'; }
          g.put(x, y, ch, base, warmth > 0.72 && ch === '+' ? 1 : 0);
        }
      }
    }

    // edge outlines
    for (let y = 0; y <= 43; y++) {
      if (insideOpening(3, y)) continue;
      if (y <= 12) {
        if (y === 0) {
          for (let x = 4; x <= 41; x++) g.put(x, 0, '_', P.mortar, 0);
        }
        g.put(4, y, '|', tone(P.brick, 6), 0);
        g.put(41, y, '|', tone(P.brickDeep, 3), 0);
      } else {
        g.put(3, y, '|', tone(P.brick, 5), 0);
        g.put(42, y, '|', tone(P.brickDeep, 3), 0);
      }
    }

    // stone border around the firebox
    for (let y = 17; y <= 44; y++) {
      const half = openHalf(y);
      if (half < 0) continue;
      const inner = half;
      const outer = half + 2.7;
      for (let x = Math.floor(fireplace.cx - outer); x <= Math.ceil(fireplace.cx + outer); x++) {
        const dist = Math.abs(x - fireplace.cx);
        if (dist <= inner || dist > outer) continue;
        if (!insideMasonry(x, y) && !(y > 43)) continue;
        const warmth = clamp(1 - Math.hypot((x - 22) / 22, (y - 36) / 22), 0, 1);
        const base = warmth > 0.4 ? mixc(P.stoneWarm, P.stoneHi, 0.35) : mixc(P.stone, P.stoneDeep, 0.35);
        let ch;
        if (dist > outer - 0.7) ch = '|';
        else if (y % 2 === 0 && hash(x, y, 81) < 0.35) ch = '_';
        else ch = hash(x, y, 82) < 0.55 ? ':' : '.';
        g.put(x, y, ch, tone(base, 3 + (hash(x, y, 83) < 0.5 ? 1 : 0)), warmth > 0.5 ? 1 : 0);
      }
    }
    // inner arch shadow
    for (let y = 18; y <= 44; y++) {
      const half = openHalf(y);
      if (half < 0) continue;
      for (let x = Math.floor(fireplace.cx - half) - 1; x <= Math.ceil(fireplace.cx + half); x++) {
        const dx = Math.abs(x - fireplace.cx);
        if (dx > half + 1) continue;
        if (dx <= half) continue;
        g.put(x, y, '|', P.mortar, 0);
      }
    }

    // dark interior (the dynamic fire layer repaints this each frame)
    for (let y = fireplace.openY0; y <= 43; y++) {
      const half = openHalf(y);
      for (let x = Math.floor(fireplace.cx - half); x <= Math.ceil(fireplace.cx + half); x++) {
        if (!insideOpening(x, y)) continue;
        const h = hash(x, y, 84);
        const base = y > 37 ? warm(P.soot2, 0.5) : P.soot;
        g.put(x, y, h < 0.45 ? '.' : h < 0.8 ? ':' : ',', tone(base, 2 + (y > 37 ? 1 : 0)), 0);
      }
    }

    // hearth stone
    for (let y = 43; y <= 47; y++) {
      for (let x = 0; x <= 48; x++) {
        let base = y === 43 ? P.stoneHi : y <= 45 ? P.stone : P.stoneDeep;
        const warmth = clamp(1 - Math.abs(x - 22) / 30, 0, 1);
        base = warm(base, warmth * 0.35);
        let ch;
        if (y === 43) ch = hash(x, y, 85) < 0.55 ? '=' : '-';
        else if (y === 47) ch = '_';
        else ch = hash(x, y, 86) < 0.5 ? '.' : ':';
        g.put(x, y, ch, tone(base, y === 43 ? 5 : 3), y === 43 && warmth > 0.4 ? 1 : 0);
      }
    }

    // wood mantel
    for (let y = 11; y <= 15; y++) {
      for (let x = 0; x <= 44; x++) {
        let ch, base;
        if (y === 11) {
          ch = hash(x, y, 91) < 0.55 ? '-' : '_';
          base = P.woodHot;
        } else if (y === 15) {
          ch = hash(x, y, 92) < 0.5 ? '_' : '.';
          base = P.woodDeep;
        } else {
          ch = pick(['=', '-', '.', ':', '~'], x, y, 93);
          base = tone(P.wood, 4 + (y === 12 ? 1 : 0));
          if (x < 22) base = warm(base, 0.22);
        }
        g.put(x, y, ch, base, 0);
      }
    }
    // carved ends
    g.put(0, 12, '/', P.woodHot, 0); g.put(1, 13, '|', P.woodHi, 0); g.put(0, 14, '\\', P.wood, 0);
    g.put(44, 12, '\\', P.woodHot, 0); g.put(43, 13, '|', P.woodHi, 0); g.put(44, 14, '/', P.wood, 0);

    drawStockings(g);
    drawMantelGarland(g, scene);
    drawCandles(g, scene);
  }

  function drawStockings(g) {
    function stocking(ox, flip) {
      const rows = [
        '  ____  ',
        ' /cccc\\ ',
        '|cccccc|',
        '|rrrrrr|',
        '|rrrrrr|',
        '|rrrrrr|',
        '|rrrrrr\\',
        '|rrrrrrr\\',
        ' \\rrrrrr|',
        '  \\_____/'
      ];
      for (let y = 0; y < rows.length; y++) {
        for (let x = 0; x < rows[y].length; x++) {
          const ch0 = rows[y][x];
          if (ch0 === ' ') continue;
          const px = flip ? ox + rows[y].length - 1 - x : ox + x;
          const py = 15 + y;
          let ch = ch0;
          let col;
          let glow = 0;
          if (ch0 === 'c') {
            ch = y === 1 ? '=' : (hash(px, py, 101) < 0.25 ? '+' : '=');
            col = y === 1 ? P.creamHi : P.cream;
          } else if (ch0 === 'r') {
            const fold = (px === (flip ? ox + 2 : ox + 6)) && y > 3;
            ch = fold ? ':' : (px === (flip ? ox + 7 : ox + 1) ? '+' : '#');
            col = fold ? P.redDeep : (px === (flip ? ox + 7 : ox + 1) ? P.redHi : P.red);
            if (y >= 8) col = P.redDeep;
          } else if (ch0 === '|' || ch0 === '\\' || ch0 === '/') {
            col = ch0 === '\\' ? P.redDeep : P.whiteWarm;
            if (y > 2) col = P.redDeep;
            ch = ch0;
          } else if (ch0 === '_') {
            col = P.whiteWarm;
            ch = '_';
          }
          g.put(px, py, ch, col, glow);
        }
      }
      // cuff highlight and tiny gold star
      const starX = flip ? ox + 2 : ox + 5;
      g.put(starX, 17, '*', P.goldLight, 1);
      g.put(starX + 1, 17, '+', P.goldPale, 1);
      g.put(starX - 1, 18, '.', P.gold, 0);
      // hanging loop
      g.put(flip ? ox + 4 : ox + 4, 14, '(', P.brassHi, 0);
      g.put(flip ? ox + 5 : ox + 5, 14, ')', P.brass, 0);
    }
    stocking(4, false);
    stocking(33, true);
  }

  function drawMantelGarland(g, scene) {
    // a generous pine swag across the shelf
    for (let x = 0; x <= 44; x++) {
      const t = x / 44;
      const yBase = 10.2 + Math.sin(t * Math.PI * 2.2) * 1.0 + (1 - Math.abs(t - 0.5) * 2) * 1.2;
      for (let k = 0; k < 3; k++) {
        const yy = Math.round(yBase + k * 0.7);
        const xx = x + Math.round(Math.sin(x * 0.8 + k) * 0.7);
        if (hash(xx, yy, 110 + k) < 0.33) continue;
        const deep = k === 0;
        const ch = pick(deep ? ['^', '*', '/', '\\', ';'] : ['^', '*', '+', '/', '\\'], xx, yy, 111 + k);
        let base = deep ? tone(P.pineDark, 3) : pick([P.pine, P.evergreen3, P.pineHi, P.evergreen4], xx, yy, 112);
        if (x < 15) base = warm(base, 0.14);
        g.put(xx, yy, ch, base, 0);
      }
    }
    // gold ribbon winding through
    for (let x = 3; x <= 42; x += 2) {
      const y = 11 - Math.round((Math.sin(x * 0.55) + 1) * 1.2);
      g.put(x, y, hash(x, y, 115) < 0.5 ? '~' : '-', tone(P.gold, 4), 0);
    }
    // berries and baubles
    for (let i = 0; i < 9; i++) {
      const x = 3 + Math.floor(hash(i, 1, 116) * 39);
      const y = 9 + Math.floor(hash(i, 2, 116) * 3);
      const gold = i % 3 === 0;
      g.put(x, y, gold ? '*' : 'o', gold ? P.goldLight : P.redHi, 1);
      if (gold) g.put(x + 1, y, '+', P.goldPale, 0);
    }
    // bows at the ends of the swag
    g.put(3, 9, '(', P.redDeep, 0); g.put(4, 9, '@', P.red, 0); g.put(5, 9, ')', P.redDeep, 0);
    g.put(39, 9, '(', P.redDeep, 0); g.put(40, 9, '@', P.red, 0); g.put(41, 9, ')', P.redDeep, 0);
  }

  function drawCandles(g, scene) {
    const candles = [
      { x: 15, h: 5 },
      { x: 21, h: 7 },
      { x: 28, h: 4 }
    ];
    scene.candleFlames = [];
    for (const c of candles) {
      const baseY = 11;
      const topY = baseY - c.h;
      // brass holder
      for (let x = c.x - 1; x <= c.x + 1; x++) {
        g.put(x, baseY + 1, x === c.x ? '^' : '_', P.brassHi, 0);
      }
      // wax
      for (let y = topY; y <= baseY; y++) {
        g.put(c.x, y, '|', y === topY ? P.creamHi : P.cream, 0);
        g.put(c.x + 1, y, '|', y === topY ? P.ivory : P.ivoryDeep, 0);
        if (y === topY) {
          g.put(c.x, y, '_', P.ivory, 0);
          g.put(c.x + 1, y, '_', P.ivory, 0);
        }
      }
      g.put(c.x, topY, '|', P.creamHi, 0); // wick
      scene.candleFlames.push({ x: c.x + 0.5, y: topY - 1, phase: c.x * 0.37 });
    }
  }

  /* ---------------- rug, mug, shadows ---------------- */

  function drawRug(g) {
    const cx = 79;
    const cy = 49.2;
    const rx = 28;
    const ry = 4.9;
    D.ellipse(g, cx, cy, rx, ry, (x, y, nx, ny, d) => {
      if (d > 1) return null;
      if (d > 0.955) {
        return [hash(x, y, 120) < 0.5 ? '=' : '-', P.goldDeep, 0];
      }
      if (d > 0.905) {
        const trim = (x + y) % 3 === 0;
        return [trim ? '*' : ':', x < cx ? P.gold : P.goldHi, 0];
      }
      if (d > 0.84) {
        return [hash(x, y, 121) < 0.55 ? '.' : ':', P.crimsonDeep, 0];
      }
      let base = mixc(P.crimson, P.redDeep, 0.4 + hash(x, y, 122) * 0.25);
      if (x < 60) base = warm(base, 0.16);
      const ch = hash(x, y, 123) < 0.45 ? '.' : hash(x, y, 124) < 0.7 ? ':' : '~';
      return [ch, base, 0];
    });
    for (let y = 45; y <= 53; y++) {
      for (const side of [0, 1]) {
        const x = side === 0 ? 50 : 107;
        if (Math.abs((y - 49.2) / 4.9) > 0.9) continue;
        if (hash(x, y, 126) < 0.55) g.put(x + side, y, side === 0 ? "'" : '`', P.ivoryDeep, 0);
      }
    }
  }

  function drawCharShadow(g) {
    D.ellipse(g, 79, 47.4, 21, 2.6, (x, y, nx, ny, d) => {
      if (d > 1) return null;
      if (d > 0.86) return ['.', P.shadow, 0];
      return [pick([':', '.', ','], x, y, 130), P.shadow, 0];
    });
    // soft tree shadow on floor (behind gifts)
    D.ellipse(g, 133, 47, 23, 3.3, (x, y, nx, ny, d) => {
      if (d > 1) return null;
      return [pick(['.', ':'], x, y, 131), P.shadow, 0];
    });
  }

  /* ---------------- background builder ---------------- */

  function buildBackground(scene) {
    const g = new Grid(W, H);
    drawWall(g);
    drawFloor(g);
    drawWindow(g);
    drawFireplace(g, scene);
    drawRug(g);
    drawCharShadow(g);

    // string light wire, hanging across the wall
    for (let x = 44; x <= 118; x++) {
      const t = (x - 44) / 74;
      const y = 3.6 + Math.sin(t * Math.PI) * 4.4;
      const yy = Math.round(y);
      if (hash(x, yy, 140) < 0.3) continue;
      g.put(x, yy, '~', tone(P.goldDeep, 4), 0);
      if (x % 7 === 0) g.put(x, yy + 1, '|', P.goldDeep, 0);
    }
    scene.bulbs = [];
    for (let x = 47; x <= 115; x += 6) {
      const t = (x - 44) / 74;
      const y = 3.6 + Math.sin(t * Math.PI) * 4.4 + 1.2;
      scene.bulbs.push({
        x: x + (hash(x, 1, 141) - 0.5) * 1.5,
        y: y,
        phase: hash(x, 2, 142) * Math.PI * 2,
        speed: 2 + Math.floor(hash(x, 3, 143) * 3),
        color: hash(x, 4, 144) < 0.65 ? 'warm' : 'rose'
      });
    }

    // a couple of tiny foreground details on the hearth
    for (let x = 2; x <= 6; x++) {
      g.put(x, 40, pick(['=', '-'], x, 40, 150), P.log2, 0);
      g.put(x, 41, pick(['.', ':'], x, 41, 151), P.logDark, 0);
    }

    return g;
  }

  /* ---------------- art modules: shared tools ---------------- */

  root.artTools = {
    P, color, Grid, D, W, H, TAU, clamp, lerp, smooth, hash,
    tone, mixc, warm, cool, pick, stamp
  };

  /* ---------------- fire layers ---------------- */

  function buildFireBg(scene) {
    const g = new Grid(W, H);
    for (let y = fireplace.openY0; y <= 43; y++) {
      const half = openHalf(y);
      for (let x = Math.floor(fireplace.cx - half); x <= Math.ceil(fireplace.cx + half); x++) {
        if (!insideOpening(x, y)) continue;
        const h = hash(x, y, 230);
        const warmth = clamp(1 - Math.hypot((x - 22.5) / 14, (y - 44) / 9), 0, 1);
        let base = mixc(P.soot, P.soot2, 0.35);
        base = mixc(base, P.emberDeep, warmth * 0.34);
        let ch = h < 0.4 ? '.' : h < 0.75 ? ':' : ',';
        // faint brickwork in the fireback
        if (y % 3 === 0 && h > 0.35) ch = '-';
        if ((x + (Math.floor(y / 3) % 2) * 3) % 7 === 0 && h > 0.5) ch = '|';
        if (y < 34) { base = P.soot; ch = h < 0.55 ? '.' : ':'; }
        g.put(x, y, ch, base, warmth > 0.72 && ch === '*' ? 1 : 0);
      }
    }
    return g;
  }

  function buildLogs(scene) {
    const g = new Grid(W, H);
    // ash shadow
    for (let x = 13; x <= 32; x++) {
      for (let y = 41; y <= 43; y++) {
        if (hash(x, y, 250) < 0.4) g.put(x, y, '.', P.soot2, 0);
      }
    }
    // back log
    for (let x = 13; x <= 28; x++) {
      const y = 39.2 + Math.sin((x - 13) * 0.3) * 0.7;
      for (let k = -1; k <= 1; k++) {
        const ch = k === 0 ? (hash(x, y, 251) < 0.4 ? '=' : '#') : (hash(x, y + k, 252) < 0.5 ? '~' : '-');
        g.put(x, y + k, ch, k === 0 ? P.log2 : P.log, 0);
      }
      if (hash(x, 39, 253) < 0.22) g.put(x, y, '*', P.logEmber, 1);
    }
    // front log, slightly lower and thicker
    for (let x = 16; x <= 31; x++) {
      const y = 41.0 + Math.sin((x - 16) * 0.35 + 1) * 0.5;
      for (let k = -1; k <= 2; k++) {
        let ch;
        let col;
        if (k === -1) { ch = hash(x, k, 254) < 0.5 ? '=' : '~'; col = P.logHi; }
        else if (k === 2) { ch = '_'; col = P.logDark; }
        else { ch = hash(x, y + k, 255) < 0.4 ? '#' : '-'; col = k === 0 ? P.log : P.log2; }
        g.put(x, y + k, ch, col, 0);
      }
      if (hash(x, 41, 256) < 0.18) {
        g.put(x, y, '*', P.logEmber, 1);
        g.put(x + 1, y - 1, '.', P.emberHot, 1);
      }
    }
    // ember bed
    for (let x = 14; x <= 31; x++) {
      const y = 43;
      if (hash(x, y, 257) < 0.55) {
        g.put(x, y, hash(x, y, 258) < 0.4 ? '*' : hash(x, y, 259) < 0.5 ? '.' : ',', hash(x, y, 260) < 0.5 ? P.emberHot : P.ember, 1);
      }
    }
    return g;
  }

  /* ---------------- art modules: shared tools ---------------- */

  root.artTools = {
    P, color, Grid, D, W, H, TAU, clamp, lerp, smooth, hash,
    tone, mixc, warm, cool, pick, stamp
  };

  /* ---------------- fire layers ---------------- */

  function buildFireBg(scene) {
    const g = new Grid(W, H);
    for (let y = fireplace.openY0; y <= 43; y++) {
      const half = openHalf(y);
      for (let x = Math.floor(fireplace.cx - half); x <= Math.ceil(fireplace.cx + half); x++) {
        if (!insideOpening(x, y)) continue;
        const h = hash(x, y, 230);
        const warmAmt = clamp(1 - Math.hypot((x - 22.5) / 15, (y - 42) / 20), 0, 1);
        let base = mixc(P.soot, P.soot2, warmAmt * 0.6);
        if (y < 26) base = P.soot;
        g.put(x, y, h < 0.4 ? '.' : h < 0.78 ? ':' : ',', base, 0);
      }
    }
    return g;
  }

  function buildLogs(scene) {
    const g = new Grid(W, H);
    // two crossed logs
    for (let x = 14; x <= 30; x++) {
      const y = 40 + Math.round(Math.sin((x - 14) * 0.38) * 1.1);
      for (let k = 0; k < 2; k++) {
        g.put(x, y + k, pick(['=', '~', '-', '#'], x, y + k, 240 + k), k === 0 ? P.log2 : P.log, 0);
      }
      if (hash(x, y, 241) < 0.22) g.put(x, y, 'o', P.logEmber, 1);
    }
    for (let x = 17; x <= 28; x++) {
      const y = 42 - Math.round(Math.sin((x - 17) * 0.5) * 1.3);
      g.put(x, y, pick(['=', '~', '#'], x, y, 242), P.logHi, 0);
    }
    // ember bed
    for (let x = 14; x <= 31; x++) {
      const y = 43;
      if (hash(x, y, 243) < 0.5) g.put(x, y, pick(['.', ',', '*'], x, y, 244), P.emberHot, 1);
    }
    return g;
  }

  /* ---------------- assembly ---------------- */

  root.buildScene = function () {
    const scene = {
      fireplace,
      windowGeom,
      insideOpening,
      insideWindowGlass,
      openHalf
    };
    scene.bg = buildBackground(scene);
    const treeArt = root.buildTreeArt ? root.buildTreeArt(scene, root.artTools) : {};
    scene.tree = treeArt.tree || new Grid(W, H);
    scene.gifts = treeArt.gifts || new Grid(W, H);
    scene.treeLights = treeArt.lights || [];
    scene.sparkles = treeArt.sparkles || [];
    const kittyArt = root.buildKittyArt ? root.buildKittyArt(scene, root.artTools) : {};
    scene.body = kittyArt.body || new Grid(W, H);
    scene.bouquet = kittyArt.bouquet || new Grid(W, H);
    scene.paws = kittyArt.paws || new Grid(W, H);
    scene.headOpen = kittyArt.headOpen || new Grid(W, H);
    scene.headBlink = kittyArt.headBlink || new Grid(W, H);
    scene.mistletoe = kittyArt.mistletoe || new Grid(W, H);
    scene.fireBg = buildFireBg(scene);
    scene.logs = buildLogs(scene);
    scene.bounds = {
      bg: [0, 0, W, H, 0],
      tree: [104, 0, 160, 49, 12],
      gifts: [105, 41, 160, 54, 12],
      body: [58, 29, 105, 49, 12],
      bouquet: [60, 30, 103, 53, 12],
      paws: [62, 30, 101, 49, 12],
      head: [57, 7, 106, 35, 12],
      mistletoe: [70, 0, 94, 14, 12],
      fireBg: [9, 19, 37, 45, 4],
      logs: [12, 37, 34, 44, 8]
    };
    return scene;
  };
})();
