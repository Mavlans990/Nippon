/* Nippon — Canvas tulis tangan (mouse + touch), latar terang #F8FAFC (PRD §4.6) */

class WritingCanvas {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.size = opts.size || 340;
    this.inkColor = '#0F172A';
    this.lineWidth = opts.lineWidth || 7;
    this.drawing = false;
    this.strokes = [];
    this.onChange = opts.onChange || null;
    this._setup();
  }

  _setup() {
    const dpr = window.devicePixelRatio || 1;
    const cssSize = this.canvas.clientWidth || this.size;
    this.canvas.width = cssSize * dpr;
    this.canvas.height = cssSize * dpr;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(dpr, dpr);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.lineWidth = this.lineWidth;
    this.ctx.strokeStyle = this.inkColor;
    this._paintBackground();
    this._bind();
  }

  _paintBackground() {
    const ctx = this.ctx;
    const w = this.canvas.clientWidth || this.size;
    const h = this.canvas.clientHeight || this.size;
    ctx.save();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(15,23,42,.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.restore();
    // gambar ulang goresan yang sudah ada
    this.strokes.forEach((s) => this._drawStroke(s));
  }

  _pos(e) {
    const r = this.canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX - r.left, y: p.clientY - r.top };
  }

  _bind() {
    const start = (e) => {
      e.preventDefault();
      this.drawing = true;
      const { x, y } = this._pos(e);
      this.current = [{ x, y }];
      this.strokes.push(this.current);
      if (this.onChange) this.onChange();
    };
    const move = (e) => {
      if (!this.drawing) return;
      e.preventDefault();
      const { x, y } = this._pos(e);
      const c = this.current;
      c.push({ x, y });
      const a = c[c.length - 2];
      const b = c[c.length - 1];
      this.ctx.beginPath();
      this.ctx.moveTo(a.x, a.y);
      this.ctx.lineTo(b.x, b.y);
      this.ctx.stroke();
    };
    const end = () => { this.drawing = false; this.current = null; };

    this.canvas.addEventListener('mousedown', start);
    this.canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    this.canvas.addEventListener('touchstart', start, { passive: false });
    this.canvas.addEventListener('touchmove', move, { passive: false });
    this.canvas.addEventListener('touchend', end);
    this.canvas.addEventListener('touchcancel', end);
  }

  _drawStroke(points) {
    if (!points || points.length < 2) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  isEmpty() {
    return this.strokes.every((s) => s.length < 2);
  }

  clear() {
    this.strokes = [];
    this._paintBackground();
    if (this.onChange) this.onChange();
  }

  undo() {
    this.strokes.pop();
    this.clear();
    this.strokes.length; // no-op agar jelas
  }

  // Data URL canvas pengguna untuk perbandingan berdampingan
  snapshot() {
    return this.canvas.toDataURL('image/png');
  }
}

/* Render contoh kana yang benar ke canvas kecil (perbandingan visual) */
function renderExampleKana(canvas, karakter) {
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.clientWidth || 110;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#0F172A';
  ctx.font = (size * 0.62) + 'px "Noto Sans JP", "Hiragino Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(karakter, size / 2, size / 2 + 2);
}
