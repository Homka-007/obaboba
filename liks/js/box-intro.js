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
        size: this.rng() < 0.2 ? 12 : 8
      });
    }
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
      const spd = 65 + Math.random() * 195;
      this.sparks.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: cy + (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 78,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.95,
        char: chars[Math.floor(Math.random() * chars.length)],
        size: 10 + Math.random() * 9,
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
    this.spawnBurst(w * 0.5, h * 0.45, 58, [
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
    bg.addColorStop(0, "#1d0719");
    bg.addColorStop(0.55, "#0a030c");
    bg.addColorStop(1, "#030106");
    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (const st of this.stars) {
      const tw = 0.35 + 0.65 * Math.sin(this.time * st.speed + st.phase);
      this.atlas.draw(ctx, st.char, st.x * w, st.y * h, st.size, [255, 215, 232], tw * 0.55, false);
    }

    const fade = this.opening ? 1 - smooth(0.45, 0.98, this.openProgress) : 1;
    if (fade <= 0.01) {
      this.renderSparks(ctx);
      ctx.globalAlpha = 1;
      return;
    }

    const shakeEnv = this.shakeTime < 0.7 ? Math.exp(-6.5 * this.shakeTime) : 0;
    const shakeYaw = Math.sin(this.shakeTime * 46) * 0.09 * shakeEnv;
    const yaw = 0.42 + Math.sin(this.time * 0.48) * 0.28 + shakeYaw;
    const pitch = -0.46 + Math.sin(this.time * 0.7) * 0.03;
    const bob = Math.sin(this.time * 1.9) * 0.035;

    let lidAngle = 0.0;
    if (this.taps === 1) lidAngle = 0.11 * Math.max(0, spring(this.shakeTime * 1.35));
    if (this.taps === 2) lidAngle = 0.52 + 0.03 * Math.sin(this.time * 4.0);
    if (this.opening) lidAngle = lerp(0.52, 1.66, smooth(0, 0.55, this.openProgress));

    const cx = w * 0.5;
    const cy = h * 0.52;
    const fov = Math.min(w * 0.95, h * 0.62);
    const camDist = 4.25;
    const S = 0.70;
    const baseB = -0.48;
    const rimT = 0.20;
    const overhang = 0.05;
    const lidPad = S + overhang;
    const lidThick = 0.17;
    const zStart = -(2 * S + overhang);
    const zEnd = overhang;
    const zCenter = (zStart + zEnd) * 0.5;
    const cl = Math.cos(lidAngle);
    const sl = Math.sin(lidAngle);

    const xform = (p) => rotateX(rotateY([p[0], p[1] + bob, p[2]], yaw), pitch);
    const xformN = (n) => rotateX(rotateY(n, yaw), pitch);
    const lidPt = (lx, ly, lz) => [lx, rimT + (ly * cl - lz * sl), S + (ly * sl + lz * cl)];
    const lidN = (n) => [n[0], n[1] * cl - n[2] * sl, n[1] * sl + n[2] * cl];

    // Непрозрачная заливка бархатной грани (убирает эффект "прозрачной сетки")
    const drawQuad = (corners, normal, fillRgb, edgeAlpha = 0.45) => {
      const wn = xformN(normal);
      if (wn[2] > 0.02) return;
      const pts = corners.map((c) => project3D(xform(c), cx, cy, fov, camDist, 0));
      if (pts.some((p) => !p)) return;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = `rgb(${fillRgb[0]},${fillRgb[1]},${fillRgb[2]})`;
      ctx.strokeStyle = `rgba(255, 118, 152, ${edgeAlpha})`;
      ctx.lineWidth = 1.2;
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

    const emitPoint = (target, pos, normal, rgb, size, glow = 0, forcedChar = null, forceAlpha = 1) => {
      const wn = xformN(normal);
      if (wn[2] > 0.02) return;
      const pr = project3D(xform(pos), cx, cy, fov, camDist, 0);
      if (!pr) return;
      const frontLight = clamp(-wn[2], 0, 1);
      const topLight = clamp(wn[1], 0, 1);
      const shade = clamp(0.36 + frontLight * 0.56 + topLight * 0.28 + glow, 0.24, 1.25);
      const cIdx = Math.min(TONE.length - 1, Math.max(1, Math.floor(shade * (TONE.length - 2))));
      target.push({
        x: pr.x, y: pr.y, z: pr.z,
        char: forcedChar || TONE[cIdx],
        size,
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
    const redInner = [165, 28, 60];
    const goldRib = [255, 214, 118];

    // Тень под основанием коробки
    const shadow = ctx.createRadialGradient(cx, cy + fov * 0.21, 14, cx, cy + fov * 0.18, fov * 0.44);
    shadow.addColorStop(0, `rgba(255, 55, 100, ${(this.opening ? 0.36 : 0.24) * fade})`);
    shadow.addColorStop(0.55, `rgba(95, 12, 42, ${0.14 * fade})`);
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);

    // ===== СЛОЙ 1: Внутренность коробки + нижняя сторона открытой крышки =====
    const backPts = [];
    if (lidAngle > 0.04) {
      // Внутреннее дно
      drawQuad([[-S, baseB + 0.02, -S], [S, baseB + 0.02, -S], [S, baseB + 0.02, S], [-S, baseB + 0.02, S]], [0, 1, 0], [34, 8, 22], 0.2);
      // Внутренние стенки (задняя и боковые)
      drawQuad([[-S, baseB, S], [S, baseB, S], [S, rimT, S], [-S, rimT, S]], [0, 0, -1], [46, 10, 26], 0.32);
      drawQuad([[-S, baseB, -S], [-S, baseB, S], [-S, rimT, S], [-S, rimT, -S]], [1, 0, 0], [36, 8, 22], 0.25);
      drawQuad([[S, baseB, S], [S, baseB, -S], [S, rimT, -S], [S, rimT, S]], [-1, 0, 0], [36, 8, 22], 0.25);

      // Внутренняя сторона крышки (теперь плотная и чёткая!)
      drawQuad(
        [lidPt(-lidPad, 0.01, zStart), lidPt(lidPad, 0.01, zStart), lidPt(lidPad, 0.01, zEnd), lidPt(-lidPad, 0.01, zEnd)],
        lidN([0, -1, 0]),
        [58, 12, 32],
        0.52
      );
      const lInSteps = 10;
      for (let ix = 0; ix < lInSteps; ix++) {
        const lx = -lidPad + (2 * lidPad * ix) / (lInSteps - 1);
        for (let iz = 0; iz < lInSteps; iz++) {
          const lz = lerp(zStart, zEnd, iz / (lInSteps - 1));
          const isRim = ix === 0 || ix === lInSteps - 1 || iz === 0 || iz === lInSteps - 1;
          emitPoint(backPts, lidPt(lx, 0.01, lz), lidN([0, -1, 0]), isRim ? redEdge : redInner, isRim ? 10 : 9, 0.14, isRim ? "+" : ":");
        }
      }

      // Мягкий луч света, поднимающийся из щели коробки
      const beamP = project3D(xform([0, rimT + 0.12, -0.1]), cx, cy, fov, camDist, 0);
      if (beamP) {
        const gRad = fov * (0.28 + clamp(lidAngle, 0, 1.2) * 0.16);
        const beam = ctx.createRadialGradient(beamP.x, beamP.y, 4, beamP.x, beamP.y - 20, gRad);
        beam.addColorStop(0, `rgba(255, 165, 200, ${0.42 * fade})`);
        beam.addColorStop(0.5, `rgba(255, 70, 120, ${0.14 * fade})`);
        beam.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = beam;
        ctx.fillRect(beamP.x - gRad, beamP.y - gRad - 20, gRad * 2, gRad * 2);
      }

      drawList(backPts);
    }

    // ===== СЛОЙ 2: Выглядывающий котик (прямо внутри коробки, за передней стенкой!) =====
    if (this.taps >= 2) {
      const lift = this.opening ? lerp(0, 0.42, smooth(0, 0.45, this.openProgress)) : 0.0;
      const baseY = rimT + 0.20 + lift;
      const earL = project3D(xform([-0.26, baseY + 0.22, -0.16]), cx, cy, fov, camDist, 0);
      const earR = project3D(xform([0.26, baseY + 0.22, -0.16]), cx, cy, fov, camDist, 0);
      const pL = project3D(xform([-0.20, baseY, -0.20]), cx, cy, fov, camDist, 0);
      const pR = project3D(xform([0.20, baseY, -0.20]), cx, cy, fov, camDist, 0);
      if (pL && pR && earL && earR) {
        const blink = Math.sin(this.time * 2.7) > 0.96;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = "#2c0d24";
        ctx.strokeStyle = "#ff9ab5";
        ctx.lineWidth = 1.8;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (const [ep, side] of [[earL, -1], [earR, 1]]) {
          ctx.beginPath();
          ctx.moveTo(ep.x - side * 12, ep.y + 10);
          ctx.lineTo(ep.x + side * 4, ep.y - 12);
          ctx.lineTo(ep.x + side * 14, ep.y + 12);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = "#ffe58a";
        ctx.shadowColor = "#ffd479";
        ctx.shadowBlur = 16;
        for (const p of [pL, pR]) {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 9, blink ? 1.5 : 10.5, 0, 0, TAU);
          ctx.fill();
          if (!blink) {
            ctx.fillStyle = "#180512";
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, 3.1, 7.2, 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = "#ffe58a";
          }
        }
        ctx.restore();
      }
    }

    // ===== СЛОЙ 3: Внешние стенки корпуса (сплошной бархат + яркие ASCII-символы) =====
    drawQuad([[-S, baseB, -S], [S, baseB, -S], [S, rimT, -S], [-S, rimT, -S]], [0, 0, -1], [48, 9, 24], 0.55);
    drawQuad([[S, baseB, S], [-S, baseB, S], [-S, rimT, S], [S, rimT, S]], [0, 0, 1], [48, 9, 24], 0.55);
    drawQuad([[-S, baseB, S], [-S, baseB, -S], [-S, rimT, -S], [-S, rimT, S]], [-1, 0, 0], [34, 6, 18], 0.48);
    drawQuad([[S, baseB, -S], [S, baseB, S], [S, rimT, S], [S, rimT, -S]], [1, 0, 0], [34, 6, 18], 0.48);
    drawQuad([[-S, baseB, S], [S, baseB, S], [S, baseB, -S], [-S, baseB, -S]], [0, -1, 0], [24, 4, 12], 0.35);

    const frontPts = [];
    const nx = 13;
    const ny = 7;
    for (let ix = 0; ix < nx; ix++) {
      const u = -S + (2 * S * ix) / (nx - 1);
      const isRib = Math.abs(u) < 0.11;
      const isBorder = ix === 0 || ix === nx - 1;
      for (let iy = 0; iy < ny; iy++) {
        const v = lerp(baseB, rimT, iy / (ny - 1));
        const isRowEdge = iy === 0 || iy === ny - 1;
        const edge = isBorder || isRowEdge;
        const col = isRib ? goldRib : edge ? redEdge : redFront;
        const ch = isRib ? "#" : (edge ? (isBorder && isRowEdge ? "+" : isRowEdge ? "=" : "|") : null);
        const sz = isRib ? 11 : edge ? 10 : 9;
        emitPoint(frontPts, [u, v, -S], [0, 0, -1], col, sz, isRib ? 0.22 : 0.08, ch);
        emitPoint(frontPts, [u, v, S], [0, 0, 1], col, sz, isRib ? 0.22 : 0.08, ch);
      }
    }
    for (let iz = 0; iz < nx; iz++) {
      const vZ = -S + (2 * S * iz) / (nx - 1);
      const isRib = Math.abs(vZ) < 0.11;
      const isBorder = iz === 0 || iz === nx - 1;
      for (let iy = 0; iy < ny; iy++) {
        const v = lerp(baseB, rimT, iy / (ny - 1));
        const isRowEdge = iy === 0 || iy === ny - 1;
        const edge = isBorder || isRowEdge;
        const col = isRib ? goldRib : edge ? redEdge : redSide;
        const ch = isRib ? "#" : (edge ? (isBorder && isRowEdge ? "+" : isRowEdge ? "=" : "|") : null);
        const sz = isRib ? 11 : edge ? 10 : 9;
        emitPoint(frontPts, [-S, v, vZ], [-1, 0, 0], col, sz, isRib ? 0.18 : 0.06, ch);
        emitPoint(frontPts, [S, v, vZ], [1, 0, 0], col, sz, isRib ? 0.18 : 0.06, ch);
      }
    }

    // ===== СЛОЙ 4: Внешняя поверхность крышки и её полные бортики =====
    drawQuad(
      [lidPt(-lidPad, lidThick, zStart), lidPt(lidPad, lidThick, zStart), lidPt(lidPad, lidThick, zEnd), lidPt(-lidPad, lidThick, zEnd)],
      lidN([0, 1, 0]), [68, 12, 32], 0.58
    );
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

    const lSteps = 11;
    for (let ix = 0; ix < lSteps; ix++) {
      const lx = -lidPad + (2 * lidPad * ix) / (lSteps - 1);
      const ribX = Math.abs(lx) < 0.11;
      const edgeX = ix === 0 || ix === lSteps - 1;
      for (let iz = 0; iz < lSteps; iz++) {
        const lz = lerp(zStart, zEnd, iz / (lSteps - 1));
        const ribZ = Math.abs(lz - zCenter) < 0.11;
        const edgeZ = iz === 0 || iz === lSteps - 1;
        const rib = ribX || ribZ;
        const edge = edgeX || edgeZ;
        emitPoint(frontPts, lidPt(lx, lidThick, lz), lidN([0, 1, 0]), rib ? goldRib : edge ? redEdge : redLid, rib ? 10 : 9, rib ? 0.24 : 0.08, rib ? "#" : edge ? "+" : null);
      }
      for (const ly of [0, lidThick * 0.5, lidThick]) {
        const ch = ribX ? "#" : (ly === lidThick * 0.5 ? "*" : "=");
        emitPoint(frontPts, lidPt(lx, ly, zStart), lidN([0, 0, -1]), ribX ? goldRib : redFront, ribX ? 10 : 9, ribX ? 0.22 : 0.08, ch);
        emitPoint(frontPts, lidPt(lx, ly, zEnd), lidN([0, 0, 1]), ribX ? goldRib : redFront, ribX ? 10 : 9, ribX ? 0.22 : 0.08, ch);
      }
    }
    for (let iz = 0; iz < lSteps; iz++) {
      const lz = lerp(zStart, zEnd, iz / (lSteps - 1));
      const ribZ = Math.abs(lz - zCenter) < 0.11;
      for (const ly of [0, lidThick * 0.5, lidThick]) {
        const ch = ribZ ? "#" : (ly === lidThick * 0.5 ? "*" : "=");
        emitPoint(frontPts, lidPt(-lidPad, ly, lz), lidN([-1, 0, 0]), ribZ ? goldRib : redSide, ribZ ? 10 : 9, ribZ ? 0.2 : 0.06, ch);
        emitPoint(frontPts, lidPt(lidPad, ly, lz), lidN([1, 0, 0]), ribZ ? goldRib : redSide, ribZ ? 10 : 9, ribZ ? 0.2 : 0.06, ch);
      }
    }

    // Золотой бантик сверху
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * TAU;
      const bx = Math.sin(t) * 0.34;
      const by = Math.abs(Math.sin(t * 2)) * 0.20 + lidThick + 0.06;
      const bz = zCenter + Math.cos(t) * 0.11;
      emitPoint(frontPts, lidPt(bx, by, bz), lidN([0, 0.7, -0.7]), goldRib, 12, 0.34, "*");
    }

    drawList(frontPts);
    this.renderSparks(ctx);
    ctx.globalAlpha = 1;
  }

  renderSparks(ctx) {
    for (const s of this.sparks) {
      const a = 1 - s.life / s.maxLife;
      const rgb = s.gold ? [255, 224, 130] : [255, 115, 155];
      if (s.char.length > 1) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 13px "JetBrains Mono", "Yu Gothic", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.textAlign = "center";
        ctx.fillText(s.char, s.x, s.y);
        ctx.restore();
      } else {
        this.atlas.draw(ctx, s.char, s.x, s.y, s.size, rgb, a, true);
      }
    }
  }
}