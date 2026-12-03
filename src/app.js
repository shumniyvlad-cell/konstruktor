// Сборка редактора: состояние, действия над страницей, верхняя панель, страницы, линейка ширины, горячие клавиши.
import { BLOCKS, BASE_CSS, TEMPLATES } from './blocks.js';
import {
  BPS, bpForWidth, emptyProject, makePage, parseHtml, insertNodes, moveNode, removeNode, parentOf, pathTo,
  isContainer, nodeLabel, snapshotSubtree, pasteSubtree, uid, subtreeIds, safeAttr, cleanHtml, sanitizeProject,
} from './model.js';
import { Store, idbGet } from './store.js';
import { Canvas } from './canvas.js';
import { DnD } from './dnd.js';
import { Layers, escapeHtml as esc } from './layers.js';
import { Inspector } from './inspector.js';
import { collectFiles, pageToHtml, downloadSite, downloadJson, publishToGitHub, slugify } from './publish.js';

const $ = (s) => document.querySelector(s);

const app = {
  store: new Store(),
  sel: null,
  pageId: null,
  bp: 'base',
  state: 'normal',
  width: +localStorage.getItem('k-width') || 1440,
  clip: null,

  page() {
    const P = this.store.P;
    return P.pages.find((p) => p.id === this.pageId) || P.pages[0];
  },
  pageIndex() {
    return this.store.P.pages.indexOf(this.page());
  },
  labelOf(id) {
    return nodeLabel(this.store.P.nodes[id]);
  },

  // ——— Выбор ———
  select(id) {
    if (this.canvas.editing && this.canvas.editing !== id) this.canvas.finishEdit();
    this.sel = id && this.store.P.nodes[id] ? id : null;
    if (this.state !== 'normal') this.canvas.renderCss();
    if (this.sel) this.layers.reveal(this.sel);
    this.layers.render();
    this.inspector.render();
    renderCrumbs();
  },
  setState(s) {
    this.state = s;
    this.canvas.renderCss();
    this.inspector.render();
  },
  onHover() {},
  onLayout() {
    renderSize();
  },
  onEditChange() {},

  // ——— Действия ———
  commit(change, merge) {
    this.store.commit(change, merge);
  },
  insertBlock(block, parent, index) {
    const P = this.store.P;
    const ids = parseHtml(block.html, P.nodes);
    if (!insertNodes(P, parent, index, ids)) return;
    this.commit({ nodes: [parent] });
    this.select(ids[0]);
    setTimeout(() => this.canvas.el(ids[0])?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
  },
  // Клик по блоку без перетаскивания: секции — после текущей секции, остальное — внутрь выделенного или после него.
  quickInsert(block) {
    const P = this.store.P;
    const root = this.page().root;
    let parent = root, index = null;
    const sel = this.sel && P.nodes[this.sel];
    if (sel && sel.id !== root) {
      if (block.cat === 'content') {
        const top = pathTo(P, sel.id)[1];
        index = P.nodes[root].children.indexOf(top.id) + 1;
      } else if (isContainer(sel)) parent = sel.id;
      else {
        const par = parentOf(P, sel.id);
        parent = par.id;
        index = par.children.indexOf(sel.id) + 1;
      }
    }
    this.insertBlock(block, parent, index);
  },
  moveTo(id, parent, index) {
    const P = this.store.P;
    const from = parentOf(P, id)?.id;
    if (!moveNode(P, id, parent, index)) return;
    this.commit({ nodes: [from, parent] });
    this.select(id);
  },
  remove(id) {
    const P = this.store.P;
    if (!id || id === this.page().root) return;
    const par = parentOf(P, id);
    const idx = par.children.indexOf(id);
    removeNode(P, id);
    this.commit({ nodes: [par.id] });
    this.select(par.children[idx] || par.children[idx - 1] || par.id);
  },
  duplicate(id) {
    const P = this.store.P;
    if (!id || id === this.page().root) return;
    const par = parentOf(P, id);
    const copy = pasteSubtree(P, snapshotSubtree(P, id));
    insertNodes(P, par.id, par.children.indexOf(id) + 1, [copy]);
    this.commit({ nodes: [par.id] });
    this.select(copy);
  },
  shift(id, dir) {
    const P = this.store.P;
    const par = parentOf(P, id);
    if (!par) return;
    const i = par.children.indexOf(id), j = i + dir;
    if (j < 0 || j >= par.children.length) return;
    [par.children[i], par.children[j]] = [par.children[j], par.children[i]];
    this.commit({ nodes: [par.id] });
    this.select(id);
  },
  copy() {
    if (!this.sel || this.sel === this.page().root) return;
    this.clip = snapshotSubtree(this.store.P, this.sel);
    localStorage.setItem('k-clip', JSON.stringify(this.clip));
  },
  paste() {
    const clip = this.clip || JSON.parse(localStorage.getItem('k-clip') || 'null');
    if (!clip) return;
    const P = this.store.P;
    const id = pasteSubtree(P, clip);
    const sel = this.sel && P.nodes[this.sel];
    let parent = this.page().root, index = null;
    if (sel && sel.type !== 'root') {
      const par = parentOf(P, sel.id);
      parent = par.id;
      index = par.children.indexOf(sel.id) + 1;
    }
    insertNodes(P, parent, index, [id]);
    this.commit({ nodes: [parent] });
    this.select(id);
  },
  tool(t) {
    const id = this.sel;
    if (t === 'parent') {
      const par = parentOf(this.store.P, id);
      if (par) this.select(par.id);
    } else if (t === 'up') this.shift(id, -1);
    else if (t === 'down') this.shift(id, 1);
    else if (t === 'dup') this.duplicate(id);
    else if (t === 'del') this.remove(id);
  },
  rename(id, name) {
    const n = this.store.P.nodes[id];
    if (!n) return;
    if (name) n.name = name;
    else delete n.name;
    this.commit({ layers: true });
    this.layers.render();
    renderCrumbs();
  },
  setAttr(id, k, v, rerender = false) {
    const n = this.store.P.nodes[id];
    if (v != null && !safeAttr(k, v)) return;
    if (v == null || (v === '' && k === 'target')) delete n.attrs[k];
    else n.attrs[k] = v;
    this.commit({ nodes: [id] }, rerender ? null : `attr:${id}:${k}`);
    if (rerender) this.inspector.render();
    else if (k === 'src') {
      const img = document.querySelector('.img-prev img');
      if (img) img.src = v;
    }
  },
  setTag(id, tag, attrs) {
    const n = this.store.P.nodes[id];
    n.tag = tag;
    if (n.html != null) n.html = cleanHtml(n.html, tag);
    if (attrs) Object.assign(n.attrs, attrs);
    if (tag !== 'a') {
      delete n.attrs.href;
      delete n.attrs.target;
    }
    this.commit({ nodes: [id] });
    this.inspector.render();
    this.layers.render();
  },
  setRaw(id, html) {
    this.store.P.nodes[id].html = cleanHtml(html, this.store.P.nodes[id].tag);
    this.commit({ nodes: [id] });
  },
  addClass(id, c) {
    const n = this.store.P.nodes[id];
    if (!n.classes.includes(c)) n.classes.push(c);
    this.commit({ nodes: [id], css: true });
    this.inspector.render();
  },
  removeClass(id, c) {
    const n = this.store.P.nodes[id];
    n.classes = n.classes.filter((x) => x !== c);
    this.commit({ nodes: [id] });
    this.inspector.render();
  },
  setPageProp(k, v) {
    const p = this.page();
    p[k] = k === 'slug' ? slugify(v) : v;
    this.commit({ page: true }, `page:${p.id}:${k}`);
    if (k === 'name') {
      $('#page-name').textContent = v;
      renderCrumbs();
    }
  },
  pickImage(cb) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files[0];
      if (!f) return;
      cb(await shrinkImage(f));
    };
    inp.click();
  },

  onKey(e, fromFrame) {
    const t = e.target;
    if (!fromFrame && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (this.canvas.editing) return;
    if ($('#dlg').open) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && (k === 'z' || k === 'я')) {
      e.preventDefault();
      e.shiftKey ? this.store.redo() : this.store.undo();
    } else if (mod && (k === 'y' || k === 'н')) {
      e.preventDefault();
      this.store.redo();
    } else if (mod && (k === 'd' || k === 'в')) {
      e.preventDefault();
      this.duplicate(this.sel);
    } else if (mod && (k === 'c' || k === 'с')) {
      this.copy();
    } else if (mod && (k === 'v' || k === 'м')) {
      e.preventDefault();
      this.paste();
    } else if (k === 'delete' || k === 'backspace') {
      e.preventDefault();
      this.remove(this.sel);
    } else if (k === 'escape') {
      this.tool('parent');
    } else if (k === 'enter' && this.store.P.nodes[this.sel]?.type === 'text') {
      e.preventDefault();
      this.canvas.startEdit(this.sel);
    } else if (e.altKey && k === 'arrowup') {
      e.preventDefault();
      this.shift(this.sel, -1);
    } else if (e.altKey && k === 'arrowdown') {
      e.preventDefault();
      this.shift(this.sel, 1);
    }
  },
};

