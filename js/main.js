/* Cozy Christmas — clock, fire, snowfall, lights and controls. */
(function () {
  'use strict';
  const root = window.ASCIICraft;
  const P = root.P;
  const color = root.color;
  const R = root.R;
  const TAU = Math.PI * 2;
  const LOOP = 11;

  const canvas = document.getElementById('scene');
  const stageInner = canvas.parentElement;
  const loading = document.getElementById('loading');
  const toggleBtn = document.getElementById('toggle');
  const fullBtn = document.getElementById('fullscreen');
  const stateEl = document.getElementById('state');
  const stateLabel = document.getElementById('state-label');
  const liveEl = document.getElementById('live');
  const debugEl = document.getElementById('debug');
  const dbgFps = document.getElementById('dbg-fps');
  const dbgMs = document.getElementById('dbg-ms');
  const dbgCells = document.getElementById('dbg-cells');

  let scene = null;
  let layers = null;
  let veil = null;
  let raf = 0;
  let resizeTimer = 0;
  let last = 0;
  let frameSamples = [];
  let metricsClock = 0;
  let forcedStatic = false;
  let snow = [];
  let dust = [];
  let embers = [];
  let cellCount = 0;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    playing: true,
    time: 0,
    userStarted: false,
    debug: false,
    renders: 0,
    fps: 0,
    lastFrameMs: 0
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------------- deterministic helpers ---------------- */

  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695040) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function pulseAt(phase, center, width) {
    let d = Math.abs(phase - center);
    d = Math.min(d, 1 - d);
    return Math.exp(-(d * d) / (2 * width * width));
  }

  function blink(phase) {
    return Math.max(
      pulseAt(phase, 0.265, 0.0115),
      pulseAt(phase, 0.695, 0.0105)
    ) > 0.52;
  }

  /* ---------------- scene prep ---------------- */

  function countCells() {
    let n = 0;
    const grids = [scene.bg, scene.tree, scene.gifts, scene.body, scene.bouquet,
      scene.paws, scene.headOpen, scene.mistletoe, scene.fireBg, scene.logs];
    for (const g of grids) {
      for (let i = 0; i < g.ch.length; i++) if (g.ch[i]) n++;
    }
    return n;
  }

  function prepareParticles() {
    snow = [];
    const panes = scene.windowGeom.panes;
    for (let p = 0; p < panes.length; p++) {
      const pane = panes[p];
      const count = 5;
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        snow.push({
          pane,
          x0: pane.x0 + 0.8 + hash2(i, p, 301) * (pane.x1 - pane.x0 - 1.6),
          phase: hash2(i, p, 302),
          speed: 1 + (hash2(i, p, 303) < 0.34 ? 1 : 0),
          drift: 0.5 + hash2(i, p, 304) * 1.3,
          sway: 0.4 + hash2(i, p, 305) * 1.3,
          bright: hash2(i, p, 306)
        });
      }
    }

    dust = [];
    for (let i = 0; i < 20; i++) {
      const zone = i % 5;
      let x, y;
      if (zone === 0) { x = 18 + hash2(i, 1, 401) * 30; y = 18 + hash2(i, 2, 401) * 25; }
      else if (zone === 1) { x = 108 + hash2(i, 1, 402) * 46; y = 15 + hash2(i, 2, 402) * 26; }
      else if (zone === 2) { x = 48 + hash2(i, 1, 403) * 52; y = 2 + hash2(i, 2, 403) * 10; }
      else if (zone === 3) { x = 4 + hash2(i, 1, 404) * 40; y = 28 + hash2(i, 2, 404) * 18; }
      else { x = 96 + hash2(i, 1, 405) * 22; y = 22 + hash2(i, 2, 405) * 22; }
      dust.push({
        x, y,
        phase: hash2(i, 3, 406) * TAU,
        speed: 1 + Math.floor(hash2(i, 4, 406) * 2),
        ampX: 1 + hash2(i, 5, 406) * 2.4,
        ampY: 0.6 + hash2(i, 6, 406) * 1.5,
        warm: hash2(i, 7, 406) < 0.62
      });
    }

    embers = [];
    for (let i = 0; i < 18; i++) {
      embers.push({
        phase: hash2(i, 8, 407),
        cycles: 1 + Math.floor(hash2(i, 9, 407) * 2),
        x0: 16 + hash2(i, 10, 407) * 13,
        rise: 9 + hash2(i, 11, 407) * 12,
        drift: (hash2(i, 12, 407) - 0.5) * 6,
        size: hash2(i, 13, 407) > 0.66 ? 2 : 1,
        bright: hash2(i, 14, 407)
      });
    }
  }

  function buildLayers() {
    const b = scene.bounds;
    layers = {
      bg: R.bake(scene.bg, b.bg[0], b.bg[1], b.bg[2], b.bg[3], b.bg[4]),
      tree: R.bake(scene.tree, b.tree[0], b.tree[1], b.tree[2], b.tree[3], b.tree[4]),
      gifts: R.bake(scene.gifts, b.gifts[0], b.gifts[1], b.gifts[2], b.gifts[3], b.gifts[4]),
      body: R.bake(scene.body, b.body[0], b.body[1], b.body[2], b.body[3], b.body[4]),
      bouquet: R.bake(scene.bouquet, b.bouquet[0], b.bouquet[1], b.bouquet[2], b.bouquet[3], b.bouquet[4]),
      paws: R.bake(scene.paws, b.paws[0], b.paws[1], b.paws[2], b.paws[3], b.paws[4]),
      headOpen: R.bake(scene.headOpen, b.head[0], b.head[1], b.head[2], b.head[3], b.head[4]),
      headBlink: R.bake(scene.headBlink, b.head[0], b.head[1], b.head[2], b.head[3], b.head[4]),
      mistletoe: R.bake(scene.mistletoe, b.mistletoe[0], b.mistletoe[1], b.mistletoe[2], b.mistletoe[3], b.mistletoe[4]),
      fireBg: R.bake(scene.fireBg, b.fireBg[0], b.fireBg[1], b.fireBg[2], b.fireBg[3], b.fireBg[4]),
      logs: R.bake(scene.logs, b.logs[0], b.logs[1], b.logs[2], b.logs[3], b.logs[4])
    };
    veil = R.makeVeil();
  }

  /* ---------------- drawing primitives ---------------- */

  function blitCell(ch, hex, col, row, glow) {
    if (col < 0 || row < 0 || col >= root.SCENE_W || row >= root.SCENE_H) return;
    R.blit(R.ctx, ch, hex, R.cellX(col), R.cellY(row), glow || 0);
  }

  function blitCenter(ch, hex, cx, cy, glow) {
    // cx/cy are fractional cell coordinates, treated as the glyph centre
    const px = R.ox + (cx + 0.5) * R.cellW - R.cellW / 2;
    const py = R.oy + (cy + 0.5) * R.cellH - R.cellH / 2;
    R.blit(R.ctx, ch, hex, px, py, glow || 0);
  }

  /* ---------------- fire ---------------- */

  function drawFire(phase) {
    if (!layers) return;
    const a = phase * TAU;
    R.drawLayer(R.ctx, layers.fireBg);
    const openY0 = scene.fireplace.openY0;
    const openY1 = scene.fireplace.openY1;
    const baseY = 42.4;
    const cx = scene.fireplace.cx;

    const tongues = [
      { x: 14.6, h: 11.0, w: 3.6, ph: 1.2, sp: 3, amp: 1.4 },
      { x: 17.2, h: 15.0, w: 3.9, ph: 0.4, sp: 4, amp: 1.6 },
      { x: 19.6, h: 19.0, w: 4.0, ph: 2.2, sp: 5, amp: 1.9 },
      { x: 22.5, h: 22.0, w: 4.5, ph: 4.4, sp: 4, amp: 2.2 },
      { x: 25.4, h: 18.5, w: 3.9, ph: 1.3, sp: 4, amp: 1.9 },
      { x: 27.9, h: 14.5, w: 4.0, ph: 3.2, sp: 5, amp: 1.6 },
      { x: 30.4, h: 10.5, w: 3.7, ph: 0.8, sp: 3, amp: 1.3 },
      { x: 20.8, h: 13.0, w: 3.0, ph: 5.1, sp: 6, amp: 1.6 },
      { x: 24.4, h: 14.5, w: 3.1, ph: 2.7, sp: 5, amp: 1.6 },
      { x: 22.5, h: 8.0, w: 9.2, ph: 0.8, sp: 3, amp: 0.8 }
    ];

    for (let row = openY0; row <= openY1; row++) {
      for (let col = 9; col <= 36; col++) {
        if (!scene.insideOpening(col, row)) continue;
        let best = 0;
        let uBest = 1;
        for (let i = 0; i < tongues.length; i++) {
          const t = tongues[i];
          const h = t.h * (0.88 + 0.12 * Math.sin(a * t.sp + t.ph));
          const u = (baseY - row) / h;
          if (u < 0 || u > 1.02) continue;
          const swing = Math.sin(a * 2 + t.ph + u * 4.5) * t.amp * u
            + Math.sin(a * (t.sp + 3) + t.ph * 2 + u * 6.2) * 0.6 * u;
          const center = t.x + swing;
          const half = t.w * (1 - Math.pow(clamp(u, 0, 1), 1.35)) + 0.55;
          const d = Math.abs(col - center) / half;
          if (d >= 1) continue;
          const v = (1 - d) * (1 - u * 0.35);
          if (v > best) { best = v; uBest = u; }
        }
        // a smaller coal bed
        if (row >= 38) {
          const bed = Math.max(0, 1 - Math.hypot((col - cx) / 11.5, (row - 41.4) / 2.8)) * 0.94;
          if (bed > best) { best = bed; uBest = 0.24; }
        }
        if (best <= 0) continue;
        const n = Math.sin(col * 0.7 + a * 5 + row * 0.4) * 0.5
          + Math.sin(col * 0.29 - a * 7 + row * 0.9) * 0.5;
        best += n * 0.055;
        if (best < 0.16) continue;
        if (uBest > 0.55 && hash2(col, row, 333) < 0.1) continue;
        if (uBest > 0.82 && hash2(col, row, 334) < 0.22) continue;
        if (uBest > 0.92) continue;

        let ch, hex, glow;
        if (uBest < 0.13) { ch = hash2(col, row, 340) < 0.5 ? '#' : 'X'; hex = P.fireWhite; glow = 2; }
        else if (uBest < 0.3) { ch = hash2(col, row, 341) < 0.5 ? 'x' : '+'; hex = P.firePale; glow = 2; }
        else if (uBest < 0.42) { ch = hash2(col, row, 342) < 0.5 ? '*' : '^'; hex = P.fireGold; glow = 1; }
        else if (uBest < 0.6) { ch = hash2(col, row, 345) < 0.5 ? '*' : '^'; hex = P.fireAmber; glow = 1; }
        else if (uBest < 0.74) { ch = best > 0.45 ? '^' : ';'; hex = best > 0.45 ? P.fireOrange : P.fireOrange; glow = best > 0.45 ? 1 : 0; }
        else if (uBest < 0.84) { ch = ':'; hex = P.fireRed; glow = 0; }
        else if (uBest < 0.9) { ch = ';'; hex = P.fireRed; glow = 0; }
        else { ch = hash2(col, row, 343) < 0.5 ? ',' : '.'; hex = P.ember; glow = 0; }
        if (uBest > 0.86 && hash2(col, row, 344) < 0.45) ch = '.';
        blitCell(ch, hex, col, row, glow);
      }
    }

    R.drawLayer(R.ctx, layers.logs);

    // embers
    for (const e of embers) {
      const p = (phase * e.cycles + e.phase) % 1;
      const y = baseY - p * e.rise;
      const x = e.x0 + Math.sin(p * TAU + e.phase * 9) * e.drift * p;
      const col = Math.round(x);
      const row = Math.round(y);
      if (!scene.insideOpening(col, row)) continue;
      if (row > 37) continue;
      const ch = p < 0.22 ? '*' : p < 0.58 ? '.' : p < 0.82 ? '`' : '.';
      const hex = p < 0.3 ? P.fireGold : p < 0.65 ? P.fireOrange : P.ember;
      if (p > 0.05) blitCell(ch, hex, col, row, p < 0.5 ? 1 : 0);
    }

    // embers resting on the logs
    for (let i = 0; i < 6; i++) {
      const col = 14 + Math.floor(hash2(i, 0, 441) * 18);
      const row = 38 + Math.floor(hash2(i, 1, 441) * 4);
      const tw = 0.5 + 0.5 * Math.sin(a * (5 + i) + i * 1.7);
      if (tw > 0.5) blitCell(tw > 0.82 ? '*' : '.', tw > 0.82 ? P.fireGold : P.emberHot, col, row, tw > 0.82 ? 1 : 0);
    }
  }

  function drawHeadGlow(ctx, dx, dy) {
    const geo = root.kittyHead;
    if (!geo) return;
    const h = geo.head;
    const cx = R.ox + h.cx * R.cellW + dx;
    const cy = R.oy + h.cy * R.cellH + dy;

    // a breath of warm light around the head
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const halo = ctx.createRadialGradient(cx, cy, R.cellW * 6, cx, cy, R.cellW * 19);
    halo.addColorStop(0, 'rgba(255,236,214,0.065)');
    halo.addColorStop(1, 'rgba(255,200,170,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - R.cellW * 19, cy - R.cellH * 26, R.cellW * 38, R.cellH * 52);
    ctx.restore();

    // the face itself is a soft cream light, clipped exactly to the head + ears
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, h.rx * R.cellW, h.ry * R.cellH, 0, 0, TAU);
    for (const ear of geo.ears) {
      ctx.moveTo(R.ox + ear[0][0] * R.cellW + dx, R.oy + ear[0][1] * R.cellH + dy);
      for (let i = 1; i < ear.length; i++) {
        ctx.lineTo(R.ox + ear[i][0] * R.cellW + dx, R.oy + ear[i][1] * R.cellH + dy);
      }
      ctx.closePath();
    }
    ctx.clip();
    const light = ctx.createRadialGradient(
      cx - R.cellW * 3.2, cy - R.cellH * 2.2, R.cellH * 1.4,
      cx, cy, R.cellW * 18
    );
    light.addColorStop(0, 'rgba(255,250,240,0.99)');
    light.addColorStop(0.5, 'rgba(255,242,227,0.95)');
    light.addColorStop(0.8, 'rgba(252,228,211,0.86)');
    light.addColorStop(1, 'rgba(240,205,191,0.76)');
    ctx.fillStyle = light;
    ctx.fillRect(R.ox + 60 * R.cellW + dx, R.oy + 9 * R.cellH + dy, 40 * R.cellW, 26 * R.cellH);
    ctx.restore();
  }

  /* ---------------- snow ---------------- */

  function drawSnow(phase) {
    for (const f of snow) {
      let p = (phase * f.speed + f.phase) % 1;
      const pane = f.pane;
      const row = pane.y0 + p * (pane.y1 - pane.y0);
      const x = f.x0 + Math.sin(p * TAU + f.phase * 7) * f.sway;
      const col = Math.round(x);
      const r = Math.round(row);
      if (!scene.insideWindowGlass(col, r)) continue;
      const ch = f.bright > 0.8 ? '+' : f.bright > 0.5 ? '.' : "'";
      const hex = f.bright > 0.7 ? P.snow : f.bright > 0.32 ? P.snow2 : P.snow3;
      blitCell(ch, hex, col, r, f.bright > 0.8 ? 1 : 0);
    }
  }

  /* ---------------- tree lights and star ---------------- */

  const warmLight = [P.goldDeep, P.gold, P.goldHi, P.goldPale];
  const roseLight = [P.roseDeep, P.rose, P.roseHi, P.pinkPale];

  function drawTreeLights(phase) {
    const a = phase * TAU;
    const lights = scene.treeLights || [];
    for (const l of lights) {
      const wave = 0.5 + 0.5 * Math.sin(a * l.speed + l.phase);
      const level = Math.min(3, Math.floor(wave * 4.2));
      if (level <= 0) {
        blitCell('o', P.goldDeep, l.x, l.y, 0);
        continue;
      }
      const pal = l.color === 'rose' ? roseLight : l.color === 'cool' ? [P.night3, P.snow2, P.snow, P.moonPale] : warmLight;
      const ch = level >= 3 ? '+' : level === 2 ? '*' : 'o';
      blitCell(ch, pal[level], l.x, l.y, level >= 2 ? 1 : 0);
      if (level === 3 && l.big) {
        blitCell('.', pal[1], l.x + 1, l.y, 0);
      }
    }
    // a few ornament sparkles
    for (const s of scene.sparkles || []) {
      const wave = 0.5 + 0.5 * Math.sin(a * 3 + s.phase);
      if (wave > 0.58) {
        blitCell('+', wave > 0.82 ? P.goldPale : P.goldHi, s.x, s.y, 1);
      }
    }
  }

  function drawStar(phase) {
    const a = phase * TAU;
    const sx = 133;
    const sy = 6.5;
    R.glow(R.ctx, R.cellX(sx) + R.cellW / 2, R.cellY(sy) + R.cellH / 2,
      R.cellH * (7.5 + Math.sin(a * 2) * 0.6), P.goldLight, 0.14 + 0.035 * Math.sin(a * 2 + 0.7));
    const breath = 0.55 + 0.45 * Math.sin(a * 2 + 1.4);
    const rays = [
      [0, -1], [0, 1], [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]
    ];
    for (let i = 0; i < rays.length; i++) {
      const [dx, dy] = rays[i];
      const len = (i < 4 ? 4 : 2) * (0.6 + breath * 0.5);
      const col = Math.round(sx + dx * len);
      const row = Math.round(sy + dy * len);
      blitCell(i < 4 ? '+' : '.', i < 4 ? P.goldPale : P.goldHi, col, row, 1);
    }
  }

  /* ---------------- string lights, candles, steam, dust ---------------- */

  function drawBulbs(phase) {
    const a = phase * TAU;
    for (const b of scene.bulbs || []) {
      const wave = 0.5 + 0.5 * Math.sin(a * b.speed + b.phase);
      const level = Math.floor(wave * 4);
      const col = Math.round(b.x);
      const row = Math.round(b.y);
      const pal = b.color === 'rose' ? roseLight : warmLight;
      if (level <= 0) {
        blitCell('o', P.goldDeep, col, row, 0);
      } else {
        blitCell(level >= 2 ? '*' : 'o', pal[Math.min(3, level)], col, row, level >= 2 ? 1 : 0);
      }
    }
  }

  function drawCandleFlames(phase) {
    const a = phase * TAU;
    for (let i = 0; i < (scene.candleFlames || []).length; i++) {
      const f = scene.candleFlames[i];
      const flick = 0.5 + 0.5 * Math.sin(a * (7 + i * 2) + f.phase);
      const col = Math.round(f.x);
      const row = Math.round(f.y + (flick > 0.4 ? 0 : 1));
      blitCell(flick > 0.62 ? '*' : '^', flick > 0.78 ? P.firePale : P.fireGold, col, row, 1);
      if (flick > 0.82) blitCell('.', P.fireAmber, col, row - 1, 0);
    }
    // soft halo on the mantel
    const t = 0.5 + 0.5 * Math.sin(a * 6);
    R.glow(R.ctx, R.cellX(22) + R.cellW / 2, R.cellY(9) + R.cellH / 2,
      R.cellH * 4.6, P.fireAmber, 0.035 + t * 0.012);
  }

  function drawDust(phase) {
    const a = phase * TAU;
    for (const d of dust) {
      const x = d.x + Math.sin(a * d.speed + d.phase) * d.ampX;
      const y = d.y + Math.cos(a * d.speed + d.phase * 1.7) * d.ampY;
      const tw = 0.5 + 0.5 * Math.sin(a * 3 + d.phase * 2.2);
      if (tw < 0.3) continue;
      const ch = tw > 0.8 ? '+' : tw > 0.55 ? '.' : "'";
      const hex = d.warm ? (tw > 0.75 ? P.goldPale : P.goldDeep) : (tw > 0.75 ? P.snow2 : P.night4);
      blitCell(ch, hex, Math.round(x), Math.round(y), tw > 0.78 ? 1 : 0);
    }
  }

  /* ---------------- composition ---------------- */

  function render() {
    if (!scene || !layers) return;
    state.renders++;
    const phase = ((state.time / LOOP) % 1 + 1) % 1;
    const a = phase * TAU;
    const ctx = R.ctx;
    R.clear(P.void);

    R.drawLayer(ctx, layers.bg);
    drawSnow(phase);
    const treeSway = Math.round(Math.sin(a * 2 + 0.35) * 0.8);
    R.drawLayer(ctx, layers.tree, treeSway, 0);
    R.drawLayer(ctx, layers.gifts);

    const breath = Math.round(Math.sin(a * 2 + 0.7) * R.cellH * 0.055);
    const headX = Math.round(Math.sin(a * 2 + 1.15) * R.cellW * 0.16);
    const headY = breath + Math.round(Math.sin(a * 2 + 1.8) * R.cellH * 0.03);
    const bouqX = Math.round(Math.sin(a * 3 + 2.1) * R.cellW * 0.12);
    const bouqY = Math.round(Math.sin(a * 2 + 2.7) * R.cellH * 0.05);
    const mistX = Math.round(Math.sin(a * 2 + 3.4) * R.cellW * 0.22);
    const mistY = Math.round(Math.sin(a * 2 + 3.0) * R.cellH * 0.05);

    R.drawLayer(ctx, layers.body, 0, breath);
    R.drawLayer(ctx, layers.bouquet, bouqX, bouqY);
    R.drawLayer(ctx, layers.paws, 0, breath);
    drawHeadGlow(ctx, headX, headY);
    R.drawLayer(ctx, blink(phase) ? layers.headBlink : layers.headOpen, headX, headY);
    R.drawLayer(ctx, layers.mistletoe, mistX, mistY);

    drawFire(phase);
    drawTreeLights(phase);
    drawStar(phase);
    drawBulbs(phase);
    drawCandleFlames(phase);
    drawDust(phase);

    // firelight spilling over the room and the character
    const flick = 0.8 + 0.14 * Math.sin(a * 13 + 0.9) + 0.06 * Math.sin(a * 23 + 2.1);
    const fx = R.cellX(22.5) + R.cellW / 2;
    const fy = R.cellY(36) + R.cellH / 2;
    // broad hearth light that reaches the character, plus a hot local core
    R.glow(ctx, fx, fy, R.cellW * 56, P.fireOrange, 0.12 * flick);
    R.glow(ctx, fx, fy, R.cellH * 7.6, P.fireGold, 0.14 * flick);

    // directional hearth wash: the firelight must reach Kitty
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const warmWash = ctx.createLinearGradient(R.cellX(4), 0, R.cellX(88), 0);
    warmWash.addColorStop(0, `rgba(255,150,70,${0.13 * flick})`);
    warmWash.addColorStop(0.5, `rgba(255,120,45,${0.055 * flick})`);
    warmWash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = warmWash;
    ctx.fillRect(0, 0, R.canvas.width, R.canvas.height);
    ctx.restore();
    R.drawVeil(ctx, veil);

    if (state.debug) updateMetricsDom();
  }

  /* ---------------- canvas sizing ---------------- */

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    R.init(canvas, w, h, 1.75);
    buildLayers();
    render();
  }

  function scheduleResize() {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeCanvas();
    }, 100);
  }

  /* ---------------- clock / controls ---------------- */

  function updateUI() {
    const playing = state.playing;
    stateEl.dataset.playing = String(playing);
    stateLabel.textContent = playing ? 'em movimento' : 'pausado';
    toggleBtn.querySelector('.btn-label').textContent = playing ? 'Pausar' : 'Reproduzir';
    toggleBtn.querySelector('.btn-glyph').textContent = playing ? 'II' : '>';
    toggleBtn.setAttribute('aria-pressed', String(!playing));
    fullBtn.setAttribute('aria-pressed', String(!!document.fullscreenElement));
    fullBtn.querySelector('.btn-label').textContent = document.fullscreenElement ? 'Sair' : 'Tela cheia';
  }

  function announce(text) {
    if (!liveEl) return;
    liveEl.textContent = '';
    window.setTimeout(() => { liveEl.textContent = text; }, 30);
  }

  function frame(now) {
    if (!state.playing) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    state.time = (state.time + dt) % LOOP;
    render();
    sampleMetrics(now);
  }

  function play() {
    if (state.playing) return;
    state.playing = true;
    last = 0;
    raf = requestAnimationFrame(frame);
    updateUI();
    announce('Animação em movimento.');
  }

  function pause() {
    if (!state.playing) return;
    state.playing = false;
    cancelAnimationFrame(raf);
    raf = 0;
    render();
    updateUI();
    announce('Animação pausada.');
  }

  function toggle() {
    state.userStarted = true;
    if (state.playing) pause();
    else {
      if (state.time === 0) state.time = 0.0001;
      play();
    }
  }

  function setStaticPhase(phase) {
    state.playing = false;
    state.time = (phase * LOOP) % LOOP;
    render();
    updateUI();
  }

  function setupUI() {
    toggleBtn.addEventListener('click', toggle);
    fullBtn.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await stageInner.requestFullscreen();
      } catch (err) {
        // Fullscreen can be denied; leave the page as-is.
      }
      updateUI();
      scheduleResize();
    });
    document.addEventListener('fullscreenchange', () => {
      updateUI();
      scheduleResize();
    });
    window.addEventListener('keydown', (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target && /input|textarea|select/i.test(event.target.tagName)) return;
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        state.userStarted = true;
        toggle();
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        fullBtn.click();
      } else if (event.key === 'd' || event.key === 'D') {
        state.debug = !state.debug;
        debugEl.hidden = !state.debug;
        if (state.debug) updateMetricsDom();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (state.playing) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });

    motionQuery.addEventListener('change', (event) => {
      if (event.matches && !state.userStarted) {
        setStaticPhase(0.2);
        stateLabel.textContent = 'em repouso';
      }
    });
  }

  /* ---------------- metrics ---------------- */

  function sampleMetrics(now) {
    frameSamples.push(now);
    while (frameSamples.length > 2 && now - frameSamples[0] > 700) frameSamples.shift();
    if (frameSamples.length >= 2) {
      const span = frameSamples[frameSamples.length - 1] - frameSamples[0];
      state.fps = ((frameSamples.length - 1) * 1000) / span;
      state.lastFrameMs = span / (frameSamples.length - 1);
    }
    if (now - metricsClock > 550) {
      metricsClock = now;
      if (state.debug) updateMetricsDom();
    }
  }

  function updateMetricsDom() {
    dbgFps.textContent = state.fps ? state.fps.toFixed(1) : '—';
    dbgMs.textContent = state.lastFrameMs ? state.lastFrameMs.toFixed(1) + ' ms' : '—';
    dbgCells.textContent = String(cellCount);
  }

  /* ---------------- boot ---------------- */

  function readParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === '1') {
      state.debug = true;
      debugEl.hidden = false;
    }
    if (params.get('phase') != null) {
      const v = Number(params.get('phase'));
      if (Number.isFinite(v)) state.time = (((v % 1) + 1) % 1) * LOOP;
    }
    if (params.get('paused') === '1') forcedStatic = true;
  }

  function boot() {
    scene = root.buildScene();
    prepareParticles();
    cellCount = countCells();
    setupUI();
    readParams();
    resizeCanvas();

    loading.classList.add('is-gone');
    const reduced = motionQuery.matches;
    if (reduced || forcedStatic) {
      if (state.time === 0) state.time = 0.2 * LOOP;
      state.playing = false;
      render();
      updateUI();
      if (reduced) stateLabel.textContent = 'em repouso';
    } else {
      if (state.time !== 0) {
        state.playing = false;
        render();
        updateUI();
        play();
      } else {
        state.playing = false;
        play();
      }
    }

    new ResizeObserver(scheduleResize).observe(stageInner);
    window.addEventListener('resize', scheduleResize);

    window.__cozy = {
      pause,
      play,
      toggle,
      render,
      setPhase(value) {
        state.playing = false;
        cancelAnimationFrame(raf);
        state.time = (((value % 1) + 1) % 1) * LOOP;
        render();
        updateUI();
      },
      get phase() { return (state.time / LOOP) % 1; },
      get metrics() {
        return { fps: state.fps, frameMs: state.lastFrameMs, cells: cellCount, grid: '160x54', renders: state.renders, playing: state.playing, phase: state.time / LOOP };
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
