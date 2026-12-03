// Холст: iframe со страницей, ширина и масштаб, выделение, наведение, правка текста на месте,
// поиск места для вставки при перетаскивании.
import { FONTS_URL, RESET_CSS } from './blocks.js';
import { BPS, safeAttr, cleanHtml, buildCss, subtreeIds, nodeClass, isContainer, nodeLabel, isInside, parentOf } from './model.js';

const EDITOR_CSS = `
html{scrollbar-width:thin}
[data-kid]{cursor:default}
a[data-kid],button[data-kid]{cursor:default}
iframe[data-kid],video[data-kid]{pointer-events:none}
[data-k-empty]{min-height:56px;outline:1.5px dashed rgba(51,85,255,.45);outline-offset:-4px;background:repeating-linear-gradient(135deg,rgba(51,85,255,.04) 0 8px,transparent 8px 16px)}
.k-outlines [data-kid]{outline:1px dashed rgba(51,85,255,.3);outline-offset:-1px}
[contenteditable="true"]{outline:none!important;cursor:text;caret-color:#3355ff}
::selection{background:rgba(51,85,255,.25)}
`;

const svg = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const TOOLS = [
  ['parent', 'Выделить родителя (Esc)', svg('<path d="M12 19V5M5 12l7-7 7 7"/>')],
  ['move', 'Перетащить', svg('<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4"/>')],
  ['up', 'Выше', svg('<path d="m6 15 6-6 6 6"/>')],
  ['down', 'Ниже', svg('<path d="m6 9 6 6 6-6"/>')],
  ['dup', 'Дублировать (Ctrl+D)', svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>')],
  ['del', 'Удалить (Del)', svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')],
];

export class Canvas {
  constructor(app, wrap) {
    this.app = app;
    this.wrap = wrap;
    this.width = 1440;
    this.zoom = 1;
    this.map = new Map();
    this.hoverId = null;
    this.editing = null;
    this.outlines = false;
    this.drop = null;

    this.box = document.createElement('div');
    this.box.className = 'frame-box';
    this.frame = document.createElement('iframe');
    this.frame.className = 'frame';
    // Скрипты страницы на холсте не исполняются: только наш код снаружи работает с документом.
    this.frame.setAttribute('sandbox', 'allow-same-origin');
    this.box.appendChild(this.frame);
    wrap.appendChild(this.box);

    this.ov = document.createElement('div');
    this.ov.className = 'overlay';
    this.ov.innerHTML = `
      <div class="ov-margin"></div><div class="ov-pad"></div>
      <div class="ov-hover"><span class="ov-hlabel"></span></div>
      <div class="ov-sel"><span class="ov-badge"></span></div>
      <div class="ov-tools">${TOOLS.map(([id, t, i]) => `<button data-tool="${id}" title="${t}">${i}</button>`).join('')}</div>
      <div class="ov-rte" hidden>
        <button data-cmd="bold" title="Жирный"><b>Ж</b></button>
        <button data-cmd="italic" title="Курсив"><i>К</i></button>
        <button data-cmd="underline" title="Подчеркнуть"><u>Ч</u></button>
        <button data-cmd="link" title="Ссылка">${svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')}</button>
        <button data-cmd="removeFormat" title="Убрать оформление">${svg('<path d="M6 4h12M12 4l-4 16M4 20 20 4"/>')}</button>
        <button data-cmd="done" class="rte-done">Готово</button>
      </div>
      <div class="ov-drop"></div>`;
    wrap.appendChild(this.ov);
    this.$ = (s) => this.ov.querySelector(s);

    this.ov.querySelector('.ov-tools').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-tool]');
      if (!b) return;
      e.preventDefault();
      const t = b.dataset.tool;
      if (t === 'move') return this.app.dnd.start({ kind: 'move', id: this.app.sel }, e);
      this.app.tool(t);
    });
    this.ov.querySelector('.ov-rte').addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-cmd]');
      if (!b) return;
      e.preventDefault();
      this.rte(b.dataset.cmd);
    });

    new ResizeObserver(() => this.layout()).observe(wrap);
    this.ready = new Promise((res) => {
      this.frame.onload = () => {
        this.doc = this.frame.contentDocument;
        this.win = this.frame.contentWindow;
        this.bindFrame();
        res();
      };
    });
    this.frame.srcdoc = `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="${FONTS_URL}" rel="stylesheet">
<style>${RESET_CSS}</style><style id="k-theme"></style><style id="k-nodes"></style><style>${EDITOR_CSS}</style></head><body></body></html>`;
    const loop = () => {
      this.paint();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  get P() {
    return this.app.store.P;
  }

  // ——— Отрисовка ———
  build(id) {
    const n = this.P.nodes[id];
    const d = this.doc;
    let el;
    if (n.type === 'raw') {
      el = d.createElement(n.tag);
      el.innerHTML = cleanHtml(n.html, n.tag);
    } else el = d.createElement(n.tag);
    this.applyAttrs(el, n);
    if (n.type === 'text') el.innerHTML = cleanHtml(n.html, n.tag);
    else if (n.children) {
      n.children.forEach((c) => this.P.nodes[c] && el.appendChild(this.build(c)));
      if (isContainer(n) && !n.children.length) el.setAttribute('data-k-empty', '');
    }
    this.map.set(id, el);
    return el;
  }

  applyAttrs(el, n) {
    for (const [k, v] of Object.entries(n.attrs || {})) {
      if (!safeAttr(k, v)) continue;
      try {
        el.setAttribute(k, v);
      } catch {}
    }
    el.className = [...(n.classes || []), nodeClass(n)].join(' ');
    el.setAttribute('data-kid', n.id);
  }

  renderPage() {
    const page = this.app.page();
    if (!page || !this.doc) return;
    const root = this.P.nodes[page.root];
    const body = this.doc.body;
    body.innerHTML = '';
    this.map.clear();
    this.map.set(root.id, body);
    [...body.attributes].forEach((a) => body.removeAttribute(a.name));
    this.applyAttrs(body, root);
    if (this.outlines) body.classList.add('k-outlines');
    root.children.forEach((c) => body.appendChild(this.build(c)));
    if (!root.children.length) body.setAttribute('data-k-empty', '');
    this.renderCss();
  }

  refreshNode(id) {
    const page = this.app.page();
    if (!this.P.nodes[id] || id === page.root) return this.renderPage();
    const old = this.map.get(id);
    if (!old || !old.isConnected) return this.renderPage();
    const fresh = this.build(id);
    old.replaceWith(fresh);
  }

  renderCss() {
    if (!this.doc) return;
    const page = this.app.page();
    this.doc.getElementById('k-theme').textContent = this.P.css || '';
    let css = buildCss(this.P, subtreeIds(this.P, page.root));
    // Предпросмотр состояния (наведение, нажатие): правила состояния показываем на выделенном без наведения мыши.
    const st = this.app.state, sel = this.P.nodes[this.app.sel];
    if (st !== 'normal' && sel?.styles) {
      for (const bp of BPS) {
        const decl = sel.styles[bp.id]?.[st];
        if (!decl) continue;
        const rule = `[data-kid="${sel.id}"]{${Object.entries(decl).map(([k, v]) => `${k}:${v} !important`).join(';')}}`;
        css += bp.max ? `@media (max-width:${bp.max}px){${rule}}` : rule;
      }
    }
    this.doc.getElementById('k-nodes').textContent = css;
  }

  setOutlines(on) {
    this.outlines = on;
    this.doc?.body.classList.toggle('k-outlines', on);
  }

  el(id) {
    return this.map.get(id);
  }

  // ——— Ширина и масштаб ———
  setWidth(w) {
    this.width = w;
    this.layout();
  }

  layout() {
    const W = this.wrap.clientWidth, H = this.wrap.clientHeight;
    if (!W) return;
    const pad = 24;
    this.zoom = Math.min(1, (W - pad * 2) / this.width);
    const z = this.zoom;
    Object.assign(this.box.style, {
      width: this.width + 'px',
      height: (H - pad) / z + 'px',
      transform: `scale(${z})`,
      left: Math.max(pad, (W - this.width * z) / 2) + 'px',
      top: pad / 2 + 'px',
    });
    this.app.onLayout?.();
  }

  docHeight() {
    return this.doc ? Math.round(this.doc.documentElement.scrollHeight) : 0;
  }

  // Прямоугольник элемента в координатах слоя-оверлея.
  rect(el) {
    const r = el.getBoundingClientRect();
    const fr = this.frame.getBoundingClientRect();
    const wr = this.wrap.getBoundingClientRect();
    const z = this.zoom;
    return { x: fr.left - wr.left + r.left * z, y: fr.top - wr.top + r.top * z, w: r.width * z, h: r.height * z, raw: r };
  }

  toFrame(clientX, clientY) {
    const fr = this.frame.getBoundingClientRect();
    return { x: (clientX - fr.left) / this.zoom, y: (clientY - fr.top) / this.zoom, inside: clientX >= fr.left && clientX <= fr.right && clientY >= fr.top && clientY <= fr.bottom };
  }

  place(div, r, show = true) {
    if (!show || !r) return (div.style.display = 'none');
    Object.assign(div.style, { display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  }

  // Каждый кадр подгоняет рамки под элементы (скролл, анимации, правки).
  paint() {
    if (!this.doc) return;
    const sel = this.app.sel;
    const selEl = sel && this.map.get(sel);
    const hov = this.hoverId !== sel && this.hoverId && this.map.get(this.hoverId);
    const hv = this.$('.ov-hover');
    if (hov && hov.isConnected && !this.app.dnd.active) {
      this.place(hv, this.rect(hov));
      this.$('.ov-hlabel').textContent = nodeLabel(this.P.nodes[this.hoverId]);
    } else this.place(hv, null);

    const s = this.$('.ov-sel'), tools = this.$('.ov-tools'), pad = this.$('.ov-pad'), mar = this.$('.ov-margin');
    if (selEl && selEl.isConnected) {
      const r = this.rect(selEl);
      this.place(s, r);
      const n = this.P.nodes[sel];
      const isRoot = n?.type === 'root';
      this.$('.ov-badge').textContent = `${nodeLabel(n)} · ${Math.round(r.raw.width)} × ${Math.round(r.raw.height)}`;
      s.classList.toggle('editing', !!this.editing);
      const cs = this.win.getComputedStyle(selEl);
      const z = this.zoom;
      const px = (v) => Math.max(0, parseFloat(v) || 0) * z;
      if (!isRoot) {
        this.place(pad, r);
        pad.style.borderWidth = `${px(cs.paddingTop)}px ${px(cs.paddingRight)}px ${px(cs.paddingBottom)}px ${px(cs.paddingLeft)}px`;
        const mt = px(cs.marginTop), mr = px(cs.marginRight), mb = px(cs.marginBottom), ml = px(cs.marginLeft);
        this.place(mar, { x: r.x - ml, y: r.y - mt, w: r.w + ml + mr, h: r.h + mt + mb });
        mar.style.borderWidth = `${mt}px ${mr}px ${mb}px ${ml}px`;
      } else {
        this.place(pad, null);
        this.place(mar, null);
      }
      if (!isRoot && !this.editing && !this.app.dnd.active) {
        tools.style.display = 'flex';
        const tw = tools.offsetWidth;
        const wrapW = this.wrap.clientWidth;
        let tx = Math.min(r.x + r.w - tw, wrapW - tw - 6);
        tx = Math.max(6, tx);
        let ty = r.y - 34;
        if (ty < 4) ty = Math.min(r.y + r.h + 6, this.wrap.clientHeight - 34);
        if (ty < 4) ty = 4;
        tools.style.left = tx + 'px';
        tools.style.top = ty + 'px';
      } else tools.style.display = 'none';
      const rte = this.$('.ov-rte');
      if (this.editing) {
        rte.hidden = false;
        rte.style.left = Math.max(6, r.x) + 'px';
        rte.style.top = Math.max(4, r.y - 40) + 'px';
      } else rte.hidden = true;
    } else {
      this.place(s, null);
      this.place(pad, null);
      this.place(mar, null);
      tools.style.display = 'none';
      this.$('.ov-rte').hidden = true;
    }

    const dr = this.$('.ov-drop');
    if (this.drop) {
      dr.className = 'ov-drop ' + this.drop.mode;
      this.place(dr, this.drop.r);
    } else this.place(dr, null);
  }

  // ——— События внутри iframe ———
  bindFrame() {
    const d = this.doc;
    const kid = (t) => t?.closest?.('[data-kid]')?.getAttribute('data-kid');
    d.addEventListener('mousemove', (e) => {
      if (this.app.dnd.active) return;
      this.hoverId = kid(e.target);
      this.app.onHover?.(this.hoverId);
    });
    d.addEventListener('mouseleave', () => {
      this.hoverId = null;
      this.app.onHover?.(null);
    });
    d.addEventListener('click', (e) => {
      if (this.editing && e.target.closest('[contenteditable="true"]')) return;
      e.preventDefault();
      if (this.editing) this.finishEdit();
      const id = kid(e.target);
      if (id) this.app.select(id);
    }, true);
    d.addEventListener('submit', (e) => e.preventDefault(), true);
    d.addEventListener('dblclick', (e) => {
      const id = kid(e.target);
      const n = this.P.nodes[id];
      if (n?.type === 'text') {
        this.app.select(id);
        this.startEdit(id, e.clientX, e.clientY);
      }
    });
    d.addEventListener('keydown', (e) => this.app.onKey(e, true));
    d.addEventListener('scroll', () => this.app.onLayout?.(), { passive: true });
  }

  // ——— Правка текста на месте ———
  startEdit(id, x, y) {
    if (this.editing) this.finishEdit();
    const el = this.map.get(id);
    if (!el) return;
    this.editing = id;
    el.contentEditable = 'true';
    el.focus();
    if (x != null && this.doc.caretRangeFromPoint) {
      const r = this.doc.caretRangeFromPoint(x, y);
      if (r) {
        const s = this.win.getSelection();
        s.removeAllRanges();
        s.addRange(r);
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.finishEdit();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.doc.execCommand('insertLineBreak');
      }
      e.stopPropagation();
    };
    const onPaste = (e) => {
      e.preventDefault();
      const t = (e.clipboardData || this.win.clipboardData).getData('text/plain');
      this.doc.execCommand('insertText', false, t);
    };
    const onBlur = () => setTimeout(() => this.editing === id && this.doc.activeElement !== el && this.finishEdit(), 0);
    el.addEventListener('keydown', onKey);
    el.addEventListener('paste', onPaste);
    el.addEventListener('blur', onBlur);
    this.cleanupEdit = () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('paste', onPaste);
      el.removeEventListener('blur', onBlur);
    };
    this.app.onEditChange?.(true);
  }

  finishEdit() {
    const id = this.editing;
    if (!id) return;
    const el = this.map.get(id);
    this.editing = null;
    this.cleanupEdit?.();
    if (el) {
      el.removeAttribute('contenteditable');
      const n = this.P.nodes[id];
      const html = cleanHtml(el.innerHTML.replace(/\s*data-kid="[^"]*"/g, ''), el.localName).trim();
      if (n && n.html !== html) {
        n.html = html;
        this.app.store.commit({ nodes: [id], textOnly: true });
      }
    }
    this.app.onEditChange?.(false);
  }

  rte(cmd) {
    if (cmd === 'done') return this.finishEdit();
    if (cmd === 'link') {
      const url = prompt('Ссылка (https://… или #якорь)', 'https://');
      if (url) this.doc.execCommand('createLink', false, url);
      return;
    }
    this.doc.execCommand(cmd);
  }

  // ——— Куда вставлять при перетаскивании ———
  axis(el) {
    const cs = this.win.getComputedStyle(el);
    if (cs.display.includes('grid')) return 'grid';
    if (cs.display.includes('flex')) return cs.flexDirection.startsWith('row') ? 'row' : 'col';
    return 'col';
  }

  findDrop(clientX, clientY, movingId) {
    const { x, y, inside } = this.toFrame(clientX, clientY);
    if (!inside) return null;
    const P = this.P;
    const page = this.app.page();
    let el = this.doc.elementFromPoint(x, y);
    let id = el?.closest?.('[data-kid]')?.getAttribute('data-kid') || page.root;
    if (movingId && isInside(P, id, movingId)) id = parentOf(P, movingId)?.id || page.root;
    let n = P.nodes[id];
    el = this.map.get(id);

    // У края контейнера с детьми — вставка рядом с ним, а не внутрь.
    if (isContainer(n) && n.type !== 'root' && n.children.length) {
      const r = el.getBoundingClientRect();
      const edge = Math.min(10, r.height / 4);
      if (y - r.top < edge || r.bottom - y < edge) return this.siblingDrop(id, x, y, movingId);
    }
    if (isContainer(n)) return this.insideDrop(id, x, y, movingId);
    return this.siblingDrop(id, x, y, movingId);
  }

  insideDrop(id, x, y, movingId) {
    const n = this.P.nodes[id];
    const el = this.map.get(id);
    const kids = n.children.filter((c) => c !== movingId && this.map.get(c)?.isConnected);
    if (!kids.length) return { parent: id, index: n.children.length, mode: 'box', r: this.rect(el) };
    const ax = this.axis(el);
    let index = n.children.length, before = null;
    for (const c of kids) {
      const r = this.map.get(c).getBoundingClientRect();
      const hit = ax === 'col' ? y < r.top + r.height / 2 : y < r.top || (y <= r.bottom && x < r.left + r.width / 2);
      if (hit) {
        index = n.children.indexOf(c);
        before = c;
        break;
      }
    }
    return { parent: id, index, ...this.lineFor(id, ax, before, kids[kids.length - 1]) };
  }

  siblingDrop(id, x, y, movingId) {
    const par = parentOf(this.P, id);
    if (!par) return null;
    const el = this.map.get(id);
    const pel = this.map.get(par.id);
    const ax = this.axis(pel);
    const r = el.getBoundingClientRect();
    const after = ax === 'col' ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
    let index = par.children.indexOf(id) + (after ? 1 : 0);
    const kids = par.children.filter((c) => c !== movingId);
    const before = par.children[index] && par.children[index] !== movingId ? par.children[index] : null;
    return { parent: par.id, index, ...this.lineFor(par.id, ax, before, kids[kids.length - 1]) };
  }

  lineFor(parentId, ax, beforeId, lastId) {
    const horiz = ax === 'col';
    const ref = beforeId ? this.map.get(beforeId) : this.map.get(lastId);
    const r = this.rect(ref);
    const t = 3;
    if (horiz) return { mode: 'line', r: { x: r.x, y: (beforeId ? r.y : r.y + r.h) - t / 2, w: r.w, h: t } };
    return { mode: 'line', r: { x: (beforeId ? r.x : r.x + r.w) - t / 2, y: r.y, w: t, h: r.h } };
  }
}
