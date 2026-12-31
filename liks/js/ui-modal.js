const STORAGE_FOUND_KEY = "liksksks_found_v1";

export class CardsUI {
  constructor(hotspotsEl, cards, sound, onAllFound) {
    this.hotspotsEl = hotspotsEl;
    this.cards = cards || [];
    this.sound = sound;
    this.onAllFound = onAllFound;

    this.backdrop = document.getElementById("modal-backdrop");
    this.btnClose = document.getElementById("modal-close");
    this.btnPrev = document.getElementById("modal-prev");
    this.btnNext = document.getElementById("modal-next");
    this.elIndex = document.getElementById("modal-index");
    this.elVisual = document.getElementById("modal-visual");
    this.elTitle = document.getElementById("modal-title");
    this.elSubtitle = document.getElementById("modal-subtitle");
    this.elText = document.getElementById("modal-text");
    this.elProgress = document.getElementById("progress-text");

    this.currentIdx = 0;
    this.found = this.loadFound();
    this.celebrated = this.found.size >= this.cards.length;
    this.buttons = [];
    this.hotspotsActive = false;
    this._showTimers = [];
    this.hotspotsEl.classList.add("is-gone");

    this.buildHotspots();
    this.bindEvents();
    this.updateProgress();
  }

  loadFound() {
    try {
      const raw = localStorage.getItem(STORAGE_FOUND_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  saveFound() {
    try {
      localStorage.setItem(STORAGE_FOUND_KEY, JSON.stringify([...this.found]));
    } catch (_) {}
  }

  buildHotspots() {
    this.hotspotsEl.innerHTML = "";
    this.buttons = this.cards.map((card, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot is-hidden";
      if (this.found.has(card.id)) btn.classList.add("is-found");
      btn.textContent = this.found.has(card.id) ? "\u2665" : "\u2727";
      btn.title = card.title;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!this.hotspotsActive || btn.classList.contains("is-hidden")) return;
        this.sound.unlock();
        this.open(i);
      });
      this.hotspotsEl.appendChild(btn);
      return btn;
    });
  }

  bindEvents() {
    this.btnClose.addEventListener("click", () => this.close());
    this.backdrop.addEventListener("click", (e) => {
      if (e.target === this.backdrop) this.close();
    });
    this.btnPrev.addEventListener("click", () => {
      if (this.currentIdx > 0) this.open(this.currentIdx - 1);
    });
    this.btnNext.addEventListener("click", () => {
      if (this.currentIdx < this.cards.length - 1) this.open(this.currentIdx + 1);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.close();
    });
  }

  layout(positions) {
    this.buttons.forEach((btn, i) => {
      const p = positions[i];
      if (!p) return;
      const sc = p.scale || 1;
      btn.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
      btn.classList.toggle("is-aimed", Boolean(p.aimed));
    });
  }

  showHotspots() {
    this._showTimers.forEach(clearTimeout);
    this._showTimers = [];
    this.hotspotsActive = true;
    this.hotspotsEl.classList.remove("is-gone");
    this.buttons.forEach((btn, i) => {
      const t = setTimeout(() => {
        if (this.hotspotsActive) btn.classList.remove("is-hidden");
      }, 450 + i * 140);
      this._showTimers.push(t);
    });
  }

  hideHotspots() {
    this.hotspotsActive = false;
    this._showTimers.forEach(clearTimeout);
    this._showTimers = [];
    this.hotspotsEl.classList.add("is-gone");
    for (const btn of this.buttons) btn.classList.add("is-hidden");
  }

  updateProgress() {
    this.elProgress.textContent = `${this.found.size} / ${this.cards.length}`;
  }

  open(idx) {
    if (!this.cards.length) return;
    this.currentIdx = idx;
    const card = this.cards[idx];

    this.sound.playChime(idx);

    if (!this.found.has(card.id)) {
      this.found.add(card.id);
      this.saveFound();
      const btn = this.buttons[idx];
      if (btn) {
        btn.classList.add("is-found");
        btn.textContent = "\u2665";
      }
      this.updateProgress();

      if (!this.celebrated && this.found.size >= this.cards.length) {
        this.celebrated = true;
        if (this.onAllFound) this.onAllFound();
      }
    }

    this.elIndex.textContent = `Секрет ${idx + 1} / ${this.cards.length}`;
    this.btnPrev.disabled = idx <= 0;
    this.btnNext.disabled = idx >= this.cards.length - 1;
    this.elTitle.textContent = card.title;
    this.elSubtitle.textContent = card.subtitle || "";
    this.elText.textContent = card.text;

    this.elVisual.innerHTML = "";
    if (card.image) {
      const img = document.createElement("img");
      img.src = card.image;
      img.alt = card.title;
      this.elVisual.appendChild(img);
    } else {
      const pre = document.createElement("pre");
      pre.className = "modal-visual-art";
      pre.textContent = card.ascii || " /\\_/\\ \n( ^.^ )";
      this.elVisual.appendChild(pre);
    }

    this.backdrop.classList.remove("is-hidden");
  }

  close() {
    this.backdrop.classList.add("is-hidden");
  }
}