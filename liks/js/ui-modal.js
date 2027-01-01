const STORAGE_FOUND_KEY = "liksksks_found_v1";

export class CardsUI {
  constructor(hotspotsEl, cards, sound, onAllFound, finalCard = null) {
    this.hotspotsEl = hotspotsEl;
    this.cards = cards || [];
    this.finalCard = finalCard || null;
    this.sound = sound;
    this.onAllFound = onAllFound;

    this.backdrop = document.getElementById("modal-backdrop");
    this.modalCard = document.getElementById("modal-card");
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
    this._renderToken = 0;
    this._activeImageSrc = "";
    this._preloaded = false;
    this._touchStart = null;
    this.hotspotsEl.classList.add("is-gone");

    this.ensureExtraUI();
    this.buildHotspots();
    this.bindEvents();
    this.updateProgress();
  }

  ensureExtraUI() {
    this.btnBonus = document.getElementById("modal-bonus");
    if (!this.btnBonus && this.modalCard) {
      this.btnBonus = document.createElement("button");
      this.btnBonus.id = "modal-bonus";
      this.btnBonus.type = "button";
      this.btnBonus.className = "dock-btn modal-bonus-btn is-gone";
      this.btnBonus.textContent = "Ещё один секрет \u2665";
      const nav = this.modalCard.querySelector(".modal-nav");
      if (nav) this.modalCard.insertBefore(this.btnBonus, nav);
      else this.modalCard.appendChild(this.btnBonus);
    }

    this.lightbox = document.getElementById("lightbox");
    if (!this.lightbox) {
      this.lightbox = document.createElement("div");
      this.lightbox.id = "lightbox";
      this.lightbox.className = "lightbox is-hidden";
      this.lightbox.setAttribute("role", "dialog");
      this.lightbox.setAttribute("aria-modal", "true");
      this.lightbox.setAttribute("aria-label", "Просмотр фото");
      this.lightboxImg = document.createElement("img");
      this.lightboxImg.alt = "";
      this.lightboxClose = document.createElement("button");
      this.lightboxClose.type = "button";
      this.lightboxClose.className = "lightbox-close";
      this.lightboxClose.setAttribute("aria-label", "Закрыть");
      this.lightboxClose.textContent = "\u00d7";
      this.lightbox.appendChild(this.lightboxImg);
      this.lightbox.appendChild(this.lightboxClose);
      document.body.appendChild(this.lightbox);
    } else {
      this.lightboxImg = this.lightbox.querySelector("img");
      this.lightboxClose = this.lightbox.querySelector(".lightbox-close");
    }
  }

  isUnlocked() {
    return Boolean(this.finalCard && this.found.size >= this.cards.length);
  }

  maxIndex() {
    return this.isUnlocked() ? this.cards.length : this.cards.length - 1;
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

  preloadImages() {
    if (this._preloaded) return;
    this._preloaded = true;
    const list = this.finalCard ? [...this.cards, this.finalCard] : this.cards;
    for (const c of list) {
      if (!c || !c.image) continue;
      const pre = new Image();
      pre.decoding = "async";
      pre.src = c.image;
    }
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
      if (this.currentIdx < this.maxIndex()) this.open(this.currentIdx + 1);
    });
    if (this.btnBonus) {
      this.btnBonus.addEventListener("click", () => {
        if (this.isUnlocked()) this.open(this.cards.length);
      });
    }
    this.elVisual.addEventListener("click", () => {
      if (this.elVisual.classList.contains("is-img-loaded") && this._activeImageSrc) {
        this.openLightbox(this._activeImageSrc, this.elTitle.textContent);
      }
    });
    this.lightbox.addEventListener("click", (e) => {
      if (e.target === this.lightbox || e.target === this.lightboxImg) this.closeLightbox();
    });
    this.lightboxClose.addEventListener("click", () => this.closeLightbox());

