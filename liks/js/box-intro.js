import { TAU, clamp, lerp, smooth, spring, rotateX, rotateY, project3D, createRng } from "./math.js";

const TONE = ".:-=+*#%@";

export class BoxIntro {
  constructor(atlas) {
    this.atlas = atlas;
    this.rng = createRng(2026);
    this.stars = [];
    this.sparks = [];
    this.reset();
    this.buildStars();
    this.loadSticker();
  }

  buildStars() {
    this.stars = [];
    for (let i = 0; i < 85; i++) {
      this.stars.push({
        x: this.rng(),
        y: this.rng(),
        phase: this.rng() * TAU,
        speed: 0.8 + this.rng() * 1.8,
        char: this.rng() < 0.25 ? "\u2727" : this.rng() < 0.6 ? "*" : ".",
        size: this.rng() < 0.2 ? 12 : 9
      });
    }
  }

  loadSticker() {
    this.stickerCanvas = null;
    this.stickerReady = false;
    const img = new Image();
    img.onload = () => {
      const sz = 256;
      const c = document.createElement("canvas");
      c.width = sz;
      c.height = sz;
      const sctx = c.getContext("2d");
      sctx.drawImage(img, 0, 0, sz, sz);
      this.stickerCanvas = c;
      this.stickerReady = true;
    };
    img.src = "./assets/favicon.svg?v=3";
  }

  // Перспективная отрисовка стикера на передней грани (z = -S) с поворотом и 3D-полосами
  drawSticker3D(ctx, xform, xformN, cx, cy, fov, camDist, S, stCX, stCY, stHalf, stCos, stSin, fade) {
    if (!this.stickerReady || !this.stickerCanvas || fade <= 0.01) return;
    if (xformN([0, 0, -1])[2] > 0) return;

    const src = this.stickerCanvas;
    const imgW = src.width;
    const imgH = src.height;
    const strips = 22;
    const zPos = -S - 0.008;

    const toPt = (lx, ly) => [
      stCX + lx * stCos + ly * stSin,
      stCY - lx * stSin + ly * stCos,
      zPos
    ];

    ctx.save();
    ctx.globalAlpha = fade;

    for (let i = 0; i < strips; i++) {
      const t0 = i / strips;
      const t1 = (i + 1) / strips;
      const lxL = -stHalf + 2 * stHalf * t0;
      const lxR = -stHalf + 2 * stHalf * t1;

      const pTL = project3D(xform(toPt(lxL, stHalf)), cx, cy, fov, camDist, 0);
      const pTR = project3D(xform(toPt(lxR, stHalf)), cx, cy, fov, camDist, 0);
      const pBL = project3D(xform(toPt(lxL, -stHalf)), cx, cy, fov, camDist, 0);
      const pBR = project3D(xform(toPt(lxR, -stHalf)), cx, cy, fov, camDist, 0);
      if (!pTL || !pTR || !pBL || !pBR) continue;

      const sx0 = t0 * imgW;
      const dsx = (t1 - t0) * imgW;
      const dsy = imgH;

      const pad = (fade >= 0.99 && i < strips - 1) ? 0.65 : 0;
      const edgeLen = Math.hypot(pTR.x - pTL.x, pTR.y - pTL.y) || 1;
      const px = ((pTR.x - pTL.x) / edgeLen) * pad;
      const py = ((pTR.y - pTL.y) / edgeLen) * pad;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTR.x + px, pTR.y + py);
      ctx.lineTo(pBR.x + px, pBR.y + py);
      ctx.lineTo(pBL.x, pBL.y);
      ctx.closePath();
      ctx.clip();

      const a = (pTR.x - pTL.x) / dsx;
      const b = (pTR.y - pTL.y) / dsx;
      const c = (pBL.x - pTL.x) / dsy;
      const d = (pBL.y - pTL.y) / dsy;
      const e = pTL.x - a * sx0;
      const f = pTL.y - b * sx0;

      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(src, sx0, 0, dsx, dsy, sx0, 0, dsx, dsy);
      ctx.restore();
    }

