// Правая панель: имя, стили-пресеты, состояние, содержание и настройки стиля по секторам.
// Правка пишется в текущий брейкпоинт (по ширине холста) и текущее состояние.
import { BPS, STATES, getStyle, setStyle, nodeLabel, TYPE_NAMES } from './model.js';
import { escapeHtml as esc } from './layers.js';

const UNITLESS = new Set(['line-height', 'opacity', 'z-index', 'font-weight', 'flex-grow', 'flex-shrink', 'order']);
const FONTS = [
  ['Inter, sans-serif', 'Inter'], ['Manrope, sans-serif', 'Manrope'], ['Unbounded, sans-serif', 'Unbounded'],
  ['Montserrat, sans-serif', 'Montserrat'], ['"PT Serif", serif', 'PT Serif'], ['"JetBrains Mono", monospace', 'JetBrains Mono'],
  ['system-ui, sans-serif', 'Системный'], ['Georgia, serif', 'Georgia'],
];
const SHADOWS = [
  ['none', 'Нет'], ['0 1px 2px rgba(0,0,0,.08)', 'Тонкая'], ['0 8px 24px rgba(15,17,21,.12)', 'Мягкая'],
  ['0 24px 60px rgba(15,17,21,.22)', 'Глубокая'], ['0 0 0 1px rgba(15,17,21,.08), 0 12px 32px rgba(15,17,21,.1)', 'Карточка'],
  ['0 0 40px rgba(51,85,255,.45)', 'Свечение'],
];

