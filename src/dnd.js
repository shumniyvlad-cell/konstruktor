// Перетаскивание: новые блоки из панели и перенос узлов (с холста и в слоях).
// Во время переноса окно накрывается прозрачным щитом, чтобы iframe не съедал события мыши.

export class DnD {
  constructor(app) {
    this.app = app;
    this.active = null;
    this.shield = document.createElement('div');
    this.shield.className = 'dnd-shield';
    this.ghost = document.createElement('div');
    this.ghost.className = 'dnd-ghost';
    document.body.append(this.shield, this.ghost);
    this.shield.addEventListener('pointermove', (e) => this.move(e));
    this.shield.addEventListener('pointerup', (e) => this.end(e));
    this.shield.addEventListener('pointercancel', () => this.cancel());
  }

  // item: { kind: 'new', block } | { kind: 'move', id }
  start(item, e, { threshold = 0, onClick } = {}) {
    const sx = e.clientX, sy = e.clientY;
    const begin = () => {
      this.active = item;
      this.shield.style.display = 'block';
      this.ghost.textContent = item.kind === 'new' ? item.block.label : this.app.labelOf(item.id);
      this.ghost.style.display = 'block';
      this.place(sx, sy);
      document.body.classList.add('dragging');
    };
    if (!threshold) return begin();
    const mv = (ev) => {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > threshold) {
        cleanup();
        begin();
        this.move(ev);
      }
    };
    const up = () => {
      cleanup();
      onClick?.();
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }

  place(x, y) {
    this.ghost.style.transform = `translate(${x + 14}px, ${y + 10}px)`;
  }

  move(e) {
    if (!this.active) return;
    this.place(e.clientX, e.clientY);
    const moving = this.active.kind === 'move' ? this.active.id : null;
    const layers = this.app.layers;
    if (layers.hit(e.clientX, e.clientY)) {
      this.app.canvas.drop = null;
      this.target = layers.findDrop(e.clientX, e.clientY, moving);
    } else {
      layers.clearDrop();
      this.target = this.app.canvas.findDrop(e.clientX, e.clientY, moving);
      this.app.canvas.drop = this.target;
      this.autoscroll(e);
    }
  }

  // Подкрутка страницы, когда тащим у верхнего или нижнего края холста.
  autoscroll(e) {
    const c = this.app.canvas;
    const r = c.frame.getBoundingClientRect();
    const wr = c.wrap.getBoundingClientRect();
    const top = Math.max(r.top, wr.top), bottom = Math.min(r.bottom, wr.bottom);
    const zone = 50;
    if (e.clientY < top + zone) c.win.scrollBy(0, -18 / c.zoom);
    else if (e.clientY > bottom - zone) c.win.scrollBy(0, 18 / c.zoom);
  }

  end() {
    const item = this.active, t = this.target;
    this.cancel();
    if (!item || !t) return;
    if (item.kind === 'new') this.app.insertBlock(item.block, t.parent, t.index);
    else this.app.moveTo(item.id, t.parent, t.index);
  }

  cancel() {
    this.active = null;
    this.target = null;
    this.shield.style.display = 'none';
    this.ghost.style.display = 'none';
    this.app.canvas.drop = null;
    this.app.layers.clearDrop();
    document.body.classList.remove('dragging');
  }
}
