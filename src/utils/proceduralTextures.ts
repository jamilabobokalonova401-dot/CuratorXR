import * as THREE from 'three';

function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return {canvas, ctx};
}

function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function createGlassFacadeTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const {canvas, ctx} = createCanvas(256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#a3c6e2');
  grad.addColorStop(0.5, '#7ba8cb');
  grad.addColorStop(1, '#5882a6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal floor spandrels
  ctx.fillStyle = 'rgba(20, 35, 52, 0.52)';
  for (let y = 0; y < 512; y += 16) {
    ctx.fillRect(0, y, 256, 3);
  }

  // Vertical titanium mullions
  ctx.fillStyle = 'rgba(225, 240, 255, 0.36)';
  for (let x = 0; x < 256; x += 16) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // Subtle lit office interior panes
  const rand = seededNoise(828);
  for (let y = 3; y < 512; y += 16) {
    for (let x = 2; x < 256; x += 16) {
      if (rand() > 0.72) {
        ctx.fillStyle =
          rand() > 0.5
            ? 'rgba(255, 232, 185, 0.42)'
            : 'rgba(195, 235, 255, 0.35)';
        ctx.fillRect(x + 1, y + 1, 13, 11);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWroughtIronTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const {canvas, ctx} = createCanvas(256, 256);
  ctx.fillStyle = '#4e4038';
  ctx.fillRect(0, 0, 256, 256);

  const rand = seededNoise(1889);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 58 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgb(${v + 12}, ${v + 4}, ${v - 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(24, 18, 15, 0.55)';
  ctx.lineWidth = 4;
  for (let offset = -256; offset <= 512; offset += 32) {
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(offset, 256);
    ctx.lineTo(offset + 256, 0);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(130, 108, 92, 0.55)';
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLimestoneTexture(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const {canvas, ctx} = createCanvas(512, 512);
  const {canvas: bumpCanvas, ctx: bCtx} = createCanvas(512, 512);

  ctx.fillStyle = '#d8be8f';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 512, 512);

  const rand = seededNoise(2560);
  const rows = 32;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 16;
    const colW = 512 / cols;
    const stagger = (r % 2) * (colW * 0.5);

    for (let c = -1; c <= cols; c++) {
      const x = c * colW + stagger;
      const shade = Math.floor((rand() - 0.5) * 26);
      const red = Math.min(255, Math.max(0, 214 + shade));
      const green = Math.min(255, Math.max(0, 186 + shade));
      const blue = Math.min(255, Math.max(0, 138 + Math.floor(shade * 0.8)));

      ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      const bumpVal = 128 + Math.floor((rand() - 0.5) * 55);
      bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
      bCtx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
    }

    ctx.fillStyle = 'rgba(105, 84, 52, 0.38)';
    ctx.fillRect(0, y, 512, 1.5);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, 512, 2);
  }

  for (let i = 0; i < 4000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(245, 228, 195, 0.14)' : 'rgba(98, 76, 48, 0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return {map, bumpMap};
}

export function createMarbleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const {canvas, ctx} = createCanvas(512, 512);
  ctx.fillStyle = '#ede5d5';
  ctx.fillRect(0, 0, 512, 512);

  const rand = seededNoise(438);
  for (let i = 0; i < 40; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 30 + rand() * 90;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(216, 196, 162, 0.16)');
    grad.addColorStop(1, 'rgba(216, 196, 162, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.lineWidth = 1.2;
  for (let v = 0; v < 28; v++) {
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.strokeStyle = `rgba(170, 152, 126, ${0.12 + rand() * 0.14})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.35) * 42;
      y += (rand() - 0.5) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createEarthTextures(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const {canvas, ctx} = createCanvas(w, h);
  const {canvas: roughCanvas, ctx: rCtx} = createCanvas(w, h);
  const {canvas: cloudCanvas, ctx: cCtx} = createCanvas(w, h);
  const {canvas: nightCanvas, ctx: nCtx} = createCanvas(w, h);

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#143c6d');
  oceanGrad.addColorStop(0.5, '#0b4f8c');
  oceanGrad.addColorStop(1, '#143c6d');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, w, h);

  nCtx.fillStyle = '#000000';
  nCtx.fillRect(0, 0, w, h);

  const drawContinent = (
    points: Array<[number, number]>,
    color: string,
    desertZone?: {cx: number; cy: number; r: number}
  ) => {
    const paintPoly = (targetCtx: CanvasRenderingContext2D, fill: string) => {
      targetCtx.fillStyle = fill;
      targetCtx.beginPath();
      points.forEach(([lon, lat], idx) => {
        const px = ((lon + 180) / 360) * w;
        const py = ((90 - lat) / 180) * h;
        if (idx === 0) targetCtx.moveTo(px, py);
        else targetCtx.lineTo(px, py);
      });
      targetCtx.closePath();
      targetCtx.fill();
    };

    ctx.save();
    ctx.strokeStyle = '#1e7ab8';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach(([lon, lat], idx) => {
      const px = ((lon + 180) / 360) * w;
      const py = ((90 - lat) / 180) * h;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    paintPoly(ctx, color);
    paintPoly(rCtx, '#e0e0e0');

    if (desertZone) {
      const gx = ((desertZone.cx + 180) / 360) * w;
      const gy = ((90 - desertZone.cy) / 180) * h;
      const gr = desertZone.r * (w / 360);
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, 'rgba(210, 178, 120, 0.92)');
      grad.addColorStop(1, 'rgba(210, 178, 120, 0)');
      ctx.save();
      ctx.beginPath();
      points.forEach(([lon, lat], idx) => {
        const px = ((lon + 180) / 360) * w;
        const py = ((90 - lat) / 180) * h;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = grad;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      ctx.restore();
    }
  };

  drawContinent(
    [
      [-168, 66], [-140, 70], [-95, 72], [-75, 62], [-56, 52], [-66, 44],
      [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-95, 19], [-84, 10],
      [-79, 9], [-92, 15], [-105, 20], [-115, 31], [-124, 41], [-130, 54], [-152, 60],
    ],
    '#3e7b47',
    {cx: -110, cy: 34, r: 18}
  );
  drawContinent(
    [[-52, 60], [-42, 60], [-20, 74], [-25, 82], [-58, 80], [-60, 70]],
    '#e4edf2'
  );
  drawContinent(
    [
      [-79, 9], [-72, 12], [-60, 8], [-50, 1], [-35, -6], [-39, -15],
      [-45, -24], [-53, -33], [-64, -42], [-68, -54], [-74, -52],
      [-74, -38], [-71, -18], [-81, -5],
    ],
    '#2f7339',
    {cx: -68, cy: -22, r: 14}
  );
  drawContinent(
    [
      [-17, 15], [-13, 28], [-6, 36], [10, 37], [25, 32], [33, 31],
      [42, 12], [51, 12], [41, -2], [40, -15], [33, -26], [20, -35],
      [15, -24], [12, -8], [9, 4], [2, 6], [-8, 5], [-15, 11],
    ],
    '#517a3d',
    {cx: 12, cy: 23, r: 28}
  );
  drawContinent(
    [
      [-9, 37], [-9, 43], [-2, 43], [-5, 48], [4, 52], [8, 55], [10, 58],
      [5, 61], [18, 69], [30, 70], [44, 67], [58, 68], [58, 52], [40, 46],
      [29, 41], [23, 37], [15, 38], [10, 44], [3, 42], [-5, 36],
    ],
    '#497d48'
  );
  drawContinent(
    [
      [29, 41], [40, 46], [58, 52], [60, 68], [90, 75], [135, 71], [175, 66],
      [162, 56], [142, 53], [132, 43], [122, 38], [122, 30], [114, 22],
      [108, 16], [103, 2], [99, 10], [90, 22], [80, 9], [72, 20], [62, 25],
      [50, 29], [56, 22], [44, 13], [35, 29], [34, 36],
    ],
    '#4c7a44',
    {cx: 68, cy: 36, r: 30}
  );
  drawContinent(
    [
      [114, -22], [129, -14], [136, -12], [142, -11], [149, -20], [153, -28],
      [149, -37], [138, -36], [129, -32], [115, -34], [113, -26],
    ],
    '#b57c45'
  );

  ctx.fillStyle = '#edf4f8';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillRect(0, h - 34, w, 34);
  rCtx.fillStyle = '#b0b0b0';
  rCtx.fillRect(0, 0, w, 26);
  rCtx.fillRect(0, h - 34, w, 34);

  // Night city lights clusters (major global metro corridors)
  const rand = seededNoise(6371);
  const cityHubs: Array<[number, number, number]> = [
    [-74, 40.7, 16], [-87.6, 41.8, 12], [-118.2, 34.0, 12], [-99.1, 19.4, 9],
    [-46.6, -23.5, 11], [-58.4, -34.6, 8], [-0.1, 51.5, 16], [2.3, 48.8, 16],
    [12.5, 41.9, 12], [37.6, 55.7, 13], [31.2, 30.0, 11], [55.3, 25.2, 10],
    [69.2, 41.3, 9], [77.2, 28.6, 16], [72.8, 19.0, 13], [121.4, 31.2, 18],
    [116.4, 39.9, 16], [139.7, 35.7, 16], [127.0, 37.5, 12], [103.8, 1.35, 9],
    [151.2, -33.8, 8],
  ];
  for (const [lon, lat, spread] of cityHubs) {
    const cx = ((lon + 180) / 360) * w;
    const cy = ((90 - lat) / 180) * h;
    const glow = nCtx.createRadialGradient(cx, cy, 0, cx, cy, spread);
    glow.addColorStop(0, 'rgba(255, 200, 95, 0.92)');
    glow.addColorStop(0.45, 'rgba(255, 155, 45, 0.45)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    nCtx.fillStyle = glow;
    nCtx.fillRect(cx - spread, cy - spread, spread * 2, spread * 2);

    for (let k = 0; k < 18; k++) {
      const ox = cx + (rand() - 0.5) * spread * 2.4;
      const oy = cy + (rand() - 0.5) * spread * 1.6;
      nCtx.fillStyle = 'rgba(255, 224, 145, 0.85)';
      nCtx.fillRect(ox, oy, 1.6, 1.6);
    }
  }

  // Cloud layer
  cCtx.clearRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const cx = rand() * w;
    const cy = 24 + rand() * (h - 48);
    const rx = 20 + rand() * 75;
    const ry = 6 + rand() * 18;
    const grad = cCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, `rgba(255, 255, 255, ${0.24 + rand() * 0.35})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(1, ry / rx);
    cCtx.translate(-cx, -cy);
    cCtx.fillStyle = grad;
    cCtx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
    cCtx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.anisotropy = maxAnisotropy;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.anisotropy = maxAnisotropy;

  return {map, roughnessMap, cloudMap, nightMap};
}

export function createJupiterTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const {canvas, ctx} = createCanvas(w, h);

  const bands: Array<[number, string]> = [
    [0.0, '#6a5d52'],
    [0.12, '#a78d73'],
    [0.2, '#e4d5bd'],
    [0.28, '#c27f53'],
    [0.36, '#efe2cc'],
    [0.44, '#b86c43'],
    [0.5, '#f2e7d2'],
    [0.57, '#c77a4d'],
    [0.65, '#e8d8bf'],
    [0.74, '#9d7d63'],
    [0.86, '#b89f85'],
    [1.0, '#685b50'],
  ];
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  for (const [stop, color] of bands) {
    grad.addColorStop(stop, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Turbulent zonal shear waves
  const rand = seededNoise(71492);
  for (let i = 0; i < 160; i++) {
    const y = rand() * h;
    const bandH = 2 + rand() * 5;
    ctx.fillStyle =
      rand() > 0.5
        ? 'rgba(255, 245, 226, 0.16)'
        : 'rgba(138, 68, 36, 0.18)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + i) * 4);
    }
    ctx.lineTo(w, y + bandH);
    ctx.lineTo(0, y + bandH);
    ctx.closePath();
    ctx.fill();
  }

  // Great Red Spot (Southern Hemisphere ~22°S -> y ≈ 0.62 * h)
  const grsX = w * 0.58;
  const grsY = h * 0.62;
  const grsRx = 54;
  const grsRy = 30;

  ctx.save();
  ctx.translate(grsX, grsY);
  const haloGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, grsRx * 1.35);
  haloGrad.addColorStop(0, 'rgba(255, 244, 224, 0.55)');
  haloGrad.addColorStop(1, 'rgba(255, 244, 224, 0)');
  ctx.scale(1, grsRy / grsRx);
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, grsRx * 1.35, 0, Math.PI * 2);
  ctx.fill();

  const spotGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, grsRx);
  spotGrad.addColorStop(0, '#a83c24');
  spotGrad.addColorStop(0.55, '#c9532f');
  spotGrad.addColorStop(0.85, '#df7e52');
  spotGrad.addColorStop(1, 'rgba(223, 126, 82, 0)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.arc(0, 0, grsRx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSaturnTextures(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  ringMap: THREE.CanvasTexture;
} {
  const {canvas, ctx} = createCanvas(512, 256);
  const bands: Array<[number, string]> = [
    [0.0, '#8d8b7b'],
    [0.12, '#cbb88b'],
    [0.24, '#e5d4a6'],
    [0.34, '#d1b57d'],
    [0.45, '#ecdcb2'],
    [0.52, '#f5e8c2'],
    [0.62, '#d8be89'],
    [0.74, '#c4a66f'],
    [0.86, '#cbb78b'],
    [1.0, '#838275'],
  ];
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, color] of bands) {
    grad.addColorStop(stop, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const rand = seededNoise(60268);
  for (let i = 0; i < 65; i++) {
    const y = rand() * 256;
    const bandH = 1 + rand() * 3.5;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(255, 246, 220, 0.14)' : 'rgba(130, 102, 62, 0.12)';
    ctx.fillRect(0, y, 512, bandH);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const {canvas: ringCanvas, ctx: rCtx} = createCanvas(1024, 32);
  rCtx.clearRect(0, 0, 1024, 32);
  for (let x = 0; x < 1024; x++) {
    const t = x / 1023;
    let alpha = 0;
    let r = 215;
    let g = 198;
    let b = 165;

    if (t < 0.18) {
      alpha = 0.14 + 0.08 * Math.sin(t * 140);
      r = 165;
      g = 152;
      b = 132;
    } else if (t < 0.56) {
      const fine = 0.5 + 0.5 * Math.sin(t * 280) * Math.cos(t * 95);
      alpha = 0.74 + 0.24 * fine;
      r = 228 + Math.floor(fine * 22);
      g = 211 + Math.floor(fine * 20);
      b = 176 + Math.floor(fine * 18);
    } else if (t < 0.63) {
      alpha = 0.03;
    } else if (t < 0.91) {
      if (t > 0.835 && t < 0.855) {
        alpha = 0.06;
      } else {
        const fine = 0.5 + 0.5 * Math.sin(t * 210);
        alpha = 0.5 + 0.2 * fine;
        r = 212;
        g = 198;
        b = 172;
      }
    } else if (t > 0.95 && t < 0.975) {
      alpha = 0.35;
    }

    rCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    rCtx.fillRect(x, 0, 1, 32);
  }

  const ringMap = new THREE.CanvasTexture(ringCanvas);
  ringMap.colorSpace = THREE.SRGBColorSpace;
  ringMap.anisotropy = maxAnisotropy;

  return {map, ringMap};
}

export function createMarsTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const {canvas, ctx} = createCanvas(w, h);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#c26940');
  baseGrad.addColorStop(0.5, '#cf6538');
  baseGrad.addColorStop(1, '#b55c37');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const rand = seededNoise(3389);
  for (let i = 0; i < 90; i++) {
    const cx = rand() * w;
    const cy = 24 + rand() * (h - 48);
    const r = 14 + rand() * 44;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(
      0,
      rand() > 0.4 ? 'rgba(94, 40, 24, 0.32)' : 'rgba(222, 128, 82, 0.25)'
    );
    g.addColorStop(1, 'rgba(94, 40, 24, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  ctx.strokeStyle = 'rgba(72, 26, 15, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.32, h * 0.54);
  ctx.quadraticCurveTo(w * 0.42, h * 0.51, w * 0.52, h * 0.55);
  ctx.stroke();

  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = 20 + rand() * (h - 40);
    const r = 2 + rand() * 7;
    ctx.strokeStyle = 'rgba(236, 155, 110, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#f2ede6';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillRect(0, h - 14, w, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMoonTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const {canvas, ctx} = createCanvas(256, 128);
  ctx.fillStyle = '#b4b6ba';
  ctx.fillRect(0, 0, 256, 128);

  const rand = seededNoise(1737);
  for (let i = 0; i < 24; i++) {
    const cx = rand() * 256;
    const cy = 16 + rand() * 96;
    const r = 10 + rand() * 26;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(84, 88, 94, 0.55)');
    g.addColorStop(1, 'rgba(84, 88, 94, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) {
    const x = rand() * 256;
    const y = 8 + rand() * 112;
    const r = 1.5 + rand() * 5;
    ctx.fillStyle = 'rgba(72, 74, 80, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(225, 227, 232, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