    ctx.restore();
  }
  reset() {
    this.taps = 0;
    this.time = 0;
    this.openProgress = 0;
    this.openTimer = 0;
    this.shakeTime = 10;
    this.opening = false;
    this.done = false;
    this.sparks = [];
  }

  spawnBurst(cx, cy, count = 24, chars = ["\u2665", "\u2661", "\u2727", "*", "+"]) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const spd = 75 + Math.random() * 210;
      this.sparks.push({
        x: cx + (Math.random() - 0.5) * 54,
        y: cy + (Math.random() - 0.5) * 28,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 85,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.95,
        char: chars[Math.floor(Math.random() * chars.length)],
        size: 11 + Math.random() * 9,
        gold: Math.random() < 0.35
      });
    }
  }

  tap(w, h) {
    if (this.opening || this.done) return { taps: this.taps, finished: false };
    this.taps += 1;
    this.shakeTime = 0;

    if (this.taps < 3) {
      this.spawnBurst(w * 0.5, h * 0.46, 14, ["*", "\u00b7", "\u2727", "\u2661"]);
      return { taps: this.taps, finished: false };
    }

    this.opening = true;
    this.openTimer = 0;
    this.spawnBurst(w * 0.5, h * 0.44, 60, [
      "\u2665", "\u2661", "\u2727",
      "\u043c\u044f\u0443",
      "\u6211\u7231\u4f60",
      "\u5927\u597d\u304d",
      "\u044f \u0442\u0435\u0431\u044f \u043b\u044e\u0431\u043b\u044e"
    ]);
    return { taps: this.taps, finished: true };
  }

  update(dt) {
    this.time += dt;
    this.shakeTime += dt;

    if (this.opening) {
      this.openTimer += dt;
      this.openProgress = clamp(this.openTimer / 1.55, 0, 1);
      if (this.openTimer >= 1.6) this.done = true;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 155 * dt;
      if (s.life >= s.maxLife) this.sparks.splice(i, 1);
    }
  }

  render(ctx, w, h) {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "#190616");
    bg.addColorStop(0.55, "#09020b");
    bg.addColorStop(1, "#030106");
    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const fov = Math.min(w * 1.12, h * 0.68, 940);
    const gs = fov / 540;
    const glyphScale = Math.max(0.55, gs * 1.08);

    for (const st of this.stars) {
      const tw = 0.35 + 0.65 * Math.sin(this.time * st.speed + st.phase);
      this.atlas.draw(ctx, st.char, st.x * w, st.y * h, st.size * Math.max(0.75, gs), [255, 215, 232], tw * 0.55, false);
    }

    const fade = this.opening ? 1 - smooth(0.45, 0.98, this.openProgress) : 1;
    if (fade <= 0.01) {
      this.renderSparks(ctx, gs);
      ctx.globalAlpha = 1;
      return;
    }

    const shakeEnv = this.shakeTime < 0.7 ? Math.exp(-6.5 * this.shakeTime) : 0;
    const shakeYaw = Math.sin(this.shakeTime * 46) * 0.08 * shakeEnv;
    const yaw = 0.34 + Math.sin(this.time * 0.44) * 0.16 + shakeYaw;
    const pitch = -0.45 + Math.sin(this.time * 0.68) * 0.025;
    const bob = Math.sin(this.time * 1.8) * 0.03;

    let lidAngle = 0.0;
    if (this.taps === 1) lidAngle = 0.12 * Math.max(0, spring(this.shakeTime * 1.35));
    if (this.taps === 2) lidAngle = 0.62 + 0.02 * Math.sin(this.time * 3.8);
    if (this.opening) lidAngle = lerp(0.62, 1.66, smooth(0, 0.55, this.openProgress));

    const cx = w * 0.5;
    const cy = h * 0.53;
    const camDist = 3.95;
    const S = 0.86;
    const baseB = -0.56;
    const rimT = 0.24;
    const overhang = 0.06;
    const lidPad = S + overhang;
    const lidThick = 0.20;
    const zStart = -(2 * S + overhang);
    const zEnd = overhang;
    const zCenter = (zStart + zEnd) * 0.5;
    const cl = Math.cos(lidAngle);
    const sl = Math.sin(lidAngle);

    const xform = (p) => rotateX(rotateY([p[0], p[1] + bob, p[2]], yaw), pitch);
    const xformN = (n) => rotateX(rotateY(n, yaw), pitch);
    const lidPt = (lx, ly, lz) => [lx, rimT + (ly * cl - lz * sl), S + (ly * sl + lz * cl)];
    const lidN = (n) => [n[0], n[1] * cl - n[2] * sl, n[1] * sl + n[2] * cl];

    const drawQuad = (corners, normal, fillRgb, edgeAlpha = 0.45) => {
      const wn = xformN(normal);
      if (wn[2] > 0) return;
      const pts = corners.map((c) => project3D(xform(c), cx, cy, fov, camDist, 0));
      if (pts.some((p) => !p)) return;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = `rgb(${fillRgb[0]},${fillRgb[1]},${fillRgb[2]})`;
      ctx.strokeStyle = `rgba(255, 118, 152, ${edgeAlpha})`;
      ctx.lineWidth = Math.max(1, 1.3 * gs);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const emitPoint = (target, pos, normal, rgb, size, glow = 0, forcedChar = null, forceAlpha = 1, skipCull = false) => {
      const wn = xformN(normal);
      if (!skipCull && wn[2] > 0) return;
      const pr = project3D(xform(pos), cx, cy, fov, camDist, 0);
      if (!pr) return;
      const frontLight = clamp(-wn[2], 0, 1);
      const topLight = clamp(wn[1], 0, 1);
      const shade = clamp(0.38 + frontLight * 0.56 + topLight * 0.28 + glow, 0.26, 1.25);
      const cIdx = Math.min(TONE.length - 1, Math.max(1, Math.floor(shade * (TONE.length - 2))));
      target.push({
        x: pr.x, y: pr.y, z: pr.z,
        char: forcedChar || TONE[cIdx],
        size: size * glyphScale,
        rgb: [Math.min(255, rgb[0] * shade), Math.min(255, rgb[1] * shade), Math.min(255, rgb[2] * shade)],
        alpha: fade * forceAlpha
      });
    };

    const drawList = (arr) => {
      arr.sort((a, b) => b.z - a.z);
      for (const pt of arr) this.atlas.draw(ctx, pt.char, pt.x, pt.y, pt.size, pt.rgb, pt.alpha, true);
    };

    const redFront = [235, 56, 94];
    const redSide = [196, 38, 74];
    const redLid = [255, 78, 114];
    const redEdge = [255, 162, 186];
    const redInner = [145, 24, 52];
    const goldRib = [255, 214, 118];

    const shadow = ctx.createRadialGradient(cx, cy + fov * 0.24, 18, cx, cy + fov * 0.20, fov * 0.48);
    shadow.addColorStop(0, `rgba(255, 55, 100, ${(this.opening ? 0.34 : 0.22) * fade})`);
    shadow.addColorStop(0.55, `rgba(95, 12, 42, ${0.12 * fade})`);
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    const lidTopWorldN = xformN(lidN([0, 1, 0]));
    const lidTopVisible = lidTopWorldN[2] <= 0;

    // ===== СЛОЙ 1: Тёмная внутренность + бантик позади открытой крышки + внутренняя сторона крышки =====
    const backPts = [];
    if (lidAngle > 0.04) {
      drawQuad([[-S, baseB + 0.02, -S], [S, baseB + 0.02, -S], [S, baseB + 0.02, S], [-S, baseB + 0.02, S]], [0, 1, 0], [8, 2, 7], 0.14);
      drawQuad([[-S, baseB, S], [S, baseB, S], [S, rimT, S], [-S, rimT, S]], [0, 0, -1], [11, 3, 9], 0.18);
      drawQuad([[-S, baseB, -S], [-S, baseB, S], [-S, rimT, S], [-S, rimT, -S]], [1, 0, 0], [9, 2, 8], 0.15);
      drawQuad([[S, baseB, S], [S, baseB, -S], [S, rimT, -S], [S, rimT, S]], [-1, 0, 0], [9, 2, 8], 0.15);

      // Когда верх крышки отвёрнут назад — рисуем бантик ДО крышки, чтобы сама крышка его честно перекрывала!
      if (!lidTopVisible) {
        const bowBehind = [];
        for (let i = 0; i < 28; i++) {
          const t = (i / 28) * TAU;
          const bx = Math.sin(t) * 0.42;
          const by = Math.abs(Math.sin(t * 2)) * 0.26 + lidThick + 0.05;
          const bz = zCenter + Math.cos(t) * 0.13;
          emitPoint(bowBehind, lidPt(bx, by, bz), [0, 0, -1], goldRib, 12, 0.28, "*", 1, true);
        }
        drawList(bowBehind);
      }

      drawQuad(
        [lidPt(-lidPad, 0.01, zStart), lidPt(lidPad, 0.01, zStart), lidPt(lidPad, 0.01, zEnd), lidPt(-lidPad, 0.01, zEnd)],
        lidN([0, -1, 0]),
        [36, 8, 22],
        0.42
      );
      const lInSteps = 14;
      for (let ix = 0; ix < lInSteps; ix++) {
        const lx = -lidPad + (2 * lidPad * ix) / (lInSteps - 1);
        for (let iz = 0; iz < lInSteps; iz++) {
          const lz = lerp(zStart, zEnd, iz / (lInSteps - 1));
          const isRim = ix === 0 || ix === lInSteps - 1 || iz === 0 || iz === lInSteps - 1;
          emitPoint(backPts, lidPt(lx, 0.01, lz), lidN([0, -1, 0]), isRim ? redEdge : redInner, isRim ? 10 : 9, 0.08, isRim ? "+" : ":");
        }
      }
      drawList(backPts);
    }

    // ===== СЛОЙ 2: Котик внутри тёмной коробки =====
    let drawPaws = false;
    if (this.taps >= 2) {
      drawPaws = true;
      const lift = this.opening ? lerp(0, 0.44, smooth(0, 0.45, this.openProgress)) : 0.0;
      const headY = rimT + 0.17 + lift;
      const hz = -0.22;
      const pt = (x, y, z = hz) => project3D(xform([x, y, z]), cx, cy, fov, camDist, 0);

      const earL0 = pt(-0.34, headY + 0.13);
      const earL1 = pt(-0.26, headY + 0.37);
      const earL2 = pt(-0.11, headY + 0.17);
      const headTop = pt(0.0, headY + 0.21);
      const earR0 = pt(0.11, headY + 0.17);
      const earR1 = pt(0.26, headY + 0.37);
      const earR2 = pt(0.34, headY + 0.13);

      const cheekL = pt(-0.37, headY - 0.06);
      const cheekR = pt(0.37, headY - 0.06);
      const chin = pt(0.0, headY - 0.22);

      const eyeL = pt(-0.15, headY + 0.04, hz - 0.02);
      const eyeR = pt(0.15, headY + 0.04, hz - 0.02);
      const blushL = pt(-0.25, headY - 0.04, hz - 0.01);
      const blushR = pt(0.25, headY - 0.04, hz - 0.01);
      const nose = pt(0.0, headY - 0.03, hz - 0.02);
      const smileL = pt(-0.08, headY - 0.07, hz - 0.02);
      const smileM = pt(0.0, headY - 0.06, hz - 0.02);
      const smileR = pt(0.08, headY - 0.07, hz - 0.02);
      const smileBL = pt(-0.04, headY - 0.095, hz - 0.02);
      const smileBR = pt(0.04, headY - 0.095, hz - 0.02);

      const wL1a = pt(-0.27, headY - 0.02); const wL1b = pt(-0.46, headY + 0.01);
      const wL2a = pt(-0.27, headY - 0.06); const wL2b = pt(-0.45, headY - 0.09);
      const wR1a = pt(0.27, headY - 0.02);  const wR1b = pt(0.46, headY + 0.01);
      const wR2a = pt(0.27, headY - 0.06);  const wR2b = pt(0.45, headY - 0.09);

      if (earL0 && earL1 && earL2 && headTop && earR0 && earR1 && earR2 && cheekL && cheekR && chin && eyeL && eyeR && nose) {
        const blink = Math.sin(this.time * 2.6) > 0.96;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.fillStyle = "rgba(38, 18, 36, 0.92)";
        ctx.beginPath();
        ctx.moveTo(cheekL.x, cheekL.y);
        ctx.quadraticCurveTo(earL0.x, earL0.y, earL2.x, earL2.y);
        ctx.quadraticCurveTo(headTop.x, headTop.y, earR0.x, earR0.y);
        ctx.quadraticCurveTo(earR2.x, earR2.y, cheekR.x, cheekR.y);
        ctx.lineTo(chin.x, chin.y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#ffa8c2";
        ctx.lineWidth = 2.0 * gs;
        ctx.beginPath();
        ctx.moveTo(cheekL.x, cheekL.y);
        ctx.lineTo(earL0.x, earL0.y);
        ctx.lineTo(earL1.x, earL1.y);
        ctx.lineTo(earL2.x, earL2.y);
        ctx.quadraticCurveTo(headTop.x, headTop.y, earR0.x, earR0.y);
        ctx.lineTo(earR1.x, earR1.y);
        ctx.lineTo(earR2.x, earR2.y);
        ctx.lineTo(cheekR.x, cheekR.y);
        ctx.stroke();

        if (blushL && blushR) {
          ctx.fillStyle = "rgba(255, 118, 155, 0.42)";
          for (const b of [blushL, blushR]) {
            ctx.beginPath();
            ctx.ellipse(b.x, b.y, 7 * gs, 3.8 * gs, 0, 0, TAU);
            ctx.fill();
          }
        }

        for (const p of [eyeL, eyeR]) {
          if (blink) {
            ctx.strokeStyle = "#ffd88a";
            ctx.lineWidth = 2.2 * gs;
            ctx.beginPath();
            ctx.arc(p.x, p.y + gs, 7 * gs, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.stroke();
          } else {
            ctx.fillStyle = "#ffd97d";
            ctx.beginPath();
            ctx.arc(p.x, p.y, 9.2 * gs, 0, TAU);
            ctx.fill();

            ctx.fillStyle = "#1a0818";
            ctx.beginPath();
            ctx.arc(p.x, p.y + 0.5 * gs, 5.4 * gs, 0, TAU);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(p.x + 2.4 * gs, p.y - 2.3 * gs, 2.3 * gs, 0, TAU);
            ctx.arc(p.x - 1.8 * gs, p.y + 2.1 * gs, 1.1 * gs, 0, TAU);
            ctx.fill();
          }
        }

        ctx.fillStyle = "#ff789e";
        ctx.beginPath();
        ctx.moveTo(nose.x - 4 * gs, nose.y - 2 * gs);
        ctx.lineTo(nose.x + 4 * gs, nose.y - 2 * gs);
        ctx.lineTo(nose.x, nose.y + 3 * gs);
        ctx.closePath();
        ctx.fill();

        if (smileL && smileM && smileR && smileBL && smileBR) {
          ctx.strokeStyle = "#ffc4d6";
          ctx.lineWidth = 1.7 * gs;
          ctx.beginPath();
          ctx.moveTo(smileL.x, smileL.y);
          ctx.quadraticCurveTo(smileBL.x, smileBL.y, smileM.x, smileM.y);
          ctx.quadraticCurveTo(smileBR.x, smileBR.y, smileR.x, smileR.y);
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(255, 195, 215, 0.72)";
        ctx.lineWidth = 1.4 * gs;
        for (const [a, b] of [[wL1a, wL1b], [wL2a, wL2b], [wR1a, wR1b], [wR2a, wR2b]]) {
          if (a && b) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // ===== СЛОЙ 3: Плотные внешние стенки корпуса (21x12) =====
    drawQuad([[-S, baseB, -S], [S, baseB, -S], [S, rimT, -S], [-S, rimT, -S]], [0, 0, -1], [48, 9, 24], 0.55);
    drawQuad([[S, baseB, S], [-S, baseB, S], [-S, rimT, S], [S, rimT, S]], [0, 0, 1], [48, 9, 24], 0.55);
    drawQuad([[-S, baseB, S], [-S, baseB, -S], [-S, rimT, -S], [-S, rimT, S]], [-1, 0, 0], [34, 6, 18], 0.48);
    drawQuad([[S, baseB, -S], [S, baseB, S], [S, rimT, S], [S, rimT, -S]], [1, 0, 0], [34, 6, 18], 0.48);
    drawQuad([[-S, baseB, S], [S, baseB, S], [S, baseB, -S], [-S, baseB, -S]], [0, -1, 0], [24, 4, 12], 0.35);

    const frontPts = [];
    // Стикер: сдвиг вправо на полширины (0.28), -30% размер (0.196), поворот -30° (против часовой)
    const stCX = 0.48;
    const stCY = -0.1;
    const stHalf = 0.196;
    const stRot = (30 * Math.PI) / 180;
    const stCos = Math.cos(stRot);
    const stSin = Math.sin(stRot);
    const inSticker = (ux, vy) => {
      const du = ux - stCX;
      const dv = vy - stCY;
      const lx = du * stCos - dv * stSin;
      const ly = du * stSin + dv * stCos;
      const dx = Math.abs(lx);
      const dy = Math.abs(ly);
      const pad = 0.02;
      if (dx > stHalf + pad || dy > stHalf + pad) return false;
      const r = stHalf * 0.41;
      const qx = dx - (stHalf - r);
      const qy = dy - (stHalf - r);
      if (qx > 0 && qy > 0) return Math.hypot(qx, qy) <= r + pad;
      return true;
    };
    const nx = 21;
    const ny = 12;
    for (let ix = 0; ix < nx; ix++) {
      const u = -S + (2 * S * ix) / (nx - 1);
      const isRib = Math.abs(u) < 0.14;
      const isBorder = ix === 0 || ix === nx - 1;
      for (let iy = 0; iy < ny; iy++) {
        const v = lerp(baseB, rimT, iy / (ny - 1));
        const isRowEdge = iy === 0 || iy === ny - 1;
        const edge = isBorder || isRowEdge;
        const col = isRib ? goldRib : edge ? redEdge : redFront;
        const ch = isRib ? "#" : (edge ? (isBorder && isRowEdge ? "+" : isRowEdge ? "=" : "|") : null);
        const sz = isRib ? 12 : edge ? 11 : 10;
        if (!inSticker(u, v)) emitPoint(frontPts, [u, v, -S], [0, 0, -1], col, sz, isRib ? 0.22 : 0.10, ch);
        emitPoint(frontPts, [u, v, S], [0, 0, 1], col, sz, isRib ? 0.22 : 0.10, ch);
      }
    }
    for (let iz = 0; iz < nx; iz++) {
      const vZ = -S + (2 * S * iz) / (nx - 1);
      const isRib = Math.abs(vZ) < 0.14;
      const isBorder = iz === 0 || iz === nx - 1;
      for (let iy = 0; iy < ny; iy++) {
        const v = lerp(baseB, rimT, iy / (ny - 1));
        const isRowEdge = iy === 0 || iy === ny - 1;
        const edge = isBorder || isRowEdge;
        const col = isRib ? goldRib : edge ? redEdge : redSide;
        const ch = isRib ? "#" : (edge ? (isBorder && isRowEdge ? "+" : isRowEdge ? "=" : "|") : null);
        const sz = isRib ? 12 : edge ? 11 : 10;
        emitPoint(frontPts, [-S, v, vZ], [-1, 0, 0], col, sz, isRib ? 0.18 : 0.08, ch);
        emitPoint(frontPts, [S, v, vZ], [1, 0, 0], col, sz, isRib ? 0.18 : 0.08, ch);
      }
    }

    // ===== СЛОЙ 4: Плотная крышка (17x17) + бантик только когда верх крышки виден =====
    if (lidTopVisible) {
      drawQuad(
        [lidPt(-lidPad, lidThick, zStart), lidPt(lidPad, lidThick, zStart), lidPt(lidPad, lidThick, zEnd), lidPt(-lidPad, lidThick, zEnd)],
        lidN([0, 1, 0]), [68, 12, 32], 0.58
      );
    }
    drawQuad(
      [lidPt(-lidPad, 0, zStart), lidPt(lidPad, 0, zStart), lidPt(lidPad, lidThick, zStart), lidPt(-lidPad, lidThick, zStart)],
      lidN([0, 0, -1]), [52, 10, 26], 0.52
    );
    drawQuad(
      [lidPt(lidPad, 0, zEnd), lidPt(-lidPad, 0, zEnd), lidPt(-lidPad, lidThick, zEnd), lidPt(lidPad, lidThick, zEnd)],
      lidN([0, 0, 1]), [52, 10, 26], 0.52
    );
    drawQuad(
      [lidPt(-lidPad, 0, zEnd), lidPt(-lidPad, 0, zStart), lidPt(-lidPad, lidThick, zStart), lidPt(-lidPad, lidThick, zEnd)],
      lidN([-1, 0, 0]), [38, 7, 20], 0.45
    );
    drawQuad(
      [lidPt(lidPad, 0, zStart), lidPt(lidPad, 0, zEnd), lidPt(lidPad, lidThick, zEnd), lidPt(lidPad, lidThick, zStart)],
      lidN([1, 0, 0]), [38, 7, 20], 0.45
    );

    const lSteps = 17;
    const skirtRows = [0, lidThick * 0.33, lidThick * 0.66, lidThick];
    for (let ix = 0; ix < lSteps; ix++) {
      const lx = -lidPad + (2 * lidPad * ix) / (lSteps - 1);
      const ribX = Math.abs(lx) < 0.14;
      const edgeX = ix === 0 || ix === lSteps - 1;
      if (lidTopVisible) {
        for (let iz = 0; iz < lSteps; iz++) {
          const lz = lerp(zStart, zEnd, iz / (lSteps - 1));
          const ribZ = Math.abs(lz - zCenter) < 0.14;
          const edgeZ = iz === 0 || iz === lSteps - 1;
          const rib = ribX || ribZ;
          const edge = edgeX || edgeZ;
          emitPoint(frontPts, lidPt(lx, lidThick, lz), lidN([0, 1, 0]), rib ? goldRib : edge ? redEdge : redLid, rib ? 11 : 10, rib ? 0.24 : 0.10, rib ? "#" : edge ? "+" : null);
        }
      }
      for (let r = 0; r < skirtRows.length; r++) {
        const ly = skirtRows[r];
        const ch = ribX ? "#" : (r === 0 || r === 3 ? "=" : "*");
        emitPoint(frontPts, lidPt(lx, ly, zStart), lidN([0, 0, -1]), ribX ? goldRib : redFront, ribX ? 11 : 10, ribX ? 0.22 : 0.09, ch);
        emitPoint(frontPts, lidPt(lx, ly, zEnd), lidN([0, 0, 1]), ribX ? goldRib : redFront, ribX ? 11 : 10, ribX ? 0.22 : 0.09, ch);
      }
    }
    for (let iz = 0; iz < lSteps; iz++) {
      const lz = lerp(zStart, zEnd, iz / (lSteps - 1));
      const ribZ = Math.abs(lz - zCenter) < 0.14;
      for (let r = 0; r < skirtRows.length; r++) {
        const ly = skirtRows[r];
        const ch = ribZ ? "#" : (r === 0 || r === 3 ? "=" : "*");
        emitPoint(frontPts, lidPt(-lidPad, ly, lz), lidN([-1, 0, 0]), ribZ ? goldRib : redSide, ribZ ? 11 : 10, ribZ ? 0.2 : 0.07, ch);
        emitPoint(frontPts, lidPt(lidPad, ly, lz), lidN([1, 0, 0]), ribZ ? goldRib : redSide, ribZ ? 11 : 10, ribZ ? 0.2 : 0.07, ch);
      }
    }

    // Бантик рисуем поверх крышки, только пока видна верхняя грань крышки
    if (lidTopVisible) {
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * TAU;
        const bx = Math.sin(t) * 0.42;
        const by = Math.abs(Math.sin(t * 2)) * 0.26 + lidThick + 0.05;
        const bz = zCenter + Math.cos(t) * 0.13;
        emitPoint(frontPts, lidPt(bx, by, bz), lidN([0, 1, 0]), goldRib, 12, 0.34, "*");
      }
    }

    drawList(frontPts);
    this.drawSticker3D(ctx, xform, xformN, cx, cy, fov, camDist, S, stCX, stCY, stHalf, stCos, stSin, fade);

    if (drawPaws && !this.opening) {
      const pawL = project3D(xform([-0.26, rimT, -S - 0.02]), cx, cy, fov, camDist, 0);
      const pawR = project3D(xform([0.26, rimT, -S - 0.02]), cx, cy, fov, camDist, 0);
      if (pawL && pawR) {
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = "#3a1b37";
        ctx.strokeStyle = "#ffa8c2";
        ctx.lineWidth = 1.6 * gs;
        for (const pw of [pawL, pawR]) {
          ctx.beginPath();
          ctx.ellipse(pw.x, pw.y + gs, 11 * gs, 7.5 * gs, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(pw.x - 4 * gs, pw.y + 3 * gs); ctx.lineTo(pw.x - 4 * gs, pw.y + 8 * gs);
          ctx.moveTo(pw.x + 4 * gs, pw.y + 3 * gs); ctx.lineTo(pw.x + 4 * gs, pw.y + 8 * gs);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    this.renderSparks(ctx, gs);
    ctx.globalAlpha = 1;
  }

  renderSparks(ctx, gs = 1) {
    for (const s of this.sparks) {
      const a = 1 - s.life / s.maxLife;
      const rgb = s.gold ? [255, 224, 130] : [255, 115, 155];
      if (s.char.length > 1) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `700 ${Math.round(13 * Math.max(0.7, gs))}px "JetBrains Mono", "Yu Gothic", "Microsoft YaHei", sans-serif`;
        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.textAlign = "center";
        ctx.fillText(s.char, s.x, s.y);
        ctx.restore();
      } else {
        this.atlas.draw(ctx, s.char, s.x, s.y, s.size * Math.max(0.65, gs), rgb, a, true);
      }
    }
  }
}