const CAT_SPECS = [
  {
    id: "cat-liks",
    name: "Ликс",
    pose: "sit",
    xFrac: 0.30,
    size: 112,
    body: "#fff1f5",
    shade: "#f2cbd8",
    innerEar: "#ff8fa8",
    iris: "#ffd479",
    collar: "#ff3b6b",
    pitch: 1.08,
    sleeping: false
  },
  {
    id: "cat-night",
    name: "Ночь",
    pose: "loaf",
    xFrac: 0.72,
    size: 108,
    body: "#231426",
    shade: "#140a17",
    innerEar: "#b55d86",
    iris: "#7ce8c2",
    collar: "#ffd479",
    pitch: 0.88,
    sleeping: false
  },
  {
    id: "cat-mur",
    name: "Мурзик",
    pose: "curl",
    xFrac: 0.13,
    size: 100,
    body: "#ffb57d",
    shade: "#e08e58",
    innerEar: "#ff8c9e",
    iris: "#ffe680",
    collar: "#ff4e79",
    pitch: 1.22,
    sleeping: true
  }
];

function createHeadSvg(spec, transform = "", markHtml = "") {
  const tf = transform ? ` transform="${transform}"` : "";
  return `
    <g class="cat-head"${tf}>
      <g class="cat-ear-l">
        <polygon points="32,38 26,12 50,28" fill="${spec.body}"/>
        <polygon points="34,35 30,19 45,29" fill="${spec.innerEar}" opacity="0.85"/>
      </g>
      <g class="cat-ear-r">
        <polygon points="88,38 94,12 70,28" fill="${spec.body}"/>
        <polygon points="86,35 90,19 75,29" fill="${spec.innerEar}" opacity="0.85"/>
      </g>
      <ellipse cx="60" cy="40" rx="31" ry="25" fill="${spec.body}"/>
      ${markHtml}
      <ellipse cx="39" cy="46" rx="6" ry="3.2" fill="#ff7a9b" opacity="0.45"/>
      <ellipse cx="81" cy="46" rx="6" ry="3.2" fill="#ff7a9b" opacity="0.45"/>
      <ellipse cx="47" cy="39" rx="7.5" ry="7.8" fill="${spec.iris}"/>
      <ellipse cx="73" cy="39" rx="7.5" ry="7.8" fill="${spec.iris}"/>
      <g class="pupil-l">
        <ellipse cx="47" cy="39" rx="3.4" ry="5.2" fill="#150814"/>
        <circle cx="49" cy="36.6" r="1.7" fill="#ffffff"/>
      </g>
      <g class="pupil-r">
        <ellipse cx="73" cy="39" rx="3.4" ry="5.2" fill="#150814"/>
        <circle cx="75" cy="36.6" r="1.7" fill="#ffffff"/>
      </g>
      <g class="cat-eyelid">
        <ellipse cx="47" cy="39" rx="9" ry="9" fill="${spec.body}"/>
        <ellipse cx="73" cy="39" rx="9" ry="9" fill="${spec.body}"/>
        <path d="M40 40 Q47 45 54 40" fill="none" stroke="#1f0e1c" stroke-width="2" stroke-linecap="round"/>
        <path d="M66 40 Q73 45 80 40" fill="none" stroke="#1f0e1c" stroke-width="2" stroke-linecap="round"/>
      </g>
      <polygon points="57,45 63,45 60,48.5" fill="#ff6b8f"/>
      <path d="M60 48.5 Q56 52.5 52 50 M60 48.5 Q64 52.5 68 50" fill="none" stroke="#2c1428" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M31 44 L18 42 M31 48 L19 51 M89 44 L102 42 M89 48 L101 51" stroke="${spec.shade}" stroke-width="1.5" stroke-linecap="round"/>
    </g>`;
}