async function shrinkImage(file) {
  const url = await new Promise((r) => {
    const fr = new FileReader();
    fr.onload = () => r(fr.result);
    fr.readAsDataURL(file);
  });
  if (file.size < 400 * 1024 || file.type === 'image/svg+xml' || file.type === 'image/gif') return url;
  const img = new Image();
  await new Promise((r) => ((img.onload = r), (img.src = url)));
  const k = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
}

// ——— Диалоги ———
function dialog({ title, body, actions, onOpen, wide }) {
  const dlg = $('#dlg');
  $('#dlg-title').textContent = title;
  $('#dlg-body').innerHTML = body;
  $('#dlg-actions').innerHTML = actions.map((a) => `<button value="${a.value}" class="tb-btn${a.primary ? ' primary' : ''}${a.danger ? ' danger' : ''}"${a.keep ? ' data-keep' : ''}>${a.label}</button>`).join('');
  dlg.classList.toggle('wide', !!wide);
  dlg.showModal();
  onOpen?.(dlg);
  const p = new Promise((res) => {
    const onClick = (e) => {
      const b = e.target.closest('#dlg-actions button');
      if (!b) return;
      if (b.hasAttribute('data-keep')) {
        e.preventDefault();
        p.keep?.(b.value);
      }
    };
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('close', function h() {
      dlg.removeEventListener('close', h);
      dlg.removeEventListener('click', onClick);
      res(dlg.returnValue);
    });
  });
  return p;
}