const SECTORS = [
  { id: 'bg', name: 'Фон', c: '#ff7a3d', rows: [
    ['color', 'background-color', 'Цвет'],
    ['bgimg', 'background-image', 'Картинка'],
    ['select', 'background-size', 'Размер', [['cover', 'Заполнить'], ['contain', 'Вписать'], ['auto', 'Как есть']]],
    ['select', 'background-position', 'Позиция', [['center', 'Центр'], ['top', 'Верх'], ['bottom', 'Низ'], ['left', 'Лево'], ['right', 'Право']]],
    ['select', 'background-repeat', 'Повтор', [['no-repeat', 'Нет'], ['repeat', 'Да']]],
  ] },
  { id: 'geo', name: 'Геометрия', c: '#22c08a', rows: [
    ['pair', ['width', 'Ширина'], ['height', 'Высота']],
    ['pair', ['min-width', 'Мин. ш.'], ['max-width', 'Макс. ш.']],
    ['pair', ['min-height', 'Мин. в.'], ['max-height', 'Макс. в.']],
    ['box4', 'padding', 'Отс. внутр', ['padding-top', 'padding-right', 'padding-bottom', 'padding-left']],
    ['box4', 'margin', 'Отс. внеш', ['margin-top', 'margin-right', 'margin-bottom', 'margin-left']],
    ['unit', 'border-radius', 'Радиус'],
    ['select', 'overflow', 'Обрезка', [['visible', 'Нет'], ['hidden', 'Обрезать'], ['auto', 'Прокрутка']]],
    ['select', 'aspect-ratio', 'Пропорции', [['1/1', '1:1'], ['4/3', '4:3'], ['3/2', '3:2'], ['16/9', '16:9'], ['3/4', '3:4'], ['9/16', '9:16']]],
    ['select', 'object-fit', 'Вписать фото', [['cover', 'Заполнить'], ['contain', 'Целиком'], ['fill', 'Растянуть']]],
  ] },
  { id: 'layout', name: 'Расположение', c: '#8b5cf6', rows: [
    ['select', 'display', 'Тип', [['block', 'Блок'], ['flex', 'Флекс: в ряд или столбик'], ['grid', 'Сетка'], ['inline-block', 'В строку'], ['inline-flex', 'Флекс в строку'], ['none', 'Скрыть']]],
    ['seg', 'flex-direction', 'Поток', [['column', '↓'], ['row', '→'], ['column-reverse', '↑'], ['row-reverse', '←']], 'flex'],
    ['seg', 'justify-content', 'Вдоль', [['flex-start', 'Нач.'], ['center', 'Центр'], ['flex-end', 'Конец'], ['space-between', 'Между']], 'fg'],
    ['seg', 'align-items', 'Поперёк', [['flex-start', 'Нач.'], ['center', 'Центр'], ['flex-end', 'Конец'], ['stretch', 'Тянуть']], 'fg'],
    ['seg', 'flex-wrap', 'Перенос', [['nowrap', 'Нет'], ['wrap', 'Да']], 'flex'],
    ['unit', 'gap', 'Зазор', null, 'fg'],
    ['cols', 'grid-template-columns', 'Колонки', null, 'grid'],
    ['seg', 'align-self', 'Сам', [['flex-start', 'Нач.'], ['center', 'Центр'], ['flex-end', 'Конец'], ['stretch', 'Тянуть']]],
    ['unit', 'flex-grow', 'Растягив.'],
  ] },
  { id: 'text', name: 'Текст', c: '#3d7bff', rows: [
    ['select', 'font-family', 'Шрифт', FONTS],
    ['pair', ['font-size', 'Размер'], ['line-height', 'Интерв.']],
    ['select', 'font-weight', 'Насыщ.', [['400', 'Обычный'], ['500', 'Средний'], ['600', 'Полужирный'], ['700', 'Жирный'], ['800', 'Очень жирный']]],
    ['unit', 'letter-spacing', 'Трекинг'],
    ['color', 'color', 'Цвет'],
    ['seg', 'text-align', 'Выравн.', [['left', 'Лево'], ['center', 'Центр'], ['right', 'Право'], ['justify', 'Ширина']]],
    ['seg', 'text-transform', 'Регистр', [['none', 'Аа'], ['uppercase', 'АА'], ['lowercase', 'аа']]],
    ['seg', 'text-decoration-line', 'Линия', [['none', 'Нет'], ['underline', 'Подч.'], ['line-through', 'Зачёрк.']]],
  ] },
  { id: 'border', name: 'Граница и тень', c: '#f43f7a', rows: [
    ['unit', 'border-width', 'Толщина'],
    ['select', 'border-style', 'Линия', [['solid', 'Сплошная'], ['dashed', 'Штрих'], ['dotted', 'Точки'], ['none', 'Нет']]],
    ['color', 'border-color', 'Цвет'],
    ['select', 'box-shadow', 'Тень', SHADOWS],
  ] },
  { id: 'fx', name: 'Эффекты', c: '#14b8c4', rows: [
    ['unit', 'opacity', 'Видимость'],
    ['select', 'transition', 'Анимация', [['all .2s ease', 'Быстрая'], ['all .4s ease', 'Плавная'], ['all .8s cubic-bezier(.2,.8,.2,1)', 'Медленная'], ['none', 'Нет']]],
    ['text', 'transform', 'Трансформ', 'scale(1.03) / translateY(-4px)'],
    ['text', 'backdrop-filter', 'Стекло', 'blur(12px)'],
    ['select', 'cursor', 'Курсор', [['pointer', 'Рука'], ['default', 'Стрелка'], ['text', 'Текст']]],
  ] },
  { id: 'pos', name: 'Позиция', c: '#94a3b8', rows: [
    ['select', 'position', 'Режим', [['static', 'Обычный'], ['relative', 'Относит.'], ['absolute', 'Поверх'], ['fixed', 'К экрану'], ['sticky', 'Липкий']]],
    ['box4', 'inset', 'Смещения', ['top', 'right', 'bottom', 'left']],
    ['unit', 'z-index', 'Слой'],
  ] },
];

const BOX_ICONS = ['<path d="M5 6h14"/>', '<path d="M18 5v14"/>', '<path d="M5 18h14"/>', '<path d="M6 5v14"/>'];
const sv = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const RESET = sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>');
const LINK = sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>');

function toHex(c) {
  if (!c) return '#000000';
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1)].map((x) => x + x).join('');
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return '#000000';
  return '#' + m[1].split(',').slice(0, 3).map((x) => (+x.trim()).toString(16).padStart(2, '0')).join('');
}

