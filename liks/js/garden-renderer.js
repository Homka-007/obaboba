import { TAU, clamp, lerp, smooth, spring, ramp, strokeChar, createRng } from "./math.js";

const RED_PALETTE = [
  [78, 6, 26],
  [162, 16, 48],
  [245, 36, 74],
  [255, 98, 128],
  [255, 192, 208]
];

const STEM_PALETTE = [
  [20, 48, 30],
  [44, 96, 54],
  [88, 152, 86]
];

const GOLD_PALETTE = [
  [220, 118, 42],
  [255, 204, 98],
  [255, 246, 204]
];

const PHRASE_FONT = '600 13px "JetBrains Mono", "Yu Gothic", "Hiragino Sans", "Microsoft YaHei", "Malgun Gothic", sans-serif';

function fillRamp(pal, t, out) {
  const maxIdx = pal.length - 1;
  const p = (t < 0 ? 0 : t > 1 ? 1 : t) * maxIdx;
  const i = Math.min(Math.floor(p), maxIdx - 1);
  const f = p - i;
  const a = pal[i], b = pal[i + 1];
  out[0] = a[0] + (b[0] - a[0]) * f;
  out[1] = a[1] + (b[1] - a[1]) * f;
  out[2] = a[2] + (b[2] - a[2]) * f;
}

export class GardenRenderer {
  constructor(atlas, phrases = []) {
    this.atlas = atlas;
    this.phrases = phrases.length ? phrases : ["\u043c\u044f\u0443", "meow", "\u043b\u0438\u043a\u0441", "\u2665"];
    this.rng = createRng(9091);

    this.aboveCanvas = document.createElement("canvas");
    this.aboveCtx = this.aboveCanvas.getContext("2d");
    this.moonCanvas = document.createElement("canvas");
    this.moonCtx = this.moonCanvas.getContext("2d");

    this.cachedW = 0;
    this.cachedH = 0;
    this.skyGrad = null;
    this.waterGrad = null;
    this.drawPool = [];
    this.tmpCol = [0, 0, 0];

    this.time = 0;
    this.bloomClock = 0;
    this.mode = "bloom";
    this.meltClock = 0;
    this.purrBoost = 0;
    this.callPulse = 0;
    this.ecoMode = false;
    this.superPurr = 0;
    this.superPurrTimer = 0;

    this.pointer = { x: 0.5, y: 0.5, px: -999, py: -999, active: false };
    this.trail = [];
    this.ripples = [];
    this.embers = [];
    this.waves = [];
    this.horizonEyes = [];
    this.koi = { x: -0.35, y: 0.81, vx: 0.08, phase: 0, targetX: 0.45 };

    this.buildStars();
    this.buildBgFlowers();
    this.buildGothicLine();
    this.buildMainLily();
    this.buildHorizonEyes();
    this.buildHotspots();
  }

  toggleEco() {
    this.ecoMode = !this.ecoMode;
    return this.ecoMode;
  }