// ——— Отрисовка частей интерфейса ———
function renderCrumbs() {
  const P = app.store.P;
  const box = $('#crumbs');
  if (!app.sel) {
    box.innerHTML = '<span class="muted">Кликните по элементу на холсте</span>';
    return;
  }
  const path = pathTo(P, app.sel);
  box.innerHTML = path.map((n, i) => `${i ? '<span class="sep">›</span>' : ''}<button data-id="${esc(n.id)}" class="${n.id === app.sel ? 'on' : ''}">${esc(n.type === 'root' ? app.page().name : nodeLabel(n))}</button>`).join('');
}

function renderSize() {
  $('#size-w').textContent = app.width;
  $('#size-h').textContent = app.canvas.docHeight() || 'авто';
  $('#zoom').textContent = `Авто · ${Math.round(app.canvas.zoom * 100)}%`;
}

function renderBlocks(cat) {
  const list = BLOCKS.filter((b) => b.cat === cat);
  $('#blocks').innerHTML = `<div class="block-grid${cat === 'content' ? ' wide' : ''}">${list.map((b) => `<button class="block" data-block="${b.id}" title="Перетащите на холст или кликните">${b.icon}<span>${esc(b.label)}</span></button>`).join('')}</div>`;
}

function renderPageMenu() {
  const P = app.store.P;
  $('#page-name').textContent = app.page().name;
  $('#page-menu').innerHTML = P.pages.map((p, i) => `<div class="pm-row${p.id === app.page().id ? ' on' : ''}">
      <button class="pm-name" data-page="${esc(p.id)}">${esc(p.name)}<span class="muted small">/${esc(collectName(p, i))}</span></button>
      <button class="icon-btn sm" data-page-act="dup" data-id="${esc(p.id)}" title="Дублировать">⧉</button>
      ${P.pages.length > 1 ? `<button class="icon-btn sm" data-page-act="del" data-id="${esc(p.id)}" title="Удалить">×</button>` : ''}
    </div>`).join('') + `<hr><button data-page-act="new" data-tpl="blank">+ Пустая страница</button><button data-page-act="new" data-tpl="landing">+ Страница из шаблона лендинга</button>`;
}
const collectName = (p, i) => (i === 0 && !p.slug ? '' : p.slug || slugify(p.name));