export class Inspector {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.closed = new Set(JSON.parse(localStorage.getItem('k-closed') || '["pos","fx","border"]'));
    this.linked = { padding: false, margin: false, inset: false };
    root.addEventListener('input', (e) => this.onInput(e));
    root.addEventListener('change', (e) => this.onChange(e));
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('pointerdown', (e) => this.onScrub(e));
    root.addEventListener('keydown', (e) => e.stopPropagation());
  }

  get P() {
    return this.app.store.P;
  }
  get node() {
    return this.P.nodes[this.app.sel];
  }

  computed(prop) {
    const el = this.app.canvas.el(this.app.sel);
    if (!el || !this.app.canvas.win) return '';
    return this.app.canvas.win.getComputedStyle(el).getPropertyValue(prop);
  }

  own(prop) {
    return getStyle(this.node, this.app.bp, this.app.state, prop);
  }

  render() {
    const n = this.node;
    const head = document.getElementById('sel-type');
    const nameInp = document.getElementById('sel-name');
    const props = document.getElementById('props');
    if (!n) {
      head.textContent = 'Ничего не выбрано';
      nameInp.value = '';
      nameInp.disabled = true;
      props.hidden = true;
      return;
    }
    head.innerHTML = `${esc(n.type === 'root' ? 'Страница' : TYPE_NAMES[n.type] || 'Элемент')} <span class="tag">&lt;${esc(n.tag)}&gt;</span>`;
    nameInp.disabled = n.type === 'root';
    nameInp.value = n.type === 'root' ? this.app.page().name : nodeLabel(n);
    props.hidden = false;
    this.renderPresets();
    this.renderStates();
    this.root.querySelector('#traits').innerHTML = this.contentHtml(n);
    this.root.querySelector('#styles').innerHTML = this.stylesHtml(n);
  }

  // ——— Пресеты (классы темы) ———
  themeClasses() {
    const set = new Set();
    (this.P.css || '').replace(/\.([a-zA-Z][\w-]*)/g, (_, c) => set.add(c));
    return [...set].sort();
  }

  renderPresets() {
    const n = this.node;
    const box = this.root.querySelector('#selectors');
    const used = n.classes || [];
    const free = this.themeClasses().filter((c) => !used.includes(c));
    box.innerHTML = `<div class="chips">${used.map((c) => `<span class="chip">${esc(c)}<button data-act="rm-class" data-cls="${esc(c)}" title="Убрать">×</button></span>`).join('') || '<span class="muted small">Свой стиль элемента</span>'}</div>
      <select class="inp" data-act="add-class"><option value="">+ Добавить стиль из темы</option>${free.map((c) => `<option>${esc(c)}</option>`).join('')}<option value="__new">Новый стиль…</option></select>`;
  }

  renderStates() {
    const st = this.root.querySelector('#states');
    st.querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.state || 'normal') === this.app.state));
    const bp = BPS.find((b) => b.id === this.app.bp);
    this.root.querySelector('#bp-note').innerHTML = `Правки пишутся для: <b>${bp.name}${bp.max ? ' ≤ ' + bp.max : ''}</b> · <b>${STATES.find((s) => s.id === this.app.state).name}</b>`;
  }

  // ——— Содержание ———
  contentHtml(n) {
    const a = n.attrs || {};
    const f = (label, attr, ph = '', type = 'text') =>
      `<div class="ctl"><label>${label}</label><input class="inp" type="${type}" data-attr="${attr}" value="${esc(a[attr] ?? '')}" placeholder="${esc(ph)}"></div>`;
    let h = '';
    if (n.type === 'root') {
      const p = this.app.page();
      const pf = (label, key, ph) => `<div class="ctl"><label>${label}</label><input class="inp" data-page="${key}" value="${esc(p[key] || '')}" placeholder="${esc(ph)}"></div>`;
      return pf('Название', 'name', 'Главная') + pf('Адрес', 'slug', this.app.pageIndex() === 0 ? 'index' : 'about') +
        pf('Заголовок', 'title', 'Title для поиска и вкладки') + pf('Описание', 'desc', 'Пара фраз для поиска и соцсетей') +
        `<p class="hint">Фон и шрифт всей страницы меняются в секторах ниже.</p>`;
    }
    const tags = n.type === 'text'
      ? ['h1', 'h2', 'h3', 'h4', 'p', 'span', 'a', 'button', 'li', 'blockquote', 'summary', 'label']
      : n.type === 'box' ? ['div', 'section', 'header', 'footer', 'nav', 'main', 'article', 'aside', 'form', 'ul', 'ol', 'li', 'details', 'figure', 'a'] : null;
    if (tags) h += `<div class="ctl"><label>Тег</label><select class="inp" data-tag>${tags.map((t) => `<option${t === n.tag ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
    if (n.type === 'text') h += `<p class="hint">Текст правится двойным кликом прямо на холсте.</p>`;
    if (n.tag === 'a') {
      h += `<div class="ctl"><label>Действие</label><div class="seg2"><span class="on">Ссылка</span></div></div>`;
      h += f('Адрес', 'href', 'https://… или #якорь или about.html');
      h += `<div class="ctl"><label></label><label class="check"><input type="checkbox" data-blank ${a.target === '_blank' ? 'checked' : ''}> В новой вкладке</label></div>`;
    } else if (n.type === 'text' || n.type === 'box') {
      h += `<div class="ctl"><label>Действие</label><button class="tb-btn small" data-act="make-link">Сделать ссылкой</button></div>`;
    }
    if (n.type === 'image') {
      h += `<div class="img-prev"><img src="${esc(a.src || '')}" alt=""></div>`;
      h += f('Картинка', 'src', 'https://…');
      h += `<div class="ctl"><label></label><button class="tb-btn small" data-act="upload">Загрузить с компьютера</button></div>`;
      h += f('Описание', 'alt', 'Что на фото (для поиска)');
    }
    if (n.tag === 'iframe') h += f('Адрес', 'src', 'https://www.youtube.com/embed/…');
    if (n.tag === 'input') h += f('Подсказка', 'placeholder') + f('Имя поля', 'name') + f('Тип', 'type', 'text / tel / email');
    if (n.tag === 'form') h += f('Куда слать', 'action', 'https://formsubmit.co/почта') + f('Метод', 'method', 'POST');
    if (n.type === 'raw') h += `<div class="ctl col"><label>Код</label><textarea class="inp code" rows="8" data-raw>${esc(n.html || '')}</textarea><button class="tb-btn small" data-act="apply-raw">Применить код</button></div>`;
    h += f('Якорь', 'id', 'например price → ссылка #price');
    const skip = new Set(['id', 'href', 'target', 'src', 'alt', 'placeholder', 'name', 'type', 'action', 'method']);
    const extra = Object.entries(a).filter(([k]) => !skip.has(k));
    h += `<details class="attrs"${extra.length ? ' open' : ''}><summary>Атрибуты (${extra.length})</summary>
      ${extra.map(([k, v]) => `<div class="attr-row"><input class="inp" value="${esc(k)}" disabled><input class="inp" data-attr="${esc(k)}" value="${esc(v)}"><button class="icon-btn sm" data-act="rm-attr" data-k="${esc(k)}" title="Удалить">×</button></div>`).join('')}
      <div class="attr-row"><input class="inp" id="new-attr-k" placeholder="имя"><input class="inp" id="new-attr-v" placeholder="значение"><button class="icon-btn sm" data-act="add-attr" title="Добавить">+</button></div></details>`;
    return h;
  }

  // ——— Стили ———
  stylesHtml(n) {
    const cs = (p) => this.computed(p);
    const display = this.own('display') || cs('display');
    const isFlex = display.includes('flex');
    const isGrid = display.includes('grid');
    return SECTORS.map((s) => {
      const rows = s.rows.filter((r) => {
        const cond = r[0] === 'pair' || r[0] === 'box4' ? null : r[4];
        if (cond === 'flex') return isFlex;
        if (cond === 'grid') return isGrid;
        if (cond === 'fg') return isFlex || isGrid;
        return true;
      });
      const count = this.sectorProps(s).filter((p) => this.own(p) != null).length;
      const closed = this.closed.has(s.id);
      return `<section class="card sector-card${closed ? ' closed' : ''}" data-sector="${s.id}">
        <div class="card-head sector-head" data-act="toggle-sector"><span class="sec-ico" style="--c:${s.c}"></span><h3>${s.name}</h3>${count ? `<span class="count">${count}</span>` : ''}
          <span class="grow"></span>${count ? `<button class="icon-btn sm" data-act="reset-sector" title="Сбросить сектор">${RESET}</button>` : ''}<span class="chev"></span></div>
        <div class="sector-body">${closed ? '' : rows.map((r) => this.row(r)).join('')}</div></section>`;
    }).join('');
  }

  sectorProps(s) {
    return s.rows.flatMap((r) => (r[0] === 'pair' ? [r[1][0], r[2][0]] : r[0] === 'box4' ? r[3] : [r[1]]));
  }

  resetBtn(prop) {
    return this.own(prop) != null ? `<button class="icon-btn sm reset" data-act="reset" data-prop="${prop}" title="Сбросить">${RESET}</button>` : '';
  }

  unitInput(prop, extraCls = '') {
    const v = this.own(prop);
    const ph = this.computed(prop).replace(/(-?\d+\.\d+)(px)/g, (_, a, u) => Math.round(+a) + u);
    return `<input class="inp num${v != null ? ' set' : ''} ${extraCls}" data-prop="${prop}" value="${esc(v ?? '')}" placeholder="${esc(ph === 'auto' || !ph ? 'Авто' : ph)}">`;
  }

  row(r) {
    const [type] = r;
    if (type === 'pair') {
      const [, [p1, l1], [p2, l2]] = r;
      return `<div class="ctl pair"><label class="scrub" data-scrub="${p1}">${l1}</label>${this.unitInput(p1)}<label class="scrub" data-scrub="${p2}">${l2}</label>${this.unitInput(p2)}</div>`;
    }
    if (type === 'box4') {
      const [, key, label, props] = r;
      const any = props.some((p) => this.own(p) != null);
      return `<div class="ctl box4"><label>${label}</label><div class="box4-grid">${props.map((p, i) => `<div class="b4" title="${p}"><span class="scrub" data-scrub="${p}">${sv(BOX_ICONS[i])}</span>${this.unitInput(p)}</div>`).join('')}</div>
        <div class="box4-side"><button class="icon-btn sm${this.linked[key] ? ' on' : ''}" data-act="link" data-key="${key}" title="Менять все стороны разом">${LINK}</button>${any ? `<button class="icon-btn sm reset" data-act="reset-many" data-props="${props.join(',')}" title="Сбросить">${RESET}</button>` : ''}</div></div>`;
    }
    const [, prop, label, opts] = r;
    const v = this.own(prop);
    const lab = `<label class="${type === 'unit' ? 'scrub' : ''}" ${type === 'unit' ? `data-scrub="${prop}"` : ''}>${label}</label>`;
    if (type === 'unit') return `<div class="ctl">${lab}${this.unitInput(prop)}${this.resetBtn(prop)}</div>`;
    if (type === 'text') return `<div class="ctl">${lab}<input class="inp${v != null ? ' set' : ''}" data-prop="${prop}" value="${esc(v ?? '')}" placeholder="${esc(opts || '')}">${this.resetBtn(prop)}</div>`;
    if (type === 'select') {
      const cur = v ?? '';
      const known = opts.some(([o]) => o === cur);
      const comp = this.computed(prop);
      const compLabel = opts.find(([o]) => o === comp)?.[1] || (comp && comp.length < 24 ? comp : 'Не выбрано');
      return `<div class="ctl">${lab}<select class="inp${v != null ? ' set' : ''}" data-prop="${prop}"><option value="">${esc(compLabel)}</option>${opts.map(([o, l]) => `<option value="${esc(o)}"${o === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}${cur && !known ? `<option selected value="${esc(cur)}">${esc(cur)}</option>` : ''}</select>${this.resetBtn(prop)}</div>`;
    }
    if (type === 'seg') {
      const cur = v ?? this.computed(prop);
      return `<div class="ctl">${lab}<div class="seg${v != null ? ' set' : ''}">${opts.map(([o, l]) => `<button data-seg="${prop}" data-val="${esc(o)}" class="${o === cur ? (v != null ? 'on' : 'on soft') : ''}">${esc(l)}</button>`).join('')}</div>${this.resetBtn(prop)}</div>`;
    }
    if (type === 'color') {
      const comp = this.computed(prop);
      const clear = !v && /rgba\(0, 0, 0, 0\)|transparent/.test(comp);
      return `<div class="ctl">${lab}<div class="color${v != null ? ' set' : ''}${clear ? ' clear' : ''}"><input type="color" data-color="${prop}" value="${toHex(v || comp)}"><input class="inp" data-prop="${prop}" value="${esc(v ?? '')}" placeholder="${esc(clear ? 'Нет' : comp)}"></div>${this.resetBtn(prop)}</div>`;
    }
    if (type === 'bgimg') {
      const url = (v || '').match(/url\(["']?(.*?)["']?\)/)?.[1] || '';
      return `<div class="ctl">${lab}<input class="inp${v ? ' set' : ''}" data-bgimg="${prop}" value="${esc(url)}" placeholder="https://… картинка"><button class="icon-btn sm" data-act="upload-bg" title="Загрузить">+</button>${this.resetBtn(prop)}</div>`;
    }
    if (type === 'cols') {
      const presets = [['1fr', '1'], ['repeat(2,minmax(0,1fr))', '2'], ['repeat(3,minmax(0,1fr))', '3'], ['repeat(4,minmax(0,1fr))', '4'], ['2fr 1fr', '2:1'], ['1fr 2fr', '1:2']];
      return `<div class="ctl">${lab}<div class="seg${v != null ? ' set' : ''}">${presets.map(([o, l]) => `<button data-seg="${prop}" data-val="${o}" class="${o === v ? 'on' : ''}">${l}</button>`).join('')}</div>${this.resetBtn(prop)}</div>`;
    }
    return '';
  }

  // ——— Запись значений ———
  normalize(prop, val) {
    val = String(val).trim();
    if (val === '') return '';
    if (/^-?\d*\.?\d+$/.test(val) && !UNITLESS.has(prop)) return val + 'px';
    return val;
  }

  set(prop, val, merge = true) {
    const n = this.node;
    setStyle(n, this.app.bp, this.app.state, prop, this.normalize(prop, val));
    this.app.store.commit({ css: true }, merge ? `st:${n.id}:${prop}` : null);
  }

  boxKeyFor(prop) {
    for (const s of SECTORS) for (const r of s.rows) if (r[0] === 'box4' && r[3].includes(prop)) return [r[1], r[3]];
    return null;
  }

  onInput(e) {
    const t = e.target;
    if (t.dataset.prop && t.tagName === 'INPUT') {
      const bx = this.boxKeyFor(t.dataset.prop);
      if (bx && this.linked[bx[0]]) {
        bx[1].forEach((p) => setStyle(this.node, this.app.bp, this.app.state, p, this.normalize(p, t.value)));
        this.root.querySelectorAll(bx[1].map((p) => `[data-prop="${p}"]`).join(',')).forEach((i) => i !== t && (i.value = t.value));
        this.app.store.commit({ css: true }, `st:${this.node.id}:${bx[0]}`);
      } else this.set(t.dataset.prop, t.value);
      t.classList.toggle('set', t.value !== '');
    } else if (t.dataset.color) {
      this.set(t.dataset.color, t.value);
      const txt = t.parentElement.querySelector('[data-prop]');
      txt.value = t.value;
    } else if (t.dataset.bgimg) {
      this.set('background-image', t.value ? `url("${t.value}")` : '');
    } else if (t.dataset.attr && !t.disabled) {
      this.app.setAttr(this.node.id, t.dataset.attr, t.value);
    } else if (t.dataset.page) {
      this.app.setPageProp(t.dataset.page, t.value);
    }
  }

  onChange(e) {
    const t = e.target;
    if (t.tagName === 'SELECT' && t.dataset.prop) {
      this.set(t.dataset.prop, t.value, false);
      this.render();
    } else if (t.dataset.tag !== undefined && t.hasAttribute('data-tag')) {
      this.app.setTag(this.node.id, t.value);
    } else if (t.hasAttribute('data-blank')) {
      this.app.setAttr(this.node.id, 'target', t.checked ? '_blank' : '');
    } else if (t.dataset.act === 'add-class') {
      let c = t.value;
      if (c === '__new') {
        c = (prompt('Имя нового стиля латиницей, например my-card') || '').trim().replace(/[^\w-]/g, '');
        if (c && !this.themeClasses().includes(c)) this.app.store.P.css += `\n.${c}{}`;
      }
      if (c) this.app.addClass(this.node.id, c);
    } else if (t.dataset.prop && t.tagName === 'INPUT') {
      this.render();
    }
  }

  onClick(e) {
    const b = e.target.closest('[data-act],[data-seg],[data-state]');
    if (!b) return;
    const n = this.node;
    if (b.dataset.state !== undefined && b.closest('#states')) {
      this.app.setState(b.dataset.state || 'normal');
      return;
    }
    if (b.dataset.seg) {
      const cur = this.own(b.dataset.seg);
      this.set(b.dataset.seg, cur === b.dataset.val ? '' : b.dataset.val, false);
      return this.render();
    }
    const act = b.dataset.act;
    if (act === 'toggle-sector') {
      if (e.target.closest('[data-act="reset-sector"]')) return;
      const id = b.closest('[data-sector]').dataset.sector;
      this.closed.has(id) ? this.closed.delete(id) : this.closed.add(id);
      localStorage.setItem('k-closed', JSON.stringify([...this.closed]));
      return this.render();
    }
    if (act === 'reset-sector') {
      const s = SECTORS.find((x) => x.id === b.closest('[data-sector]').dataset.sector);
      this.sectorProps(s).forEach((p) => setStyle(n, this.app.bp, this.app.state, p, ''));
      this.app.store.commit({ css: true });
      return this.render();
    }
    if (act === 'reset') {
      this.set(b.dataset.prop, '', false);
      return this.render();
    }
    if (act === 'reset-many') {
      b.dataset.props.split(',').forEach((p) => setStyle(n, this.app.bp, this.app.state, p, ''));
      this.app.store.commit({ css: true });
      return this.render();
    }
    if (act === 'link') {
      this.linked[b.dataset.key] = !this.linked[b.dataset.key];
      b.classList.toggle('on');
      return;
    }
    if (act === 'rm-class') return this.app.removeClass(n.id, b.dataset.cls);
    if (act === 'make-link') return this.app.setTag(n.id, 'a', { href: '#' });
    if (act === 'upload') return this.app.pickImage((url) => this.app.setAttr(n.id, 'src', url, true));
    if (act === 'upload-bg') return this.app.pickImage((url) => { this.set('background-image', `url("${url}")`, false); this.render(); });
    if (act === 'apply-raw') return this.app.setRaw(n.id, this.root.querySelector('[data-raw]').value);
    if (act === 'rm-attr') return this.app.setAttr(n.id, b.dataset.k, null, true);
    if (act === 'add-attr') {
      const k = this.root.querySelector('#new-attr-k').value.trim().replace(/[^\w:-]/g, '');
      if (k) this.app.setAttr(n.id, k, this.root.querySelector('#new-attr-v').value, true);
    }
  }

  // Протяжка мышью по подписи меняет число, Shift — шагом 10.
  onScrub(e) {
    const lab = e.target.closest('[data-scrub]');
    if (!lab) return;
    const prop = lab.dataset.scrub;
    const inp = this.root.querySelector(`input[data-prop="${prop}"]`);
    if (!inp) return;
    e.preventDefault();
    const src = inp.value || inp.placeholder;
    const m = String(src).match(/^(-?\d*\.?\d+)([a-z%]*)/);
    const base = m ? parseFloat(m[1]) : 0;
    const unit = m && m[2] ? m[2] : UNITLESS.has(prop) ? '' : 'px';
    const step = prop === 'opacity' ? 0.01 : prop === 'line-height' && !unit ? 0.05 : 1;
    const x0 = e.clientX;
    document.body.classList.add('scrubbing');
    const mv = (ev) => {
      const k = ev.shiftKey ? 10 : 1;
      let v = base + Math.round((ev.clientX - x0) / 2) * step * k;
      if (['opacity'].includes(prop)) v = Math.min(1, Math.max(0, v));
      if (/padding|width|height|font-size|radius|gap/.test(prop)) v = Math.max(0, v);
      v = Math.round(v * 100) / 100;
      inp.value = v + unit;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      document.body.classList.remove('scrubbing');
      this.render();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }
}