function createCatSvg(spec) {
  const h = Math.round(spec.size * 0.92);
  let inner = "";
  if (spec.pose === "loaf") {
    inner = `
    <g class="cat-tail">
      <path d="M30 88 C10 88, 6 66, 17 56" fill="none" stroke="${spec.body}" stroke-width="10" stroke-linecap="round"/>
      <path d="M17 56 C20 53, 22 55, 19 59" fill="none" stroke="${spec.shade}" stroke-width="3.5" stroke-linecap="round"/>
    </g>
    <ellipse cx="60" cy="96" rx="40" ry="8.5" fill="rgba(0,0,0,0.45)"/>
    <g class="cat-body">
      <path d="M23 91 C19 67, 35 55, 62 56 C89 57, 102 68, 96 91 Z" fill="${spec.body}"/>
      <ellipse cx="64" cy="80" rx="18" ry="12" fill="${spec.shade}" opacity="0.38"/>
      <path d="M46 59 Q66 67 86 59" fill="none" stroke="${spec.collar}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="66" cy="64" r="4.3" fill="#ffd479"/>
    </g>
    ${createHeadSvg(spec, "translate(4, 4) rotate(6 60 40)")}
    <ellipse cx="56" cy="92" rx="9" ry="5" fill="${spec.body}"/>
    <ellipse cx="83" cy="92" rx="8.5" ry="5" fill="${spec.body}"/>`;
  } else if (spec.pose === "curl") {
    const marks = `<path d="M51 20 L55 27 L60 22 L65 27 L69 20" fill="none" stroke="#cf7640" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    inner = `
    <ellipse cx="60" cy="96" rx="41" ry="8.5" fill="rgba(0,0,0,0.45)"/>
    <g class="cat-body">
      <path d="M19 92 C15 62, 42 52, 69 54 C96 56, 105 72, 99 92 Z" fill="${spec.body}"/>
      <path d="M35 61 Q41 68 38 77 M49 57 Q55 66 52 76 M63 56 Q69 65 66 74" fill="none" stroke="#cf7640" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
      <path d="M44 68 Q64 75 84 68" fill="none" stroke="${spec.collar}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="64" cy="73" r="4" fill="#ffd479"/>
    </g>
    ${createHeadSvg(spec, "translate(-4, 15) rotate(-8 60 40)", marks)}
    <g class="cat-tail">
      <path d="M95 86 C108 86, 106 98, 76 96 C62 95, 50 96, 44 93" fill="none" stroke="${spec.body}" stroke-width="10" stroke-linecap="round"/>
      <path d="M44 93 C41 91, 44 89, 48 92" fill="none" stroke="${spec.shade}" stroke-width="4" stroke-linecap="round"/>
    </g>
    <ellipse cx="42" cy="91" rx="8" ry="5" fill="${spec.body}"/>`;
  } else {
    inner = `
    <g class="cat-tail">
      <path d="M84 90 C106 86, 114 68, 104 54" fill="none" stroke="${spec.body}" stroke-width="11" stroke-linecap="round"/>
      <path d="M104 54 C101 50, 99 52, 101 57" fill="none" stroke="${spec.shade}" stroke-width="4" stroke-linecap="round"/>
    </g>
    <ellipse cx="60" cy="96" rx="34" ry="8" fill="rgba(0,0,0,0.45)"/>
    <g class="cat-body">
      <path d="M32 92 C28 62, 40 50, 60 50 C80 50, 92 62, 88 92 Z" fill="${spec.body}"/>
      <ellipse cx="60" cy="78" rx="16" ry="13" fill="${spec.shade}" opacity="0.45"/>
      <path d="M51 56 Q60 66 69 56 Q60 72 51 56 Z" fill="#ffffff" opacity="0.72"/>
      <path d="M40 56 Q60 66 80 56" fill="none" stroke="${spec.collar}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="63" r="4.5" fill="#ffd479"/>
    </g>
    ${createHeadSvg(spec)}
    <ellipse cx="46" cy="92" rx="9" ry="5.5" fill="${spec.body}"/>
    <ellipse cx="74" cy="92" rx="9" ry="5.5" fill="${spec.body}"/>`;
  }
  return `<svg viewBox="0 0 120 110" width="${spec.size}" height="${h}" xmlns="http://www.w3.org/2000/svg" aria-label="Котик ${spec.name}">${inner}</svg>`;
}

export class CatsController {
  constructor(layerEl, fxEl, sound, quotes, onPet) {
    this.layerEl = layerEl;
    this.fxEl = fxEl;
    this.sound = sound;
    this.quotes = quotes && quotes.length ? quotes : ["мяу!", "кс-кс-кс!", "мррр..."];
    this.onPet = onPet;
    this.cats = [];
    this.visible = false;
    this._showTimers = [];
    this._superTimers = [];
    this.layerEl.classList.add("is-gone");

    this.build();
    this.startBlinking();
  }

  build() {
    this.layerEl.innerHTML = "";
    this.cats = CAT_SPECS.map((spec) => {
      const wrap = document.createElement("div");
      wrap.className = "cat-wrap is-hidden";
      if (spec.sleeping) wrap.classList.add("is-sleeping");
      wrap.innerHTML = createCatSvg(spec);
      wrap.dataset.catId = spec.id;
      wrap.dataset.pose = spec.pose;

      const pupilL = wrap.querySelector(".pupil-l");
      const pupilR = wrap.querySelector(".pupil-r");
      const catObj = { spec, el: wrap, pupilL, pupilR, sleeping: spec.sleeping, x: 0, y: 0, rect: null, lastPet: 0 };

      wrap.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        this.sound.unlock();
        this.pokeCat(catObj, true);
      });

      this.layerEl.appendChild(wrap);
      return catObj;
    });
  }

  layout(w, h) {
    const mobile = w < 540;
    const scale = mobile ? 0.78 : Math.min(1.08, Math.max(0.84, w / 1150));
    const bottomPad = mobile ? 78 : 82;
    const pad = mobile ? 14 : 16;
    const fracs = mobile ? [0.16, 0.52, 0.84] : [0.27, 0.74, 0.12];

    this.cats.forEach((c, pos) => {
      const cw = c.spec.size * scale;
      const ch = cw * 0.92;
      const x = Math.round(w * fracs[pos] - cw * 0.5);
      const y = Math.round(h - bottomPad - ch);
      c.x = x + cw * 0.5;
      c.y = y + ch * (c.spec.pose === "curl" ? 0.48 : 0.36);
      c.rect = { left: x - pad, right: x + cw + pad, top: y - pad, bottom: y + ch + pad };
      c.el.style.left = `${x}px`;
      c.el.style.top = `${y}px`;
      c.el.style.width = `${cw}px`;
      const svg = c.el.querySelector("svg");
      if (svg) {
        svg.setAttribute("width", `${Math.round(cw)}`);
        svg.setAttribute("height", `${Math.round(ch)}`);
      }
    });
  }

  petAtPoint(px, py) {
    if (!this.visible) return false;
    const now = performance.now();
    for (const c of this.cats) {
      const r = c.rect;
      if (!r || px < r.left || px > r.right || py < r.top || py > r.bottom) continue;
      if (now - c.lastPet < 240) return false;
      c.lastPet = now;
      this.petCat(c, px, py);
      return true;
    }
    return false;
  }

  show() {
    this._showTimers.forEach(clearTimeout);
    this._showTimers = [];
    this.visible = true;
    this.layerEl.classList.remove("is-gone");
    this.cats.forEach((c, i) => {
      const t = setTimeout(() => {
        if (!this.visible) return;
        c.el.classList.remove("is-hidden");
        this.jump(c);
      }, i * 180);
      this._showTimers.push(t);
    });
  }

  hide() {
    this.visible = false;
    this._showTimers.forEach(clearTimeout);
    this._showTimers = [];
    this._superTimers.forEach(clearTimeout);
    this._superTimers = [];
    this.layerEl.classList.add("is-gone");
    for (const c of this.cats) {
      c.el.classList.add("is-hidden");
      c.el.classList.remove("is-super-purr");
    }
  }

  lookAt(px, py) {
    if (!this.visible) return;
    for (const c of this.cats) {
      if (c.sleeping) continue;
      const dx = px - c.x;
      const dy = py - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      const shiftX = (dx / dist) * Math.min(2.6, dist * 0.025);
      const shiftY = (dy / dist) * Math.min(2.2, dist * 0.022);
      const tf = `translate(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px)`;
      if (c.pupilL) c.pupilL.style.transform = tf;
      if (c.pupilR) c.pupilR.style.transform = tf;
    }
  }

  jump(c) {
    c.el.classList.remove("is-jumping");
    void c.el.offsetWidth;
    c.el.classList.add("is-jumping");
  }

  pokeCat(c, withQuote = true) {
    if (c.sleeping) {
      c.sleeping = false;
      c.el.classList.remove("is-sleeping");
    }
    this.jump(c);
    this.sound.playMeow(c.spec.pitch);
    this.spawnHeart(c.x + (Math.random() - 0.5) * 26, c.y - 18);
    if (withQuote) {
      const q = this.quotes[Math.floor(Math.random() * this.quotes.length)];
      this.spawnBubble(c.x, c.y - 26, q);
    }
    if (this.onPet) this.onPet(0.14);
  }

  petCat(c, px, py) {
    if (c.sleeping) {
      c.sleeping = false;
      c.el.classList.remove("is-sleeping");
    }
    c.el.classList.remove("is-petted");
    void c.el.offsetWidth;
    c.el.classList.add("is-petted");
    this.sound.playPurr();
    this.spawnHeart(px + (Math.random() - 0.5) * 20, py - 10);
    if (this.onPet) this.onPet(0.08);
  }

  callAll() {
    this.cats.forEach((c, i) => {
      setTimeout(() => {
        this.pokeCat(c, i === 0 || Math.random() < 0.65);
      }, i * 160);
    });
  }

  celebrate() {
    this.cats.forEach((c, i) => {
      setTimeout(() => {
        this.jump(c);
        this.spawnHeart(c.x - 14, c.y - 20);
        this.spawnHeart(c.x + 14, c.y - 30);
        this.spawnBubble(c.x, c.y - 32, i === 0 ? "Ликскскс \u2665" : "мррр-ура!");
      }, i * 200);
    });
  }

  celebrateSuperPurr() {
    this._superTimers.forEach(clearTimeout);
    this._superTimers = [];
    const lines = ["МРРРР!! \u2665", "УРА-А!", "Ликскскс \u2665"];
    this.cats.forEach((c, i) => {
      if (c.sleeping) {
        c.sleeping = false;
        c.el.classList.remove("is-sleeping");
      }
      c.el.classList.add("is-super-purr");
      const t1 = setTimeout(() => {
        if (!this.visible) return;
        this.jump(c);
        this.spawnBubble(c.x, c.y - 30, lines[i % lines.length]);
        for (let k = 0; k < 4; k++) {
          this.spawnHeart(c.x + (Math.random() - 0.5) * 44, c.y - 14 - Math.random() * 24);
        }
      }, i * 120);
      const t2 = setTimeout(() => {
        if (!this.visible) return;
        this.jump(c);
        this.spawnHeart(c.x - 16, c.y - 24);
        this.spawnHeart(c.x + 16, c.y - 32);
      }, 2400 + i * 140);
      this._superTimers.push(t1, t2);
    });
    const endT = setTimeout(() => {
      for (const c of this.cats) c.el.classList.remove("is-super-purr");
    }, 5800);
    this._superTimers.push(endT);
  }

  spawnBubble(x, y, text) {
    const el = document.createElement("div");
    el.className = "fx-bubble";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.textContent = text;
    this.fxEl.appendChild(el);
    setTimeout(() => el.remove(), 1950);
  }

  spawnHeart(x, y) {
    const glyphs = ["\u2665", "\u2661", "\u2727"];
    const el = document.createElement("div");
    el.className = "fx-heart";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    this.fxEl.appendChild(el);
    setTimeout(() => el.remove(), 1350);
  }

  startBlinking() {
    setInterval(() => {
      if (!this.visible) return;
      const c = this.cats[Math.floor(Math.random() * this.cats.length)];
      if (!c || c.sleeping) return;
      c.el.classList.add("is-blinking");
      setTimeout(() => c.el.classList.remove("is-blinking"), 150);
    }, 2400);
  }
}