function renderUndo() {
  $('#undo-btn').disabled = !app.store.past.length;
  $('#redo-btn').disabled = !app.store.future.length;
}

function renderRuler() {
  const min = 320, max = 1920;
  const range = $('#width-range');
  range.value = app.width;
  const pct = (w) => ((w - min) / (max - min)) * 100;
  range.style.setProperty('--p', pct(app.width) + '%');
  const marks = [];
  for (let i = 0; i <= 8; i++) {
    const w = Math.round(min + ((max - min) * i) / 8);
    marks.push(`<span class="tick" style="left:${pct(w)}%"><i></i>${w}</span>`);
  }
  BPS.filter((b) => b.max).forEach((b) => marks.push(`<span class="bp-mark" style="left:${pct(b.max)}%" title="${b.name} ≤ ${b.max}"></span>`));
  $('#ticks').innerHTML = marks.join('');
  const bp = BPS.find((b) => b.id === app.bp);
  $('#dev-name').innerHTML = `${bp.name}${bp.max ? `<small>≤ ${bp.max}</small>` : ''}`;
  document.querySelectorAll('.dev-btn').forEach((b) => b.classList.toggle('on', bpForWidth(+b.dataset.w) === app.bp));
}

function setWidth(w) {
  w = Math.max(320, Math.min(1920, Math.round(w)));
  app.width = w;
  localStorage.setItem('k-width', w);
  app.canvas.setWidth(w);
  const bp = bpForWidth(w);
  const changed = bp !== app.bp;
  app.bp = bp;
  renderRuler();
  renderSize();
  if (changed) app.inspector.render();
}

function selectPage(id) {
  app.pageId = id;
  app.sel = null;
  localStorage.setItem('k-page', id);
  app.canvas.renderPage();
  app.layers.render();
  app.inspector.render();
  renderPageMenu();
  renderCrumbs();
}

function newProject() {
  const P = emptyProject(BASE_CSS);
  makePage(P, 'Главная', TEMPLATES.landing, { slug: 'index' });
  return P;
}

function toggleMenu(btn, menu, force) {
  const open = force ?? menu.hidden;
  document.querySelectorAll('.menu').forEach((m) => (m.hidden = true));
  menu.hidden = !open;
}