    if (this.modalCard) {
      this.modalCard.addEventListener("touchstart", (e) => {
        if (!this.lightbox.classList.contains("is-hidden") || e.touches.length !== 1) return;
        this._touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }, { passive: true });
      this.modalCard.addEventListener("touchend", (e) => {
        if (!this._touchStart || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - this._touchStart.x;
        const dy = e.changedTouches[0].clientY - this._touchStart.y;
        this._touchStart = null;
        if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        if (dx < 0 && this.currentIdx < this.maxIndex()) this.open(this.currentIdx + 1);
        else if (dx > 0 && this.currentIdx > 0) this.open(this.currentIdx - 1);
      }, { passive: true });
    }

    window.addEventListener("keydown", (e) => {
      const lbOpen = !this.lightbox.classList.contains("is-hidden");
      if (e.key === "Escape") {
        if (lbOpen) this.closeLightbox();
        else this.close();
        return;
      }
      if (lbOpen || this.backdrop.classList.contains("is-hidden")) return;
      if (e.key === "ArrowLeft" && this.currentIdx > 0) this.open(this.currentIdx - 1);
      else if (e.key === "ArrowRight" && this.currentIdx < this.maxIndex()) this.open(this.currentIdx + 1);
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
    this.preloadImages();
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

  openFromHud() {
    if (this.isUnlocked()) this.open(this.cards.length);
    else this.open(0);
  }

  renderAscii(card) {
    this._activeImageSrc = "";
    this.elVisual.classList.remove("has-photo", "is-img-loaded");
    this.elVisual.innerHTML = "";
    const pre = document.createElement("pre");
    pre.className = "modal-visual-art";
    pre.textContent = card.ascii || " /\\_/\\ \n( ^.^ )";
    this.elVisual.appendChild(pre);
  }

  renderPhoto(card) {
    const token = ++this._renderToken;
    this._activeImageSrc = card.image;
    this.elVisual.classList.remove("is-img-loaded");
    this.elVisual.classList.add("has-photo");
    this.elVisual.innerHTML = "";

    const bg = document.createElement("img");
    bg.className = "modal-visual-bg";
    bg.alt = "";
    bg.setAttribute("aria-hidden", "true");
    bg.decoding = "async";

    const img = document.createElement("img");
    img.className = "modal-visual-img";
    img.alt = card.title;
    img.decoding = "async";


    const onLoad = () => {
      if (token !== this._renderToken) return;
      this.elVisual.classList.add("is-img-loaded");
    };
    const onError = () => {
      if (token !== this._renderToken) return;
      this.renderAscii(card);
    };

    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);

    this.elVisual.appendChild(bg);
    this.elVisual.appendChild(img);
    bg.src = card.image;
    img.src = card.image;
    if (img.complete && img.naturalWidth > 0) onLoad();
  }

  open(idx) {
    if (!this.cards.length) return;
    const isFinal = Boolean(this.finalCard && idx === this.cards.length);
    const card = isFinal ? this.finalCard : this.cards[idx];
    if (!card) return;
    this.currentIdx = idx;

    this.sound.playChime(isFinal ? 5 : idx);

    if (!isFinal && !this.found.has(card.id)) {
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

    const unlocked = this.isUnlocked();
    this.elIndex.textContent = isFinal ? "Секрет 7 \u2665" : `Секрет ${idx + 1} / ${this.cards.length}`;
    this.btnPrev.disabled = idx <= 0;
    this.btnNext.disabled = idx >= this.maxIndex();
    this.btnNext.textContent = "Дальше \u2192";
    if (this.btnBonus) this.btnBonus.classList.toggle("is-gone", !(unlocked && !isFinal));
    this.elTitle.textContent = card.title;
    this.elSubtitle.textContent = card.subtitle || "";
    this.elText.textContent = card.text;

    if (card.image) this.renderPhoto(card);
    else {
      this._renderToken++;
      this.renderAscii(card);
    }

    this.backdrop.classList.remove("is-hidden");
    if (this.modalCard) this.modalCard.scrollTop = 0;
  }

  openLightbox(src, alt) {
    this.lightboxImg.src = src;
    this.lightboxImg.alt = alt || "";
    this.lightbox.classList.remove("is-hidden");
  }

  closeLightbox() {
    this.lightbox.classList.add("is-hidden");
  }

  close() {
    this.closeLightbox();
    this._activeImageSrc = "";
    this.backdrop.classList.add("is-hidden");
  }
}