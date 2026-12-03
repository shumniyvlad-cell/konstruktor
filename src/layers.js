// Панель «Слои»: дерево страницы, выбор, переименование, перенос мышью.
import { nodeLabel, isContainer, isInside, parentOf, pathTo } from './model.js';

const ICONS = {
  root: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 9 6 6M15 9l-6 6" opacity="0"/><path d="M8 12h8"/>',
  box: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 3v18M3 12h9"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  void: '<rect x="3" y="7" width="18" height="10" rx="2"/>',
  raw: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>',
};
const ico = (t) => `<svg viewBox="0 0 24 24">${ICONS[t] || ICONS.box}</svg>`;

export class Layers {
  constructor(app, el) {
    this.app = app;
    this.el = el;
    this.open = new Set();
    this.line = document.createElement('div');
    this.line.className = 'ly-drop';
    el.addEventListener('click', (e) => {
      const c = e.target.closest('.ly-caret');
      if (!c) return;
      e.stopPropagation();
      const id = c.closest('.ly-row').dataset.id;
      this.open.has(id) ? this.open.delete(id) : this.open.add(id);
      this.render();
    });
    el.addEventListener('pointerdown', (e) => {
      const row = e.target.closest('.ly-row');
      if (!row || e.target.closest('.ly-caret') || e.target.closest('input')) return;
      const id = row.dataset.id;
      const isRoot = id === this.app.page().root;
      if (isRoot) return this.app.select(id);
      this.app.dnd.start({ kind: 'move', id }, e, { threshold: 5, onClick: () => this.app.select(id) });
    });
    el.addEventListener('dblclick', (e) => {
      const row = e.target.closest('.ly-row');
      if (row) this.rename(row);
    });
    el.addEventListener('mouseover', (e) => {
      const row = e.target.closest('.ly-row');
      this.app.canvas.hoverId = row ? row.dataset.id : null;
    });
    el.addEventListener('mouseleave', () => (this.app.canvas.hoverId = null));
  }

  get P() {
    return this.app.store.P;
  }

  reveal(id) {
    pathTo(this.P, id).slice(0, -1).forEach((n) => this.open.add(n.id));
  }

  render() {
    const page = this.app.page();
    if (!page) return;
    const rows = [];
    const walk = (id, depth) => {
      const n = this.P.nodes[id];
      if (!n) return;
      const kids = n.children || [];
      const isOpen = this.open.has(id) || n.type === 'root';
      rows.push(`<div class="ly-row${this.app.sel === id ? ' on' : ''}" data-id="${escapeHtml(id)}" style="--d:${depth}">
        <span class="ly-caret${kids.length ? '' : ' none'}${isOpen ? ' open' : ''}"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></span>
        <span class="ly-ico">${ico(n.type)}</span><span class="ly-name">${escapeHtml(n.type === 'root' ? 'Содержание страницы' : nodeLabel(n))}</span></div>`);
      if (isOpen) kids.forEach((c) => walk(c, depth + 1));
    };
    walk(page.root, 0);
    this.el.innerHTML = rows.join('');
    this.el.appendChild(this.line);
    const on = this.el.querySelector('.ly-row.on');
    if (on) {
      const r = on.getBoundingClientRect(), pr = this.el.getBoundingClientRect();
      if (r.top < pr.top || r.bottom > pr.bottom) on.scrollIntoView({ block: 'nearest' });
    }
  }

  rename(row) {
    const id = row.dataset.id;
    const n = this.P.nodes[id];
    if (n.type === 'root') return;
    const name = row.querySelector('.ly-name');
    const inp = document.createElement('input');
    inp.className = 'ly-input';
    inp.value = nodeLabel(n);
    name.replaceWith(inp);
    inp.focus();
    inp.select();
    const done = (save) => {
      if (save) this.app.rename(id, inp.value.trim());
      else this.render();
    };
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') done(true);
      if (e.key === 'Escape') done(false);
    });
    inp.addEventListener('blur', () => done(true));
  }

  hit(x, y) {
    const r = this.el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  findDrop(x, y, movingId) {
    const rows = [...this.el.querySelectorAll('.ly-row')];
    const pr = this.el.getBoundingClientRect();
    const row = rows.find((r) => {
      const b = r.getBoundingClientRect();
      return y >= b.top && y < b.bottom;
    });
    if (!row) return this.clearDrop();
    const id = row.dataset.id;
    const n = this.P.nodes[id];
    if (movingId && isInside(this.P, id, movingId)) return this.clearDrop();
    const b = row.getBoundingClientRect();
    const rel = (y - b.top) / b.height;
    const depth = +row.style.getPropertyValue('--d');
    let t;
    if (n.type === 'root' || (isContainer(n) && rel > 0.25 && rel < 0.75)) {
      t = { parent: id, index: n.children.length };
      this.showLine(b.bottom - pr.top + this.el.scrollTop, depth + 1, true, b, pr);
    } else {
      const par = parentOf(this.P, id);
      if (!par) return this.clearDrop();
      const after = rel >= 0.5;
      t = { parent: par.id, index: par.children.indexOf(id) + (after ? 1 : 0) };
      this.showLine((after ? b.bottom : b.top) - pr.top + this.el.scrollTop, depth, false);
    }
    return t;
  }

  showLine(top, depth, inside) {
    Object.assign(this.line.style, { display: 'block', top: top - 1 + 'px', left: 12 + depth * 14 + 'px' });
    this.line.classList.toggle('inside', inside);
  }

  clearDrop() {
    this.line.style.display = 'none';
    return null;
  }
}

export function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
