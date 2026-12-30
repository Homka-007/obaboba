const CELL = 30;
const HALF = 15;
const COLS = 36;
const SHEET_SIZE = CELL * COLS; // 1080x1080, до 1296 глифов в 1 текстуре

export class GlyphAtlas {
  constructor(fontFamily = '"JetBrains Mono", Consolas, monospace') {
    this.fontFamily = fontFamily;
    this.sheet = document.createElement("canvas");
    this.sheet.width = SHEET_SIZE;
    this.sheet.height = SHEET_SIZE;
    this.sctx = this.sheet.getContext("2d");
    this.cache = new Map();
    this.nextSlot = 0;
    this.maxSlots = COLS * COLS;
    this.sizes = [9, 12, 15, 19];
  }

  snapSize(size) {
    let best = this.sizes[0];
    let diff = Math.abs(size - best);
    for (let i = 1; i < this.sizes.length; i++) {
      const d = Math.abs(size - this.sizes[i]);
      if (d < diff) {
        best = this.sizes[i];
        diff = d;
      }
    }
    return best;
  }

  getSlot(char, size, r, g, b, bold = true) {
    const s = this.snapSize(size);
    const rq = Math.min(255, Math.max(0, Math.round(r / 32) * 32));
    const gq = Math.min(255, Math.max(0, Math.round(g / 32) * 32));
    const bq = Math.min(255, Math.max(0, Math.round(b / 32) * 32));
    const key = `${char}|${s}|${bold ? 1 : 0}|${rq},${gq},${bq}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    if (this.nextSlot >= this.maxSlots) {
      this.cache.clear();
      this.nextSlot = 0;
      this.sctx.clearRect(0, 0, SHEET_SIZE, SHEET_SIZE);
    }

    const idx = this.nextSlot++;
    const sx = (idx % COLS) * CELL;
    const sy = Math.floor(idx / COLS) * CELL;

    this.sctx.font = `${bold ? 700 : 400} ${s}px ${this.fontFamily}`;
    this.sctx.textAlign = "center";
    this.sctx.textBaseline = "middle";
    this.sctx.fillStyle = `rgb(${rq},${gq},${bq})`;
    this.sctx.fillText(char, sx + HALF, sy + HALF);

    const slot = { sx, sy };
    this.cache.set(key, slot);
    return slot;
  }

  draw(ctx, char, x, y, size, rgb, alpha = 1, bold = true) {
    if (alpha <= 0.02 || char === " ") return;
    const slot = this.getSlot(char, size, rgb[0], rgb[1], rgb[2], bold);
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(this.sheet, slot.sx, slot.sy, CELL, CELL, x - HALF, y - HALF, CELL, CELL);
  }
}