// ——— Запуск ———
async function boot() {
  let P = null;
  try {
    P = await idbGet('project');
  } catch (e) {
    console.warn(e);
  }
  if (!P || !P.pages?.length) P = newProject();
  app.store.load(P);
  app.pageId = localStorage.getItem('k-page');
  if (!P.pages.find((p) => p.id === app.pageId)) app.pageId = P.pages[0].id;

  app.canvas = new Canvas(app, $('#canvas-wrap'));
  app.dnd = new DnD(app);
  app.layers = new Layers(app, $('#layers'));
  app.inspector = new Inspector(app, $('.right'));
  await app.canvas.ready;

  app.store.onSaveState = (s) => {
    const el = $('#save-state');
    el.textContent = s === 'saving' ? 'Сохраняю…' : s === 'error' ? 'Не сохранилось' : 'Сохранено';
    el.className = 'save-state ' + s;
  };

  app.store.on((ch) => {
    const P = app.store.P;
    if (ch.full) {
      if (!P.pages.find((p) => p.id === app.pageId)) app.pageId = P.pages[0].id;
      if (app.sel && !P.nodes[app.sel]) app.sel = null;
      app.canvas.renderPage();
      app.layers.render();
      app.inspector.render();
      renderPageMenu();
      renderCrumbs();
    } else {
      const seen = new Set();
      (ch.nodes || []).filter(Boolean).forEach((id) => {
        if (seen.has(id) || !P.nodes[id]) return;
        seen.add(id);
        app.canvas.refreshNode(id);
      });
      if (ch.css || ch.nodes) app.canvas.renderCss();
      if (ch.nodes && !ch.textOnly) app.layers.render();
    }
    renderUndo();
  });

  app.canvas.renderPage();
  app.layers.render();
  app.inspector.render();
  renderBlocks('components');
  renderPageMenu();
  renderCrumbs();
  renderUndo();
  setWidth(app.width);
  bindUi();
}

