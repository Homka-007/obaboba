import { GlyphAtlas } from "./glyph-atlas.js?v=24";
import { BoxIntro } from "./box-intro.js?v=24";
import { GardenRenderer } from "./garden-renderer.js?v=24";
import { CatsController } from "./cats-controller.js?v=24";
import { CardsUI } from "./ui-modal.js?v=24";
import { SoundEngine } from "./audio.js?v=24";

const FALLBACK_CONTENT = {
  title: "Ликскскс",
  subtitle: "ночной сад и котики",
  introTitle: "Ликскскс",
  introHints: [
    "Постучи по коробке (0 / 3)",
    "Там кто-то зашуршал... (1 / 3)",
    "Видны ушки и глазки! Ещё разок (2 / 3)"
  ],
  meowPhrases: ["мяу", "meow", "ликс", "кс-кс-кс", "мур", "\u2665"],
  catQuotes: ["кс-кс-кс!", "мяу?", "мррр..."],
  cards: [
    {
      id: "card-1",
      title: "Ликскскс",
      subtitle: "Огонёк 1",
      text: "Не удалось загрузить data/content.json.",
      ascii: " /\\_/\\ \n( ^.^ )",
      image: ""
    }
  ]
};

async function loadContent() {
  try {
    const res = await fetch("./data/content.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } catch (_) {
    return FALLBACK_CONTENT;
  }
}

async function init() {
  const preloader = document.getElementById("preloader");
  try {
    const content = await loadContent();
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
      } catch (_) {}
    }

    document.getElementById("brand-name").textContent = content.title;
    document.getElementById("brand-sub").textContent = content.subtitle;
    document.getElementById("intro-title").textContent = content.introTitle || content.title;

    const canvas = document.getElementById("scene-canvas");
    const ctx = canvas.getContext("2d");
    const introOverlay = document.getElementById("intro-overlay");
    const introHint = document.getElementById("intro-hint");
    const hudTop = document.getElementById("hud-top");
    const hudBottom = document.getElementById("hud-bottom");
    const purrFill = document.getElementById("purr-fill");
    const purrPill = purrFill ? purrFill.closest(".purr-pill") : null;
    const btnCall = document.getElementById("btn-call");
    const btnBloom = document.getElementById("btn-bloom");
    const btnAudio = document.getElementById("btn-audio");
    const audioLabel = document.getElementById("audio-label");
    const btnReset = document.getElementById("btn-reset");
    const btnProgress = document.getElementById("btn-progress");
    const modalBackdrop = document.getElementById("modal-backdrop");
    const fxLayer = document.getElementById("fx-layer");

    const atlas = new GlyphAtlas();
    const sound = new SoundEngine();
    const boxIntro = new BoxIntro(atlas);
    const garden = new GardenRenderer(atlas, content.meowPhrases);

    let mode = "intro";
    let width = 1;
    let height = 1;
    let dpr = 1;
    let purrLevel = 0;
    let superPurrTime = 0;
    let superPurrArmed = true;

    const showToast = (msg) => {
      const el = document.createElement("div");
      el.className = "fx-bubble";
      el.style.left = "50%";
      el.style.top = "88px";
      el.textContent = msg;
      fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 1950);
    };

    const updateAudioUI = () => {
      audioLabel.textContent = sound.muted ? "Звук: выкл" : "Звук: вкл";
      btnAudio.setAttribute("aria-pressed", String(!sound.muted));
    };
    updateAudioUI();

    const updatePurrUI = () => {
      purrFill.style.width = `${Math.round(purrLevel * 100)}%`;
      garden.setPurrBoost(purrLevel);
    };

    const triggerSuperPurr = () => {
      superPurrArmed = false;
      superPurrTime = 6.0;
      purrLevel = 1;
      updatePurrUI();
      if (purrPill) purrPill.classList.add("is-max");
      sound.playPurrFinale();
      garden.triggerSuperPurr(width, height);
      cats.celebrateSuperPurr();
    };

    const addPurr = (amount) => {
      purrLevel = Math.min(1, purrLevel + amount);
      updatePurrUI();
      if (purrLevel >= 1 && superPurrArmed && mode === "garden") {
        triggerSuperPurr();
      }
    };

    const cats = new CatsController(
      document.getElementById("cats-layer"),
      fxLayer,
      sound,
      content.catQuotes,
      addPurr
    );

    const cardsUI = new CardsUI(
      document.getElementById("hotspots-layer"),
      content.cards,
      sound,
      () => {
        cats.celebrate();
        garden.triggerCall(width, height);
      },
      content.finalCard
    );

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1600000 / Math.max(1, width * height))));
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cats.layout(width, height);
      cardsUI.layout(garden.getHotspotPositions(width, height));
    }

    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", () => setTimeout(resize, 150));
    resize();

    function enterGarden() {
      mode = "garden";
      introOverlay.classList.add("is-hidden");
      hudTop.classList.remove("is-hidden");
      hudBottom.classList.remove("is-hidden");
      garden.resetBloom();
      cats.layout(width, height);
      cats.show();
      cardsUI.layout(garden.getHotspotPositions(width, height));
      cardsUI.showHotspots();
      sound.playChime(2);
    }

    function enterIntro() {
      mode = "intro";
      cardsUI.close();
      cardsUI.hideHotspots();
      cats.hide();
      hudTop.classList.add("is-hidden");
      hudBottom.classList.add("is-hidden");
      introOverlay.classList.remove("is-hidden");
      superPurrTime = 0;
      superPurrArmed = true;
      purrLevel = 0;
      updatePurrUI();
      if (purrPill) purrPill.classList.remove("is-max");
      boxIntro.reset();
      introHint.textContent = content.introHints[0] || "Постучи по коробке (0 / 3)";
    }

    let lastRenderTs = performance.now();
    let lastInputTs = performance.now();
    let paused = false;
    let manualPause = false;

    const markActive = () => { lastInputTs = performance.now(); };
    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("pointermove", markActive, { passive: true });
    window.addEventListener("keydown", markActive, { passive: true });
    document.addEventListener("pointerleave", () => { garden.pointer.active = false; });

    canvas.addEventListener("pointerdown", (e) => {
      sound.unlock();
      if (mode === "intro") {
        const res = boxIntro.tap(width, height);
        sound.playBoxTap(res.taps);
        if (res.taps < 3) {
          introHint.textContent = content.introHints[res.taps] || `Ещё раз (${res.taps} / 3)`;
          if (res.taps === 2) sound.playMeow(1.18);
        } else {
          introHint.textContent = "Ликскскс! \u2727";
          sound.playMeow(1.05);
        }
        return;
      }
      const waterY = height * 0.70;
      if (e.clientY >= waterY - 12) {
        garden.onWaterTap(e.clientX, e.clientY, width, height);
        sound.playSplash();
      } else {
        garden.addRipple(e.clientX, Math.max(waterY + 12, height * 0.76), 0.7);
        garden.setPointer(e.clientX, e.clientY, width, height, true);
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (mode === "garden") {
        garden.setPointer(e.clientX, e.clientY, width, height, true);
        cats.lookAt(e.clientX, e.clientY);
        if (modalBackdrop.classList.contains("is-hidden")) {
          cats.petAtPoint(e.clientX, e.clientY);
        }
      }
    });

    btnCall.addEventListener("click", () => {
      sound.unlock(); sound.playCall(); garden.triggerCall(width, height); cats.callAll();
    });
    btnBloom.addEventListener("click", () => {
      sound.unlock(); sound.playChime(4); garden.triggerRebloom(width, height);
    });
    btnAudio.addEventListener("click", () => {
      sound.toggleMute(); updateAudioUI();
    });
    btnReset.addEventListener("click", () => {
      sound.unlock(); enterIntro();
    });
    btnProgress.addEventListener("click", () => {
      sound.unlock(); cardsUI.openFromHud();
    });

    document.addEventListener("visibilitychange", () => {
      paused = document.hidden;
      sound.setSuspended(paused || manualPause);
      lastRenderTs = performance.now();
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyP") {
        manualPause = !manualPause;
        sound.setSuspended(paused || manualPause);
        lastRenderTs = performance.now();
        showToast(manualPause ? "Пауза (нажми P)" : "Анимация включена");
      } else if (e.code === "KeyL" && mode === "garden") {
        const eco = garden.toggleEco();
        showToast(eco ? "Лёгкий режим: вкл (L)" : "Лёгкий режим: выкл");
      } else if (e.code === "Space" && mode === "garden") {
        e.preventDefault();
        sound.unlock(); sound.playCall(); garden.triggerCall(width, height); cats.callAll();
      }
    });

    function frame(ts) {
      requestAnimationFrame(frame);
      if (paused || manualPause) return;

      const idleSec = (ts - lastInputTs) / 1000;
      const isBurst = (mode === "intro" && boxIntro.opening) || (mode === "garden" && (garden.bloomClock < 6.0 || garden.mode === "melt" || superPurrTime > 0));
      if (!isBurst && idleSec > 45) return;

      const modalOpen = !modalBackdrop.classList.contains("is-hidden");
      if (modalOpen || (!isBurst && idleSec > 12) || garden.ecoMode) {
        const targetFps = (modalOpen || idleSec > 12) ? 15 : 28;
        if (ts - lastRenderTs < 1000 / targetFps - 3) return;
      }

      const dt = Math.min(0.08, Math.max(0.001, (ts - lastRenderTs) / 1000));
      lastRenderTs = ts;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (mode === "intro") {
        boxIntro.update(dt);
        boxIntro.render(ctx, width, height);
        if (boxIntro.done) enterGarden();
      } else {
        if (superPurrTime > 0) {
          superPurrTime = Math.max(0, superPurrTime - dt);
          if (superPurrTime === 0 && purrPill) purrPill.classList.remove("is-max");
        } else if (purrLevel > 0) {
          purrLevel = Math.max(0, purrLevel - dt * 0.045);
          if (purrLevel < 0.5) superPurrArmed = true;
          updatePurrUI();
        }
        garden.update(dt, width, height);
        cardsUI.layout(garden.getHotspotPositions(width, height));
        garden.render(ctx, width, height);
      }
    }

    requestAnimationFrame(frame);
  } catch (err) {
    console.error("Init error:", err);
    const t = document.querySelector(".preloader-text");
    if (t) t.textContent = "Ошибка: " + err.message;
    return;
  }
  preloader.classList.add("is-done");
}

init();