/* Cozy Christmas — palette and color utilities.
   Every visible mark is a printable ASCII glyph; these colors tint the glyphs. */
(function () {
  'use strict';
  const root = (window.ASCIICraft = window.ASCIICraft || {});

  const P = {
    void: '#060404',

    wallDeep: '#17100d',
    wall: '#231714',
    wallMid: '#2c1d18',
    wallHi: '#3b2720',
    wallWarm: '#4b3022',
    paper: '#2a1a14',
    paperDot: '#3a251c',
    paperHi: '#4b3023',

    floorDeep: '#130b08',
    floor: '#24150f',
    floorMid: '#2e1d14',
    floorHi: '#412a1c',
    floorLine: '#090504',

    trim: '#4a2f20',
    trimHi: '#5b3a27',
    trimDeep: '#20130d',
    brass: '#8d642f',
    brassHi: '#d2a354',

    brickDeep: '#291611',
    brick: '#41251b',
    brick2: '#54321f',
    brickHi: '#6c432b',
    brickWarm: '#74452c',
    brickHot: '#9b5b35',
    mortar: '#17100d',
    stoneDeep: '#211914',
    stone: '#33271f',
    stoneHi: '#4d3a2d',
    stoneWarm: '#6b4a33',
    soot: '#090605',
    soot2: '#130d0a',
    sootHi: '#20150f',

    woodDeep: '#20120c',
    wood: '#3b2416',
    woodMid: '#4c2f1c',
    woodHi: '#6c4528',
    woodHot: '#8d5a33',
    logDark: '#1f1109',
    log: '#3e2413',
    log2: '#57341b',
    logHi: '#754723',
    logEmber: '#a34a1f',

    emberDeep: '#5f160c',
    ember: '#b62b11',
    emberHot: '#f06a18',
    emberGold: '#ffc75e',
    fireDeep: '#7c170d',
    fireRed: '#ca3013',
    fireOrange: '#ff6418',
    fireAmber: '#ffa032',
    fireGold: '#ffd36e',
    firePale: '#fff0b8',
    fireWhite: '#fff9e6',

    night: '#07121c',
    night2: '#0b1d2b',
    night3: '#122c3d',
    night4: '#1b3b50',
    moon: '#f0e0b0',
    moonlight: '#f0e0b0',
    moonPale: '#fff5d5',
    snow: '#d7e8f1',
    snow2: '#aec8d7',
    snow3: '#7d9bae',
    frost: '#bcd4df',
    frame: '#34231a',
    frameHi: '#62402a',
    frameHi2: '#8a5c38',

    evergreen0: '#0f2b1b',
    evergreen1: '#163d27',
    evergreen2: '#1c4e30',
    evergreen3: '#28663c',
    evergreen4: '#2f7744',
    evergreen5: '#4b9257',
    evergreenHi: '#74ad6c',
    pineDark: '#0d2c1d',
    pine: '#17452c',
    pineHi: '#2b633c',
    trunk: '#382116',
    trunkHi: '#573522',
    trunkDark: '#21120b',

    crimsonDeep: '#4d0f15',
    crimson: '#7c1a22',
    redDeep: '#8a1b25',
    red: '#b52733',
    redHi: '#dd4b50',
    redGlow: '#ff7b70',

    roseDeep: '#7f2a48',
    rose: '#b73a64',
    roseHi: '#e86f99',
    pink: '#f58eb4',
    pinkHi: '#ffb4ce',
    pinkPale: '#ffd4e2',
    blush: '#e9909c',

    goldDeep: '#6e4819',
    gold: '#a9772f',
    goldHi: '#d6a34f',
    goldLight: '#f2cd7b',
    goldPale: '#ffe9ad',

    ivoryDeep: '#9b8067',
    ivory: '#cdb396',
    cream: '#eedbc0',
    creamHi: '#fff0d9',
    whiteWarm: '#fff6e8',
    white: '#ffffff',

    furShade: '#e2c6b5',
    furShade2: '#cda99a',
    furCool: '#d8c4c2',
    furWarm: '#ffe5cf',

    eye: '#170d0e',
    eyeHi: '#fff8ee',
    nose: '#f3c35a',
    noseHi: '#ffe9a2',
    noseDeep: '#b58125',

    stem: '#315a35',
    stemHi: '#4f7c46',
    leaf: '#497a45',
    leafHi: '#75a65f',
    leafDeep: '#294b2f',

    bouquetPale: '#fff0e2',
    bouquetBlue: '#a9c9d6',
    bouquetYellow: '#f7ce5f',
    bouquetYellowHi: '#ffeb9f',
    ribbon: '#d3425b',
    ribbonHi: '#ff8498',
    ribbonDeep: '#8d2538',

    cocoa: '#8a5432',
    cocoaCream: '#e9d3b4',
    glass: '#9fb9c4',
    shadow: '#120c0b',
    hairline: '#5f4937'
  };

  // Cyber-hacking Christmas override: phosphor room, amber fire, neon accents.
  Object.assign(P, {
    void: '#02060a',
    wallDeep: '#03100f', wall: '#061a19', wallMid: '#0a2321', wallHi: '#0e2f2b', wallWarm: '#123a33',
    paper: '#061414', paperDot: '#0a2320', paperHi: '#10332d',
    floorDeep: '#020806', floor: '#061511', floorMid: '#0a1e19', floorHi: '#12352b', floorLine: '#010403',
    trim: '#0e3b32', trimHi: '#1a5e50', trimDeep: '#041a17', brass: '#9e8a42', brassHi: '#ffe08a',
    brickDeep: '#061a19', brick: '#0c2a26', brick2: '#123a32', brickHi: '#1a4e40', brickWarm: '#236655', brickHot: '#3a8f72', mortar: '#020a09',
    stoneDeep: '#05130f', stone: '#0b211b', stoneHi: '#12352a', stoneWarm: '#1d4f3c', soot: '#010504', soot2: '#03100d', sootHi: '#061a15',
    woodDeep: '#05100c', wood: '#0c241a', woodMid: '#123322', woodHi: '#1c4a2f', woodHot: '#2b6b45',
    logDark: '#04100b', log: '#0d2417', log2: '#15351f', logHi: '#20502d', logEmber: '#9a4a1f',
    emberDeep: '#5a1508', ember: '#c02f10', emberHot: '#ff6a1a', emberGold: '#ffc75e',
    fireDeep: '#70150c', fireRed: '#d22f12', fireOrange: '#ff6a1a', fireAmber: '#ffb13c', fireGold: '#ffd36e', firePale: '#fff0b8', fireWhite: '#fff9e6',
    night: '#020b12', night2: '#041a24', night3: '#082c3a', night4: '#0e4552',
    moon: '#c8fff2', moonlight: '#c8fff2', moonPale: '#f4fffd',
    snow: '#b9ffe9', snow2: '#7ce8cc', snow3: '#41a894', frost: '#d8fff5',
    frame: '#06221d', frameHi: '#0e4136', frameHi2: '#17604f',
    evergreen0: '#04140d', evergreen1: '#072015', evergreen2: '#0a2d1b', evergreen3: '#0e3f24', evergreen4: '#14602f', evergreen5: '#25a34a', evergreenHi: '#71ff9e',
    pineDark: '#04140c', pine: '#0a2816', pineHi: '#155c2c', trunk: '#102016', trunkHi: '#1b3a24', trunkDark: '#05100a',
    crimsonDeep: '#3b0618', crimson: '#7a0e2a', redDeep: '#8a1034', red: '#d61e52', redHi: '#ff5f8a', redGlow: '#ffb0c4',
    roseDeep: '#6a1240', rose: '#b51f70', roseHi: '#ff5cad', pink: '#ff8fc6', pinkHi: '#ffc0dc', pinkPale: '#ffe0ee', blush: '#ff8fa6',
    goldDeep: '#5a3c0e', gold: '#b48622', goldHi: '#e6b84a', goldLight: '#ffd97a', goldPale: '#fff2bf',
    ivoryDeep: '#3f7f70', ivory: '#8fe8d4', cream: '#c9fff0', creamHi: '#e8fff8', whiteWarm: '#f4fffd', white: '#ffffff',
    furShade: '#b9f7e3', furShade2: '#7edcc4', furCool: '#baf7ff', furWarm: '#e8fff8',
    eye: '#031311', eyeHi: '#f7fffd', nose: '#ffd36e', noseHi: '#fff1b0', noseDeep: '#b07a25',
    stem: '#1a6a3c', stemHi: '#3fbf72', leaf: '#2a8a4a', leafHi: '#6dff9e', leafDeep: '#0a3a22',
    bouquetPale: '#eafff8', bouquetBlue: '#6de8ff', bouquetYellow: '#ffd96e', bouquetYellowHi: '#fff2b8',
    ribbon: '#ff3f87', ribbonHi: '#ff9cc1', ribbonDeep: '#7a0e3a',
    cocoa: '#0e4a3f', cocoaCream: '#c9fff0', glass: '#6de8ff', shadow: '#010604', hairline: '#0e4a3f',
    holo: '#d7fff4', holo2: '#9bf7dd', holoHi: '#f6fffd', holoEdge: '#5effd6', holoDeep: '#0b5f51', holoInk: '#031f1b',
    neonGreen: '#6dff9e', neonCyan: '#5df7ff', neonPink: '#ff4fa8', neonAmber: '#ffc46b'
  });

  const colorList = [];
  const colorIndex = new Map();

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function parseHex(hex) {
    const h = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function toHex(r, g, b) {
    const c = (v) => {
      const n = Math.max(0, Math.min(255, Math.round(v)));
      return n.toString(16).padStart(2, '0');
    };
    return '#' + c(r) + c(g) + c(b);
  }

  function shade(hex, factor, warm) {
    const [r, g, b] = parseHex(hex);
    if (warm) {
      return toHex(r * factor + warm * 10, g * factor + warm * 4, b * factor + warm * 1);
    }
    return toHex(r * factor, g * factor, b * factor);
  }

  function tint(hex, target, t) {
    const [r1, g1, b1] = parseHex(hex);
    const [r2, g2, b2] = parseHex(target);
    const k = clamp01(t);
    return toHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
  }

  function alpha(hex, a) {
    const [r, g, b] = parseHex(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function rgb(hex) {
    const [r, g, b] = parseHex(hex);
    return `rgb(${r},${g},${b})`;
  }

  /** Register a color and return its stable index for typed-array grids. */
  function id(hex) {
    let i = colorIndex.get(hex);
    if (i === undefined) {
      i = colorList.length;
      colorList.push(hex);
      colorIndex.set(hex, i);
    }
    return i;
  }

  /** A small finite color ramp, for fire and light. */
  function ramp(stops, t) {
    const k = clamp01(t) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(k));
    return tint(stops[i], stops[i + 1], k - i);
  }

  root.P = P;
  root.color = { id, hex: (i) => colorList[i], list: colorList, shade, tint, alpha, rgb, ramp, parseHex, toHex };
})();