function bindUi() {
  // Блоки
  $('#block-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    document.querySelectorAll('#block-tabs button').forEach((x) => x.classList.toggle('on', x === b));
    renderBlocks(b.dataset.cat);
  });
  $('#blocks').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-block]');
    if (!el) return;
    e.preventDefault();
    const block = BLOCKS.find((b) => b.id === el.dataset.block);
    app.dnd.start({ kind: 'new', block }, e, { threshold: 4, onClick: () => app.quickInsert(block) });
  });

  // Крошки
  $('#crumbs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b) app.select(b.dataset.id);
  });

  // Имя выделенного
  $('#sel-name').addEventListener('change', (e) => app.sel && app.rename(app.sel, e.target.value.trim()));
  $('#sel-name').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') e.target.blur();
  });

  // История
  $('#undo-btn').onclick = () => app.store.undo();
  $('#redo-btn').onclick = () => app.store.redo();
  $('#outline-btn').onclick = (e) => {
    app.canvas.setOutlines(!app.canvas.outlines);
    e.currentTarget.classList.toggle('on', app.canvas.outlines);
  };

  // Линейка ширины
  $('#width-range').addEventListener('input', (e) => setWidth(+e.target.value));
  $('#fit-btn').onclick = () => setWidth($('#canvas-wrap').clientWidth - 48);
  document.querySelectorAll('.dev-btn').forEach((b) => (b.onclick = () => setWidth(+b.dataset.w)));

  // Меню
  $('#file-btn').onclick = (e) => {
    e.stopPropagation();
    toggleMenu(e.currentTarget, $('#file-menu'));
  };
  $('#page-btn').onclick = (e) => {
    e.stopPropagation();
    renderPageMenu();
    toggleMenu(e.currentTarget, $('#page-menu'));
  };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu')) document.querySelectorAll('.menu').forEach((m) => (m.hidden = true));
  });
  $('#page-menu').addEventListener('click', (e) => {
    const P = app.store.P;
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.page) {
      selectPage(b.dataset.page);
      $('#page-menu').hidden = true;
      return;
    }
    const act = b.dataset.pageAct;
    if (act === 'new') {
      const name = prompt('Название страницы', 'Новая страница');
      if (!name) return;
      const pg = makePage(P, name, TEMPLATES[b.dataset.tpl], { slug: slugify(name) });
      app.commit({ page: true });
      selectPage(pg.id);
      $('#page-menu').hidden = true;
    } else if (act === 'dup') {
      const src = P.pages.find((p) => p.id === b.dataset.id);
      const rootCopy = pasteSubtree(P, snapshotSubtree(P, src.root));
      const pg = { ...src, id: uid(), name: src.name + ' (копия)', slug: slugify(src.name + '-kopiya'), root: rootCopy };
      P.pages.splice(P.pages.indexOf(src) + 1, 0, pg);
      app.commit({ page: true });
      selectPage(pg.id);
    } else if (act === 'del') {
      const pg = P.pages.find((p) => p.id === b.dataset.id);
      if (!confirm(`Удалить страницу «${pg.name}»?`)) return;
      subtreeIds(P, pg.root).forEach((x) => delete P.nodes[x]);
      P.pages = P.pages.filter((p) => p !== pg);
      app.commit({ page: true });
      selectPage(P.pages[0].id);
    }
  });

  $('#file-menu').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    $('#file-menu').hidden = true;
    const act = b.dataset.act;
    if (act === 'import-html') importHtml();
    if (act === 'theme') editTheme();
    if (act === 'save-json') downloadJson(`${slugify(app.store.P.name)}.konstruktor.json`, app.store.P);
    if (act === 'open-json') $('#json-input').click();
    if (act === 'new-project') {
      const r = await dialog({ title: 'Новый проект', body: '<p>Текущий проект будет заменён шаблоном. Сначала сохраните его в файл, если нужен.</p>', actions: [{ label: 'Отмена', value: '' }, { label: 'Начать заново', value: 'ok', danger: true }] });
      if (r === 'ok') {
        app.store.P = newProject();
        app.store.commit({ full: true });
        selectPage(app.store.P.pages[0].id);
      }
    }
  });
  $('#json-input').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const P = sanitizeProject(JSON.parse(await f.text()));
      app.store.P = P;
      app.store.commit({ full: true });
      selectPage(P.pages[0].id);
    } catch (err) {
      alert('Не открылось: ' + err.message);
    }
    e.target.value = '';
  });

  // Верхние кнопки
  $('#theme-btn').onclick = () => {
    document.body.classList.toggle('light');
    localStorage.setItem('k-ui', document.body.classList.contains('light') ? 'light' : 'dark');
  };
  $('#preview-btn').onclick = () => {
    // Просмотр в песочнице: у страницы нет доступа к редактору и сохранённому токену.
    const html = pageToHtml(app.store.P, app.page());
    const shell = `<!doctype html><meta charset="utf-8"><title>Просмотр</title><style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block}</style><iframe sandbox="allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox" srcdoc="${esc(html)}"></iframe>`;
    window.open(URL.createObjectURL(new Blob([shell], { type: 'text/html' })), '_blank');
  };
  $('#download-btn').onclick = () => downloadSite(app.store.P);
  $('#code-btn').onclick = showCode;
  $('#publish-btn').onclick = publishDialog;

  // Клавиши
  document.addEventListener('keydown', (e) => app.onKey(e, false));
}

async function showCode() {
  const html = pageToHtml(app.store.P, app.page());
  await dialog({
    title: `Код страницы «${app.page().name}»`,
    wide: true,
    body: `<textarea class="inp code" rows="22" readonly>${esc(html)}</textarea>`,
    actions: [{ label: 'Скопировать', value: 'copy', keep: true }, { label: 'Закрыть', value: '', primary: true }],
    onOpen: (d) => d.querySelector('[value="copy"]').addEventListener('click', () => navigator.clipboard.writeText(html)),
  });
}

async function importHtml() {
  const r = await dialog({
    title: 'Вставить HTML на страницу',
    wide: true,
    body: `<p class="hint">Вставьте код секции или целой страницы. Скрипты вырезаются, стили из &lt;style&gt; добавятся в тему.</p><textarea class="inp code" rows="14" id="imp-html" placeholder="<section>…</section>"></textarea>
      <label class="check"><input type="checkbox" id="imp-replace"> Заменить содержимое страницы</label>`,
    actions: [{ label: 'Отмена', value: '' }, { label: 'Вставить', value: 'ok', primary: true }],
  });
  if (r !== 'ok') return;
  let html = $('#imp-html').value;
  const P = app.store.P;
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  if (styles.length) P.css += '\n' + styles.join('\n');
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) html = bodyMatch[1];
  const root = P.nodes[app.page().root];
  if ($('#imp-replace').checked) root.children.slice().forEach((c) => removeNode(P, c));
  const ids = parseHtml(html, P.nodes);
  insertNodes(P, root.id, null, ids);
  app.commit({ full: true });
}