  buildStars() {
    this.stars = [];
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: this.rng(),
        y: this.rng() * 0.66,
        phase: this.rng() * TAU,
        speed: 0.6 + this.rng() * 1.9,
        char: this.rng() < 0.14 ? "\u2727" : this.rng() < 0.45 ? "*" : ".",
        size: this.rng() < 0.18 ? 12 : 9
      });
    }
  }

  buildBgFlowers() {
    this.bgFlowers = [];
    for (let i = 0; i < 18; i++) {
      this.bgFlowers.push({
        x: (i / 17) * 1.04 - 0.02 + (this.rng() - 0.5) * 0.04,
        height: 0.075 + this.rng() * 0.095,
        delay: 0.5 + this.rng() * 2.0,
        phase: this.rng() * TAU,
        petals: 7 + Math.floor(this.rng() * 4)
      });
    }
  }

  buildGothicLine() {
    this.trees = [];
    for (let i = 0; i < 26; i++) {
      this.trees.push({ x: i / 25, h: 0.022 + this.rng() * 0.052, w: 0.022 + this.rng() * 0.024 });
    }
  }

  buildMainLily() {
    this.petals = [];
    for (let i = 0; i < 8; i++) {
      this.petals.push({
        ring: 0,
        baseAngle: (i / 8) * TAU + (this.rng() - 0.5) * 0.14,
        spread: 0.96 + this.rng() * 0.28,
        curl: 0.58 + this.rng() * 0.34,
        lift: 0.34 + this.rng() * 0.14,
        delay: 0,
        width: 0.145 + this.rng() * 0.035,
        wave: this.rng() * TAU
      });
    }
    for (let i = 0; i < 6; i++) {
      this.petals.push({
        ring: 1,
        baseAngle: (i / 6) * TAU + Math.PI / 6 + (this.rng() - 0.5) * 0.16,
        spread: 0.72 + this.rng() * 0.20,
        curl: 0.38 + this.rng() * 0.26,
        lift: 0.54 + this.rng() * 0.16,
        delay: 0.3,
        width: 0.13 + this.rng() * 0.03,
        wave: this.rng() * TAU
      });
    }

    this.stamens = [];
    for (let i = 0; i < 18; i++) {
      this.stamens.push({
        baseAngle: (i / 18) * TAU + (this.rng() - 0.5) * 0.20,
        len: 0.96 + this.rng() * 0.54,
        lift: 0.48 + this.rng() * 0.44,
        delay: 0.6,
        phase: this.rng() * TAU
      });
    }

    this.sideLilies = [
      { x: -1.48, z: 1.35, scale: 0.70, yaw: 0.68, delay: 0.45 },
      { x: 1.54, z: 1.55, scale: 0.66, yaw: -0.88, delay: 0.45 }
    ];
  }

  buildHorizonEyes() {
    this.horizonEyes = [];
    for (let i = 0; i < 6; i++) {
      this.horizonEyes.push({
        x: 0.12 + i * 0.15 + (this.rng() - 0.5) * 0.05,
        y: 0.63 + (this.rng() - 0.5) * 0.04,
        glow: 0,
        blinkPhase: this.rng() * TAU,
        color: i % 2 === 0 ? [255, 224, 130] : [130, 240, 200]
      });
    }
  }

  buildHotspots() {
    this.hotspots = [
      { type: "orbit", angle: 0.4, rxScale: 0.88, ry: 56, cyOff: -0.34, speed: 0.27, x: null, y: null, scale: 1, moveMul: 1, aimed: false },
      { type: "orbit", angle: 1.8, rxScale: 1.00, ry: 68, cyOff: -0.25, speed: 0.21, x: null, y: null, scale: 1, moveMul: 1, aimed: false },
      { type: "orbit", angle: 3.2, rxScale: 0.64, ry: 44, cyOff: -0.28, speed: -0.29, x: null, y: null, scale: 1, moveMul: 1, aimed: false },
      { type: "fish",  x: null, y: null, scale: 1, moveMul: 1, aimed: false },
      { type: "orbit", angle: 4.5, rxScale: 0.94, ry: 50, cyOff: -0.17, speed: 0.24, x: null, y: null, scale: 1, moveMul: 1, aimed: false },
      { type: "orbit", angle: 5.5, rxScale: 0.72, ry: 44, cyOff: -0.43, speed: 0.25, x: null, y: null, scale: 1, moveMul: 1, aimed: false }
    ];
  }

  computeHotspotTarget(hs, w, h) {
    const cx = w * 0.5;
    const waterY = h * 0.70;
    if (hs.type === "fish") {
      return {
        x: clamp(this.koi.x * w, 34, w - 34),
        y: clamp(this.koi.y * h - 22 + Math.sin(this.time * 2.4) * 4, waterY + 20, h - 110),
        scale: 1
      };
    }
    const spanX = Math.min(w * 0.36, 255) * hs.rxScale;
    const spanY = Math.min(h * 0.76, 620);
    const tx = clamp(cx + Math.cos(hs.angle) * spanX, 34, w - 34);
    const ty = clamp(waterY + hs.cyOff * spanY + Math.sin(hs.angle) * hs.ry, 78, waterY - 26);
    const depth = Math.sin(hs.angle);
    return { x: tx, y: ty, scale: 0.93 + depth * 0.11 };
  }

  updateHotspots(dt, w, h) {
    const catchRadius = 34;
    for (const hs of this.hotspots) {
      if (hs.x === null) {
        const init = this.computeHotspotTarget(hs, w, h);
        hs.x = init.x; hs.y = init.y; hs.scale = init.scale;
      }
      const dist = this.pointer.active ? Math.hypot(this.pointer.px - hs.x, this.pointer.py - hs.y) : 9999;
      hs.aimed = dist < catchRadius;
      hs.moveMul = lerp(hs.moveMul, hs.aimed ? 0 : 1, clamp(dt * 12, 0, 1));
      if (hs.type === "orbit") hs.angle += hs.speed * dt * hs.moveMul;
      const target = this.computeHotspotTarget(hs, w, h);
      const follow = clamp(dt * (hs.type === "fish" ? 5.5 : 8.0) * hs.moveMul, 0, 1);
      hs.x = lerp(hs.x, target.x, follow);
      hs.y = lerp(hs.y, target.y, follow);
      hs.scale = lerp(hs.scale, hs.aimed ? 1.24 : target.scale, clamp(dt * 12, 0, 1));
    }
  }

  getHotspotPositions(w, h) {
    return this.hotspots.map((hs) => {
      if (hs.x === null) {
        const init = this.computeHotspotTarget(hs, w, h);
        hs.x = init.x; hs.y = init.y; hs.scale = init.scale;
      }
      return { x: hs.x, y: hs.y, scale: hs.scale, aimed: hs.aimed };
    });
  }

  resetBloom() {
    this.bloomClock = 0;
    this.mode = "bloom";
    this.meltClock = 0;
  }

  triggerRebloom(w, h) {
    if (this.mode === "melt") return;
    this.mode = "melt";
    this.meltClock = 0;
    const cx = w * 0.5;
    const waterY = h * 0.70;
    const bloomY = waterY - Math.min(w * 1.45, h * 0.92) * 0.34;
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * TAU;
      const spd = 28 + Math.random() * 145;
      const isPhrase = Math.random() < 0.28;
      this.embers.push({
        x: cx + (Math.random() - 0.5) * 110,
        y: bloomY + (Math.random() - 0.5) * 80,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.6 - 50,
        life: 0,
        maxLife: 2.0 + Math.random() * 1.6,
        char: isPhrase ? this.phrases[Math.floor(Math.random() * this.phrases.length)] : (Math.random() < 0.35 ? "\u2665" : Math.random() < 0.65 ? "*" : "\u00b7"),
        gold: Math.random() < 0.32,
        size: isPhrase ? 12 : 10 + Math.random() * 6
      });
    }
    this.addRipple(cx, waterY + 26, 1.3);
  }

  triggerCall(w, h) {
    this.callPulse = 1.0;
    this.waves.push({ x: w * 0.5, y: h * 0.76, r: 20, maxR: Math.max(w, h) * 0.65, life: 0, maxLife: 1.85 });
    for (const eye of this.horizonEyes) eye.glow = 1.0;
    this.addRipple(w * 0.5, h * 0.79, 1.25);
  }

  triggerSuperPurr(w, h) {
    this.superPurrTimer = 6.0;
    this.superPurr = 0.25;
    this.callPulse = 1.0;
    const cx = w * 0.5;
    const waterY = h * 0.70;
    const fov = Math.min(w * 1.38, h * 0.88, 1060);
    const gs = clamp(fov / 680, 0.58, 1.55);
    const bloomY = waterY - (1.92 * fov) / 5.4;
    const heartY = Math.max(115, bloomY - 40);
    const R = Math.min(w * 0.22, h * 0.16, 130);
    const count = this.ecoMode ? 28 : 44;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * TAU;
      const hx = Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      this.embers.push({
        x: cx + hx * R * 0.25,
        y: heartY + hy * R * 0.25,
        vx: hx * R * 1.9,
        vy: hy * R * 1.9,
        drag: 2.5,
        life: 0,
        maxLife: 4.0 + Math.random() * 0.7,
        char: i % 3 === 0 ? "\u2665" : (i % 3 === 1 ? "\u2727" : "*"),
        gold: i % 2 === 0,
        size: 13
      });
    }
    this.waves.push({ x: cx, y: h * 0.76, r: 22, maxR: Math.max(w, h) * 0.72, life: 0, maxLife: 2.2, label: "\u043c\u0440\u0440\u0440 \u2665" });
    for (const eye of this.horizonEyes) eye.glow = 1.0;
    this.addRipple(cx, waterY + 26, 1.5);
    this.addRipple(cx, h * 0.80, 1.3);
  }

  setPurrBoost(level) {
    this.purrBoost = clamp(level, 0, 1);
  }

  setPointer(x, y, w, h, active = true) {
    this.pointer.x = clamp(x / Math.max(1, w), 0, 1);
    this.pointer.y = clamp(y / Math.max(1, h), 0, 1);
    this.pointer.px = x;
    this.pointer.py = y;
    this.pointer.active = active;
    if (active) {
      this.trail.push({
        x, y, life: 0, maxLife: 0.55,
        char: Math.random() < 0.22 ? "\u2727" : Math.random() < 0.5 ? "*" : "\u00b7"
      });
      if (this.trail.length > 32) this.trail.shift();
    }
  }

  addRipple(x, y, power = 1.0) {
    this.ripples.push({ x, y, r: 4, maxR: 95 * power + Math.random() * 45, life: 0, maxLife: 2.2 });
    if (this.ripples.length > 14) this.ripples.shift();
  }

  onWaterTap(x, y, w, h) {
    this.addRipple(x, y, 1.15);
    this.koi.targetX = clamp(x / w, 0.14, 0.86);
    for (let i = 0; i < 6; i++) {
      this.embers.push({
        x: x + (Math.random() - 0.5) * 20, y,
        vx: (Math.random() - 0.5) * 70, vy: -35 - Math.random() * 55,
        life: 0, maxLife: 0.9 + Math.random() * 0.5,
        char: i % 2 === 0 ? "\u00b0" : "~", gold: true, size: 11
      });
    }
  }

  update(dt, w, h) {
    this.time += dt;
    this.callPulse = Math.max(0, this.callPulse - dt * 0.5);
    if (this.superPurrTimer > 0) {
      this.superPurrTimer = Math.max(0, this.superPurrTimer - dt);
      const el = 6.0 - this.superPurrTimer;
      this.superPurr = smooth(0, 0.55, el) * (1 - smooth(3.6, 6.0, el));
    } else {
      this.superPurr = 0;
    }

    if (this.mode === "bloom") {
      this.bloomClock += dt;
    } else {
      this.meltClock += dt;
      if (this.meltClock > 2.4) {
        this.mode = "bloom";
        this.bloomClock = 0;
        this.meltClock = 0;
      }
    }

    const spawnProb = (this.ecoMode ? 0.14 : 0.24) + this.purrBoost * 0.20 + this.superPurr * 0.30;
    if (this.mode === "bloom" && this.bloomClock > 2.4 && Math.random() < spawnProb) {
      const waterY = h * 0.70;
      const fov = Math.min(w * 1.38, h * 0.88, 1060);
    const gs = clamp(fov / 680, 0.58, 1.55);
      const bloomY = waterY - (1.92 * fov) / 5.4;
      const isWord = Math.random() < 0.42;
      this.embers.push({
        x: w * 0.5 + (Math.random() - 0.5) * Math.min(w * 0.52, 320),
        y: bloomY + (Math.random() - 0.5) * 95,
        vx: (Math.random() - 0.5) * 26,
        vy: -16 - Math.random() * 28,
        life: 0,
        maxLife: 3.4 + Math.random() * 2.4,
        char: isWord
          ? this.phrases[Math.floor(Math.random() * this.phrases.length)]
          : (Math.random() < 0.35 ? "\u2727" : Math.random() < 0.65 ? "\u00b7" : "\u2665"),
        gold: Math.random() < 0.32,
        size: isWord ? 12 : 9 + Math.random() * 5
      });
      if (this.embers.length > (this.ecoMode ? 80 : 135)) this.embers.shift();
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      e.x += e.vx * dt + Math.sin(this.time * 2.1 + i) * 10 * dt;
      e.y += e.vy * dt; 
      if (e.drag) { const d = Math.exp(-e.drag * dt); e.vx *= d; e.vy *= d; }
      if (this.mode === "melt") e.vy += 42 * dt;
      if (e.life >= e.maxLife) this.embers.splice(i, 1);
    }

    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life += dt;
      if (this.trail[i].life >= this.trail[i].maxLife) this.trail.splice(i, 1);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.life += dt;
      rp.r = lerp(4, rp.maxR, smooth(0, 1, rp.life / rp.maxLife));
      if (rp.life >= rp.maxLife) this.ripples.splice(i, 1);
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.life += dt;
      wv.r = lerp(24, wv.maxR, smooth(0, 1, wv.life / wv.maxLife));
      if (wv.life >= wv.maxLife) this.waves.splice(i, 1);
    }

    for (const eye of this.horizonEyes) eye.glow = Math.max(0, eye.glow - dt * 0.22);

    this.koi.phase += dt * 4.2;
    const dx = this.koi.targetX - this.koi.x;
    if (Math.abs(dx) < 0.04) this.koi.targetX = 0.14 + Math.random() * 0.72;
    this.koi.vx = lerp(this.koi.vx, Math.sign(dx) * (0.095 + this.superPurr * 0.06), dt * 1.4);
    this.koi.x += this.koi.vx * dt;
    this.koi.y = 0.81 + Math.sin(this.time * 0.65) * 0.04;
    this.updateHotspots(dt, w, h);
  }

  drawAurora(actx, w, waterY) {
    if (this.ecoMode) return;
    actx.save();
    actx.globalCompositeOperation = "screen";

    const bands = [
      { baseY: waterY * 0.23, amp: 24, freq: 0.0038, speed: 0.34, h: waterY * 0.30, cTop: "rgba(50, 235, 185, 0.24)", cBot: "rgba(80, 155, 245, 0.12)" },
      { baseY: waterY * 0.31, amp: 18, freq: 0.0052, speed: -0.24, h: waterY * 0.24, cTop: "rgba(185, 85, 225, 0.16)", cBot: "rgba(65, 215, 190, 0.08)" }
    ];

    const step = Math.max(28, Math.round(w / 22));
    for (const b of bands) {
      const grad = actx.createLinearGradient(0, b.baseY - b.h * 0.7, 0, b.baseY + b.h * 0.7);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.38, b.cTop);
      grad.addColorStop(0.72, b.cBot);
      grad.addColorStop(1, "rgba(0,0,0,0)");

      actx.fillStyle = grad;
      actx.beginPath();
      for (let x = 0; x <= w + step; x += step) {
        const y = b.baseY + Math.sin(x * b.freq + this.time * b.speed) * b.amp
                          + Math.cos(x * b.freq * 1.65 - this.time * b.speed * 0.7) * (b.amp * 0.42);
        if (x === 0) actx.moveTo(x, y - b.h * 0.52);
        else actx.lineTo(x, y - b.h * 0.52);
      }
      for (let x = w + step; x >= 0; x -= step) {
        const y = b.baseY + Math.sin(x * b.freq + this.time * b.speed) * b.amp
                          + Math.cos(x * b.freq * 1.65 - this.time * b.speed * 0.7) * (b.amp * 0.42);
        actx.lineTo(x, y + b.h * 0.52);
      }
      actx.closePath();
      actx.fill();
    }

    const rays = 10;
    for (let i = 0; i < rays; i++) {
      const rx = ((i + 0.5) / rays) * w + Math.sin(this.time * 0.45 + i * 1.3) * 18;
      const waveY = waterY * 0.24 + Math.sin(rx * 0.0038 + this.time * 0.34) * 24;
      const rayH = waterY * (0.20 + 0.07 * Math.sin(this.time * 0.9 + i));
      const rayW = Math.max(22, w / 22);
      const rg = actx.createLinearGradient(0, waveY - rayH, 0, waveY + rayH * 0.4);
      const alpha = (0.08 + 0.05 * Math.sin(this.time * 1.2 + i * 2.1)) * (1 + this.superPurr * 1.45);
      rg.addColorStop(0, "rgba(0,0,0,0)");
      rg.addColorStop(0.55, i % 3 === 0 ? `rgba(175, 105, 240, ${alpha})` : `rgba(70, 240, 190, ${alpha})`);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      actx.fillStyle = rg;
      actx.fillRect(rx - rayW * 0.5, waveY - rayH, rayW, rayH * 1.4);
    }

    actx.restore();
  }

  drawMoon(actx, w, h) {
    const mx = w * 0.19;
    const my = Math.max(88, h * 0.19);
    const r = Math.min(w, h) * 0.048;

    const halo = actx.createRadialGradient(mx, my, r * 0.3, mx, my, r * 3.1);
    halo.addColorStop(0, "rgba(255, 226, 195, 0.24)");
    halo.addColorStop(0.5, "rgba(255, 195, 175, 0.07)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    actx.globalAlpha = 1;
    actx.fillStyle = halo;
    actx.fillRect(mx - r * 3.2, my - r * 3.2, r * 6.4, r * 6.4);

    const size = Math.ceil(r * 2.6);
    if (this.moonCanvas.width !== size || this.moonCanvas.height !== size) {
      this.moonCanvas.width = size;
      this.moonCanvas.height = size;
      const mctx = this.moonCtx;
      const mc = size * 0.5;
      mctx.clearRect(0, 0, size, size);
      mctx.globalCompositeOperation = "source-over";
      mctx.fillStyle = "#fff5e4";
      mctx.beginPath();
      mctx.arc(mc, mc, r, 0, TAU);
      mctx.fill();
      mctx.globalCompositeOperation = "destination-out";
      mctx.beginPath();
      mctx.arc(mc + r * 0.44, mc - r * 0.16, r, 0, TAU);
      mctx.fill();
      mctx.globalCompositeOperation = "source-over";
    }
    actx.drawImage(this.moonCanvas, mx - size * 0.5, my - size * 0.5);
  }

  drawHorizonTrees(actx, w, h, waterY) {
    actx.fillStyle = "#10040e";
    for (const tr of this.trees) {
      const tx = tr.x * w;
      actx.beginPath();
      actx.moveTo(tx - tr.w * w, waterY);
      actx.lineTo(tx, waterY - tr.h * h);
      actx.lineTo(tx + tr.w * w, waterY);
      actx.closePath();
      actx.fill();
    }
  }

  // Скалярная оптимизированная drawLily с переиспользуемым пулом (0 аллокаций на точку)
  drawLily(ctx, cx, waterY, fov, camDist, offsetX, offsetZ, scale, yawOffset, delay, alphaMul) {
    const isMain = scale > 0.85;
    const gs = clamp(fov / 680, 0.58, 1.55);
    const meltFade = this.mode === "melt" ? 1 - smooth(0.0, 1.3, this.meltClock) : 1;
    const finalAlpha = alphaMul * meltFade;
    if (finalAlpha <= 0.02) return;

    const tOpen = this.bloomClock - delay;
    const stemGrow = smooth(0.0, 1.9, this.bloomClock - delay * 0.4);
    if (stemGrow <= 0.01) return;

    const breeze = Math.sin(this.time * 1.15 + offsetX) * (0.07 + this.purrBoost * 0.04);
    const spin = yawOffset + this.time * 0.12 + (this.pointer.x - 0.5) * 0.45;
    const cSpin = Math.cos(spin);
    const sSpin = Math.sin(spin);
    const stemHeight = 1.92 * scale * stemGrow;
    const invStemH = Math.max(0.2, stemHeight);

    const col = this.tmpCol;
    const stemSegs = isMain ? 26 : 16;
    let hasPrev = false, prevX = 0, prevY = 0;

    for (let i = 0; i <= stemSegs; i++) {
      const s = i / stemSegs;
      const rx = Math.sin(s * Math.PI) * 0.12 * scale;
      const ly = s * stemHeight;
      const wx = rx * cSpin + offsetX + (ly / invStemH) * breeze;
      const pz = -rx * sSpin + offsetZ + camDist;
      if (pz <= 0.15) { hasPrev = false; continue; }
      const sc = fov / pz;
      const sx = cx + wx * sc;
      const sy = waterY - ly * sc;
      if (hasPrev) {
        const ch = strokeChar(sx - prevX, sy - prevY);
        const sz = (isMain ? 15 : 11) * (1 - s * 0.15) * gs;
        if (!this.ecoMode) {
          fillRamp(STEM_PALETTE, s * 0.45, col);
          this.atlas.draw(ctx, ch, sx - (isMain ? 3.4 : 1.9) * gs, sy, sz - 2 * gs, col, finalAlpha * 0.70, false);
          this.atlas.draw(ctx, ch, sx + (isMain ? 3.4 : 1.9) * gs, sy, sz - 2 * gs, col, finalAlpha * 0.70, false);
        }
        fillRamp(STEM_PALETTE, s * 0.9 + 0.12, col);
        this.atlas.draw(ctx, ch, sx, sy, sz, col, finalAlpha * 0.96, true);
      }
      prevX = sx; prevY = sy; hasPrev = true;
    }

    const headY = stemHeight;
    const open = smooth(0.0, 2.6, tOpen - 0.85);

    if (open > 0.02) {
      const pz = offsetZ + camDist;
      if (pz > 0.15) {
        const sc = fov / pz;
        const centerX = cx + (offsetX + (headY / invStemH) * breeze) * sc;
        const centerY = waterY - (headY + 0.1) * sc;
        const rad = (isMain ? 165 + this.purrBoost * 50 : 95) * (0.45 + 0.55 * open) * gs;
        const gr = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, rad);
        gr.addColorStop(0, `rgba(255, 38, 86, ${(isMain ? 0.34 : 0.22) * finalAlpha * open})`);
        gr.addColorStop(0.5, `rgba(255, 92, 130, ${(isMain ? 0.13 : 0.08) * finalAlpha * open})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = gr;
        ctx.fillRect(centerX - rad, centerY - rad, rad * 2, rad * 2);
      }
    }

    let count = 0;
    const pool = this.drawPool;
    const pushItem = (z, x, y, ch, sz, r, g, b, a) => {
      let item = pool[count];
      if (!item) {
        item = { z: 0, x: 0, y: 0, ch: "", sz: 10, rgb: [0, 0, 0], a: 1 };
        pool[count] = item;
      }
      item.z = z; item.x = x; item.y = y; item.ch = ch; item.sz = sz;
      item.rgb[0] = r; item.rgb[1] = g; item.rgb[2] = b; item.a = a;
      count++;
    };

    if (open > 0.04) {
      const coreDots = isMain ? 22 : 10;
      for (let i = 0; i < coreDots; i++) {
        const a = (i / coreDots) * TAU + this.time * 0.2;
        const r = ((isMain ? 0.11 : 0.08) + (i % 3) * 0.04) * scale;
        const rx = Math.cos(a) * r, rz = Math.sin(a) * r;
        const ly = headY + 0.05 + (i % 2) * 0.09;
        const wx = rx * cSpin + rz * sSpin + offsetX + (ly / invStemH) * breeze;
        const pz = -rx * sSpin + rz * cSpin + offsetZ + camDist;
        if (pz <= 0.15) continue;
        const sc = fov / pz;
        const isG = i % 4 === 0;
        fillRamp(isG ? GOLD_PALETTE : RED_PALETTE, isG ? 0.78 : 0.65, col);
        pushItem(pz, cx + wx * sc, waterY - ly * sc, isG ? "*" : "@", (isMain ? 12 : 9) * gs, col[0], col[1], col[2], finalAlpha * 0.85 * open);
      }
    }

    const lanes5 = [-1, -0.5, 0, 0.5, 1];
    const lanes3 = [-0.75, 0, 0.75];

    for (const pet of this.petals) {
      const pOpen = smooth(0.0, 2.8, tOpen - 0.85 - pet.delay);
      const ca = Math.cos(pet.baseAngle), sa = Math.sin(pet.baseAngle);
      const rad = pet.spread * (0.14 + 0.94 * pOpen);
      const curl = pet.curl * pOpen;

      const p1x = ca * rad * 0.36, p1y = headY + pet.lift + 0.16 * (1 - pOpen), p1z = sa * rad * 0.36;
      const p2x = ca * rad * 0.92, p2y = headY + 0.22 - curl * 0.20, p2z = sa * rad * 0.92;
      const p3x = ca * (rad * 1.18), p3y = headY - curl * 0.68, p3z = sa * (rad * 1.18);

      const steps = isMain ? (this.ecoMode ? 16 : 22) : 12;
      const lanes = isMain ? (this.ecoMode ? lanes3 : lanes5) : lanes3;
      let hasCPrev = false, cPrevX = 0, cPrevY = 0;

      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const mt = 1 - u, mt2 = mt * mt, u2 = u * u;
        const w1 = 3 * mt2 * u, w2 = 3 * mt * u2, w3 = u2 * u;

        const bx = w1 * p1x + w2 * p2x + w3 * p3x;
        const by = mt2 * mt * headY + w1 * p1y + w2 * p2y + w3 * p3y;
        const bz = w1 * p1z + w2 * p2z + w3 * p3z;
        const wave = Math.sin(u * Math.PI * 3.2 + this.time * 2.1 + pet.wave) * 0.032 * pOpen;
        const wEnv = Math.sin(u * Math.PI) * pet.width * (0.35 + 0.72 * pOpen);

        const cRx = bx * scale, cRz = bz * scale, cLy = by + wave;
        const cPz = -cRx * sSpin + cRz * cSpin + offsetZ + camDist;
        if (cPz <= 0.15) { hasCPrev = false; continue; }
        const cSc = fov / cPz;
        const cSx = cx + (cRx * cSpin + cRz * sSpin + offsetX + (cLy / invStemH) * breeze) * cSc;
        const cSy = waterY - cLy * cSc;

        const spineChar = hasCPrev ? strokeChar(cSx - cPrevX, cSy - cPrevY) : "*";
        const glowBase = clamp(u * 0.78 + this.purrBoost * 0.2 + this.callPulse * 0.16 + pet.ring * 0.12, 0, 1);

        for (let li = 0; li < lanes.length; li++) {
          const lane = lanes[li];
          const distEdge = Math.abs(lane);
          if (!isMain && distEdge > 0 && (u < 0.16 || u > 0.88)) continue;
          if (isMain && distEdge > 0.6 && (u < 0.12 || u > 0.92)) continue;

          let sx, sy, pz;
          if (lane === 0) {
            sx = cSx; sy = cSy; pz = cPz;
          } else {
            const off = lane * wEnv;
            const rx = (bx - sa * off) * scale, rz = (bz + ca * off) * scale;
            const ly = cLy + distEdge * 0.045 * pOpen;
            pz = -rx * sSpin + rz * cSpin + offsetZ + camDist;
            if (pz <= 0.15) continue;
            const sc = fov / pz;
            sx = cx + (rx * cSpin + rz * sSpin + offsetX + (ly / invStemH) * breeze) * sc;
            sy = waterY - ly * sc;
          }

          let ch;
          if (lane === 0) ch = u > 0.82 ? "*" : (k % 2 === 0 ? "#" : spineChar);
          else if (distEdge >= 0.9) ch = u > 0.5 ? "~" : "*";
          else ch = u > 0.62 ? "#" : (u > 0.28 ? "%" : "+");

          fillRamp(RED_PALETTE, clamp(glowBase + distEdge * 0.22 - 0.1, 0, 1), col);
          const sz = (isMain ? (10 + u * 6.5 - distEdge * 1.6) : (8.5 + u * 3.5 - distEdge * 1.0)) * gs;
          const alpha = finalAlpha * (lane === 0 ? 0.96 : (distEdge > 0.7 ? 0.68 : 0.84));
          pushItem(pz, sx, sy, ch, sz, col[0], col[1], col[2], alpha);
        }
        cPrevX = cSx; cPrevY = cSy; hasCPrev = true;
      }
    }

    const stStride = isMain ? (this.ecoMode ? 2 : 1) : 2;
    for (let si = 0; si < this.stamens.length; si += stStride) {
      const st = this.stamens[si];
      const sOpen = smooth(0.0, 2.6, tOpen - 0.85 - st.delay);
      if (sOpen <= 0.02) continue;
      const ca = Math.cos(st.baseAngle), sa = Math.sin(st.baseAngle);
      const sway = Math.sin(this.time * 1.85 + st.phase) * 0.055;
      const rLen = st.len * (0.20 + 0.80 * sOpen);
      const lift = st.lift * (0.30 + 0.70 * sOpen);

      const p1x = ca * rLen * 0.36, p1y = headY + lift * 0.52, p1z = sa * rLen * 0.36;
      const p2x = ca * rLen * 0.82, p2y = headY + lift * 0.92, p2z = sa * rLen * 0.82;
      const p3x = ca * (rLen * 1.05) + sway, p3y = headY + lift * 1.02, p3z = sa * (rLen * 1.05);

      const steps = isMain ? 18 : 10;
      let hasSPrev = false, sPrevX = 0, sPrevY = 0;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const mt = 1 - u, mt2 = mt * mt, u2 = u * u;
        const w1 = 3 * mt2 * u, w2 = 3 * mt * u2, w3 = u2 * u;

        const rx = (w1 * p1x + w2 * p2x + w3 * p3x) * scale;
        const ly = mt2 * mt * headY + w1 * p1y + w2 * p2y + w3 * p3y;
        const rz = (w1 * p1z + w2 * p2z + w3 * p3z) * scale;

        const pz = -rx * sSpin + rz * cSpin + offsetZ + camDist;
        if (pz <= 0.15) { hasSPrev = false; continue; }
        const sc = fov / pz;
        const sx = cx + (rx * cSpin + rz * sSpin + offsetX + (ly / invStemH) * breeze) * sc;
        const sy = waterY - ly * sc;

        const isTip = k === steps;
        const ch = isTip ? "\u2727" : (hasSPrev ? strokeChar(sx - sPrevX, sy - sPrevY) : "/");
        if (isTip) fillRamp(GOLD_PALETTE, 0.94, col);
        else fillRamp(RED_PALETTE, 0.45 + u * 0.46, col);

        pushItem(pz, sx, sy, ch, (isTip ? (isMain ? 14 : 10) : (isMain ? 10 : 8)) * gs, col[0], col[1], col[2], finalAlpha * (isTip ? 0.98 : 0.46 + u * 0.42));
        sPrevX = sx; sPrevY = sy; hasSPrev = true;
      }
    }

    const active = pool.slice(0, count);
    active.sort((a, b) => b.z - a.z);
    for (let i = 0; i < count; i++) {
      const d = active[i];
      this.atlas.draw(ctx, d.ch, d.x, d.y, d.sz, d.rgb, d.a, true);
    }
  }

  render(ctx, w, h) {
    const waterY = Math.round(h * 0.70);
    const fov = Math.min(w * 1.38, h * 0.88, 1060);
    const gs = clamp(fov / 680, 0.58, 1.55);
    const camDist = 5.4;

    if (this.cachedW !== w || this.cachedH !== h) {
      this.cachedW = w; this.cachedH = h;
      this.skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
      this.skyGrad.addColorStop(0, "#040107");
      this.skyGrad.addColorStop(0.58, "#0f0410");
      this.skyGrad.addColorStop(1, "#2a091c");
      this.waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
      this.waterGrad.addColorStop(0, "#240818");
      this.waterGrad.addColorStop(0.28, "#0d030c");
      this.waterGrad.addColorStop(1, "#030105");
    }

    if (this.aboveCanvas.width !== Math.ceil(w) || this.aboveCanvas.height !== waterY) {
      this.aboveCanvas.width = Math.max(1, Math.ceil(w));
      this.aboveCanvas.height = Math.max(1, waterY);
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = this.skyGrad;
    ctx.fillRect(0, 0, w, waterY);
    ctx.fillStyle = this.waterGrad;
    ctx.fillRect(0, waterY, w, h - waterY);

    for (const st of this.stars) {
      const tw = 0.35 + 0.65 * Math.sin(this.time * st.speed + st.phase);
      this.atlas.draw(ctx, st.char, st.x * w, st.y * waterY, st.size * gs, [255, 228, 240], tw * 0.6, false);
    }

    const actx = this.aboveCtx;
    actx.setTransform(1, 0, 0, 1, 0, 0);
    actx.clearRect(0, 0, this.aboveCanvas.width, this.aboveCanvas.height);

    this.drawAurora(actx, w, waterY);
    if (this.superPurr > 0.01) {
      const sg = actx.createRadialGradient(w * 0.5, waterY * 0.44, 12, w * 0.5, waterY * 0.44, Math.max(w, waterY) * 0.62);
      sg.addColorStop(0, `rgba(255, 212, 121, ${0.26 * this.superPurr})`);
      sg.addColorStop(0.45, `rgba(255, 85, 145, ${0.18 * this.superPurr})`);
      sg.addColorStop(1, "rgba(0,0,0,0)");
      actx.fillStyle = sg;
      actx.fillRect(0, 0, w, waterY);
    }
    this.drawMoon(actx, w, h);
    this.drawHorizonTrees(actx, w, h, waterY);

    const meltFade = this.mode === "melt" ? 1 - smooth(0.3, 1.8, this.meltClock) : 1;
    for (const bg of this.bgFlowers) {
      const g = smooth(0, 1.2, this.bloomClock - bg.delay) * meltFade;
      if (g <= 0.02) continue;
      const bx = bg.x * w;
      const topY = waterY - bg.height * h * g;
      this.atlas.draw(actx, "|", bx, (waterY + topY) * 0.5, 9 * gs, [78, 24, 44], 0.34 * g, false);
      for (let k = 0; k < bg.petals; k++) {
        const a = (k / bg.petals) * TAU + bg.phase;
        this.atlas.draw(actx, k % 2 === 0 ? "#" : "*", bx + Math.cos(a) * 18 * g * gs, topY + Math.sin(a) * 9 * g * gs, 9 * gs, [195, 38, 76], 0.32 * g, false);
      }
    }

    if (!this.ecoMode) {
      for (const sl of this.sideLilies) {
        this.drawLily(actx, w * 0.5, waterY, fov, camDist, sl.x, sl.z, sl.scale, sl.yaw, sl.delay, 0.64);
      }
    }
    this.drawLily(actx, w * 0.5, waterY, fov, camDist, 0, 0, 1.0, 0, 0.1, 1.0);

    ctx.globalAlpha = 1;
    ctx.drawImage(this.aboveCanvas, 0, 0);

    const reflH = h - waterY;
    const strip = this.ecoMode ? Math.max(10, Math.round(reflH / 28)) : Math.max(6, Math.round(reflH / 48));
    for (let dy = 0; dy < reflH; dy += strip) {
      const t = dy / reflH;
      const srcY = waterY - dy - strip;
      if (srcY < 0) break;
      const waveAmp = 2.2 + t * 11.0 + this.callPulse * 5.0;
      const shiftX = Math.sin(dy * 0.16 + this.time * 2.8) * waveAmp;
      ctx.globalAlpha = (1 - t) * 0.48;
      ctx.drawImage(this.aboveCanvas, 0, srcY, w, strip, shiftX, waterY + dy, w, strip);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255, 110, 150, 0.20)";
    ctx.fillRect(0, waterY - 1, w, 2);

    // Глаза на горизонте (без тяжёлого shadowBlur — мягкий ореол полупрозрачным кругом)
    for (const eye of this.horizonEyes) {
      const g = Math.max(0.14, eye.glow);
      const blink = Math.sin(this.time * 2.1 + eye.blinkPhase) > 0.96;
      const ex = eye.x * w, ey = eye.y * h;
      const ry = blink ? 0.8 : 2.8 + eye.glow * 2.2;
      ctx.fillStyle = `rgba(${eye.color[0]},${eye.color[1]},${eye.color[2]},${g * 0.22})`;
      ctx.beginPath();
      ctx.arc(ex - 6 * gs, ey, 7 * gs, 0, TAU);
      ctx.arc(ex + 6 * gs, ey, 7 * gs, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(${eye.color[0]},${eye.color[1]},${eye.color[2]},${g * 0.88})`;
      ctx.beginPath();
      ctx.ellipse(ex - 6 * gs, ey, 3.2 * gs, ry * gs, 0, 0, TAU);
      ctx.ellipse(ex + 6 * gs, ey, 3.2 * gs, ry * gs, 0, 0, TAU);
      ctx.fill();
    }

    const kx = this.koi.x * w, ky = this.koi.y * h;
    const dir = this.koi.vx >= 0 ? 1 : -1;
    const col = this.tmpCol;
    for (let i = 0; i < 6; i++) {
      const ch = i === 0 ? (dir > 0 ? ">" : "<") : i === 5 ? "~" : i === 1 ? "o" : "=";
      fillRamp(GOLD_PALETTE, 1 - i * 0.16, col);
      this.atlas.draw(ctx, ch, kx - dir * i * 9 * gs, ky + Math.sin(this.koi.phase - i * 0.75) * (3 + i * 0.8) * gs, (13 - i * 0.8) * gs, col, 0.84 - i * 0.08, true);
    }

    ctx.lineWidth = Math.max(1.2, 1.4 * gs);
    for (const rp of this.ripples) {
      const a = (1 - rp.life / rp.maxLife) * 0.75;
      ctx.strokeStyle = `rgba(255, 165, 195, ${a})`;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, TAU);
      ctx.stroke();
    }

    for (const wv of this.waves) {
      const a = 1 - wv.life / wv.maxLife;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 212, 121, ${a * 0.55})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(wv.x, wv.y, wv.r, Math.PI, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `700 ${Math.round(13 * gs)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = `rgba(255, 226, 155, ${a * 0.85})`;
      ctx.textAlign = "center";
      ctx.fillText(wv.label || "\u043a\u0441-\u043a\u0441-\u043a\u0441", wv.x, wv.y - wv.r * 0.82);
      ctx.restore();
    }

    ctx.font = `600 ${Math.round(13 * gs)}px "JetBrains Mono", "Yu Gothic", "Hiragino Sans", "Microsoft YaHei", "Malgun Gothic", sans-serif`;
    ctx.textAlign = "center";
    for (const e of this.embers) {
      const t = e.life / e.maxLife;
      const a = Math.sin(Math.min(1, t) * Math.PI);
      const rgb = e.gold ? [255, 224, 130] : [255, 125, 160];
      if (e.char.length > 1) {
        ctx.globalAlpha = a * 0.92;
        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.fillText(e.char, e.x, e.y);
      } else {
        this.atlas.draw(ctx, e.char, e.x, e.y, e.size * gs, rgb, a * 0.92, true);
      }
    }

    for (const tr of this.trail) {
      this.atlas.draw(ctx, tr.char, tr.x, tr.y, 12 * gs, [255, 228, 155], (1 - tr.life / tr.maxLife) * 0.85, true);
    }

    ctx.globalAlpha = 1;
  }
}