/* Cozy Christmas — Canvas cell renderer.
   Glyphs are drawn once into small cached sprites, then blitted. This keeps
   static art and the few animated cells cheap without a monolithic atlas. */
(function () {
  'use strict';
  const root = (window.ASCIICraft = window.ASCIICraft || {});
  const color = root.color;

  const R = {
    canvas: null,
    ctx: null,
    cssW: 0,
    cssH: 0,
    dpr: 1,
    cellW: 0,
    cellH: 0,
    fontPx: 0,
    ox: 0,
    oy: 0,
    epoch: 0,
    sprites: new Map(),
    fonts: '"Cascadia Mono","Cascadia Code","Segoe UI Mono",Consolas,"Courier New",monospace',
    glowPx: [0, 2, 4, 7]
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  R.init = function (canvas, cssW, cssH, dprCap) {
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap || 1.75);
    const pw = Math.max(320, Math.round(cssW * dpr));
    const ph = Math.max(180, Math.round(cssH * dpr));

    const gridW = root.SCENE_W || 160;
    const gridH = root.SCENE_H || 54;
    // fit the 16:9 grid inside the canvas; never overflow or stretch cells
    let cellW = Math.floor(pw / gridW);
    cellW = Math.max(3, cellW);
    let cellH = Math.max(4, Math.round(cellW / 0.6));
    if (cellH * gridH > ph) {
      cellH = Math.max(4, Math.floor(ph / gridH));
      cellW = Math.max(3, Math.round(cellH * 0.6));
      if (cellW * gridW > pw) cellW = Math.max(3, Math.floor(pw / gridW));
    }
    if (cellH / cellW > 1.9) cellH = Math.round(cellW * 1.65);
    if (cellH / cellW < 1.45) cellW = Math.round(cellH / 1.65);

    canvas.width = pw;
    canvas.height = ph;

    R.canvas = canvas;
    R.ctx = canvas.getContext('2d', { alpha: false });
    R.ctx.imageSmoothingEnabled = false;
    R.ctx.textAlign = 'center';
    R.ctx.textBaseline = 'middle';
    R.cssW = cssW;
    R.cssH = cssH;
    R.dpr = dpr;
    R.cellW = cellW;
    R.cellH = cellH;
    R.fontPx = Math.max(5, cellH * 0.98);
    R.ox = Math.floor((pw - gridW * cellW) / 2);
    R.oy = Math.floor((ph - gridH * cellH) / 2);
    R.gridW = gridW;
    R.gridH = gridH;
    R.epoch++;
    R.sprites.clear();
    R.glowPx = [0, Math.max(1.5, cellH * 0.14), Math.max(2.5, cellH * 0.30), Math.max(4, cellH * 0.55)];
    R.font = `600 ${R.fontPx}px ${R.fonts}`;
    return R;
  };

  R.cellX = function (col) { return R.ox + col * R.cellW; };
  R.cellY = function (row) { return R.oy + row * R.cellH; };

  R.sprite = function (ch, hex, glow, weight) {
    const wgt = weight || 0;
    const key = ch + '|' + hex + '|' + glow + '|' + wgt;
    let s = R.sprites.get(key);
    if (s) return s;
    const radius = R.glowPx[glow] || 0;
    const extra = wgt > 0 ? 2 : 0;
    const pad = Math.ceil(radius * 1.35) + 1 + extra;
    const w = R.cellW + pad * 2;
    const h = R.cellH + pad * 2;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = R.font;
    g.fillStyle = hex;
    const bx = pad + R.cellW / 2;
    const by = pad + R.cellH / 2;
    if (radius > 0) {
      g.shadowColor = color.alpha(hex, 0.85);
      g.shadowBlur = radius;
      g.fillText(ch, bx, by);
      g.shadowBlur = 0;
      g.shadowColor = 'transparent';
    }
    // "heavy ink": more than one impression per cell, still the same ASCII glyph.
    if (wgt >= 2) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) {
        g.fillText(ch, bx + dx * 0.85, by + dy * 0.85);
      }
    } else if (wgt === 1) {
      for (const [dx, dy] of [[0, 0], [0.8, 0.8], [0.8, -0.4]]) {
        g.fillText(ch, bx + dx, by + dy);
      }
    } else {
      g.fillText(ch, bx, by);
    }
    s = { canvas: c, w, h, pad, radius };
    R.sprites.set(key, s);
    if (R.sprites.size > 5000) {
      // Defensive cap; a scene of this size should never reach it.
      const first = R.sprites.keys().next().value;
      R.sprites.delete(first);
    }
    return s;
  };

  R.blit = function (ctx, ch, hex, px, py, glow, weight) {
    const s = R.sprite(ch, hex, glow || 0, weight || 0);
    ctx.drawImage(s.canvas, px - s.pad, py - s.pad);
  };

  /** Bakes a grid rectangle into an offscreen layer. */
  R.bake = function (grid, x0, y0, x1, y1, margin) {
    const m = margin == null ? 8 : margin;
    const w = x1 - x0;
    const h = y1 - y0;
    const c = makeCanvas(w * R.cellW + m * 2, h * R.cellH + m * 2);
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = R.font;
    g.imageSmoothingEnabled = false;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * grid.w + x;
        const ch = grid.ch[i];
        if (!ch) continue;
        const hex = color.hex(grid.col[i]);
        const glow = grid.glow[i];
        const weight = grid.wt ? grid.wt[i] : 0;
        const px = m + (x - x0) * R.cellW;
        const py = m + (y - y0) * R.cellH;
        R.blit(g, String.fromCharCode(ch), hex, px, py, glow, weight);
      }
    }
    return { canvas: c, x0, y0, w, h, margin: m };
  };

  R.drawLayer = function (ctx, layer, dx, dy) {
    if (!layer) return;
    ctx.drawImage(
      layer.canvas,
      Math.round(R.ox + layer.x0 * R.cellW - layer.margin + (dx || 0)),
      Math.round(R.oy + layer.y0 * R.cellH - layer.margin + (dy || 0))
    );
  };

  R.clear = function (hex) {
    const ctx = R.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = hex || root.P.void;
    ctx.fillRect(0, 0, R.canvas.width, R.canvas.height);
  };

  /** Soft additive light pool, for fire spill and the star. */
  R.glow = function (ctx, cx, cy, radius, hex, strength) {
    if (radius <= 0 || strength <= 0) return;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, color.alpha(hex, Math.min(0.75, strength)));
    g.addColorStop(0.22, color.alpha(hex, Math.min(0.42, strength * 0.62)));
    g.addColorStop(0.58, color.alpha(hex, Math.min(0.14, strength * 0.22)));
    g.addColorStop(1, color.alpha(hex, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  };

  /** Radial warm/cool veil plus grain. Baked per resize. */
  R.makeVeil = function () {
    const w = R.canvas.width;
    const h = R.canvas.height;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    const warm = g.createRadialGradient(w * 0.18, h * 0.58, h * 0.1, w * 0.18, h * 0.58, h * 0.9);
    warm.addColorStop(0, 'rgba(255,155,70,0.085)');
    warm.addColorStop(0.55, 'rgba(255,130,60,0.032)');
    warm.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = warm;
    g.fillRect(0, 0, w, h);

    const cool = g.createRadialGradient(w * 0.83, h * 0.2, h * 0.05, w * 0.83, h * 0.2, h * 0.65);
    cool.addColorStop(0, 'rgba(120,180,220,0.06)');
    cool.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cool;
    g.fillRect(0, 0, w, h);

    const treeLight = g.createRadialGradient(w * 0.835, h * 0.47, h * 0.03, w * 0.835, h * 0.47, h * 0.52);
    treeLight.addColorStop(0, 'rgba(255,205,120,0.055)');
    treeLight.addColorStop(0.5, 'rgba(110,180,120,0.02)');
    treeLight.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = treeLight;
    g.fillRect(0, 0, w, h);

    const v = g.createRadialGradient(w * 0.5, h * 0.48, h * 0.34, w * 0.5, h * 0.48, h * 0.92);
    v.addColorStop(0, 'rgba(2,1,1,0)');
    v.addColorStop(0.7, 'rgba(2,1,1,0.1)');
    v.addColorStop(1, 'rgba(2,1,1,0.42)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);

    // Sparse deterministic film grain; 1px marks, barely there.
    const tile = makeCanvas(96, 96);
    const tg = tile.getContext('2d');
    const img = tg.createImageData(96, 96);
    const rnd = root.draw.mulberry32(92731);
    for (let i = 0; i < img.data.length; i += 4) {
      const on = rnd() < 0.075;
      const val = rnd() < 0.5 ? 0 : 255;
      img.data[i] = val;
      img.data[i + 1] = val;
      img.data[i + 2] = val;
      img.data[i + 3] = on ? 20 + Math.floor(rnd() * 20) : 0;
    }
    tg.putImageData(img, 0, 0);
    const pat = g.createPattern(tile, 'repeat');
    g.globalAlpha = 0.18;
    g.fillStyle = pat;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    return c;
  };

  R.drawVeil = function (ctx, veil) {
    if (veil) ctx.drawImage(veil, 0, 0);
  };

  /** Test hook: draw a string of all printable ASCII for font checks. */
  R.fontSpec = function () {
    return { family: R.fonts, px: R.fontPx, cellW: R.cellW, cellH: R.cellH };
  };

  root.R = R;
})();