async function editTheme() {
  const r = await dialog({
    title: 'Тема сайта (общий CSS)',
    wide: true,
    body: `<p class="hint">Здесь живут стили-пресеты (.k-btn, .k-h1 и свои). Их видно в списке «Стиль» справа. Правка темы меняет все элементы с этим стилем на всех страницах.</p><textarea class="inp code" rows="22" id="theme-css">${esc(app.store.P.css)}</textarea>`,
    actions: [{ label: 'Отмена', value: '' }, { label: 'Сохранить тему', value: 'ok', primary: true }],
  });
  if (r !== 'ok') return;
  app.store.P.css = $('#theme-css').value;
  app.commit({ css: true });
  app.inspector.render();
}

async function publishDialog() {
  const cfg = JSON.parse(localStorage.getItem('k-gh') || '{}');
  const files = collectFiles(app.store.P);
  const go = dialog({
    title: 'Опубликовать на GitHub Pages',
    body: `<p class="hint">Страницы (${files.map((f) => f.path).join(', ')}) уйдут в репозиторий, GitHub Pages включится сам. Нужен токен GitHub с правом <b>repo</b> (Settings → Developer settings → Tokens). Токен хранится только в этом браузере.</p>
      <div class="ctl"><label>Токен</label><input class="inp" id="gh-token" type="password" value="${esc(cfg.token || '')}" placeholder="ghp_… или github_pat_…"></div>
      <div class="ctl"><label>Владелец</label><input class="inp" id="gh-owner" value="${esc(cfg.owner || '')}" placeholder="пусто = ваш аккаунт"></div>
      <div class="ctl"><label>Репозиторий</label><input class="inp" id="gh-repo" value="${esc(cfg.repo || slugify(app.store.P.name))}" placeholder="my-site"></div>
      <div class="ctl"><label>Ветка</label><input class="inp" id="gh-branch" value="${esc(cfg.branch || 'main')}"></div>
      <div class="ctl"><label>Папка</label><input class="inp" id="gh-dir" value="${esc(cfg.dir || '')}" placeholder="пусто = корень"></div>
      <pre class="log" id="gh-log"></pre>`,
    actions: [{ label: 'Закрыть', value: '' }, { label: 'Опубликовать', value: 'go', primary: true, keep: true }],
  });
  go.keep = async () => {
    const c = {
      token: $('#gh-token').value.trim(), owner: $('#gh-owner').value.trim(), repo: slugify($('#gh-repo').value),
      branch: $('#gh-branch').value.trim() || 'main', dir: $('#gh-dir').value.trim(),
    };
    localStorage.setItem('k-gh', JSON.stringify(c));
    const logEl = $('#gh-log');
    const log = (m) => (logEl.textContent += m + '\n');
    logEl.textContent = '';
    if (!c.token) return log('Нужен токен.');
    const btn = document.querySelector('#dlg-actions [value="go"]');
    btn.disabled = true;
    try {
      const url = await publishToGitHub({ ...c, files: collectFiles(app.store.P), log });
      log('Готово. Сайт появится через 1–2 минуты:');
      logEl.insertAdjacentHTML('beforeend', `<a href="${esc(url)}" target="_blank">${esc(url)}</a>`);
    } catch (err) {
      log('Ошибка: ' + err.message);
    }
    btn.disabled = false;
  };
}

if (localStorage.getItem('k-ui') === 'light') document.body.classList.add('light');
boot();
window.__k = app;
