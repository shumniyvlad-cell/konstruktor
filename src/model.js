// Модель проекта: дерево узлов, стили по брейкпоинтам и состояниям, разбор HTML и сборка HTML/CSS.
// Это ядро движка: холст, панели и выгрузка работают только через него.

export const BPS = [
  { id: 'base', name: 'Десктоп', max: null },
  { id: 'tablet', name: 'Планшет', max: 1024 },
  { id: 'phoneL', name: 'Телефон гор.', max: 768 },
  { id: 'phone', name: 'Телефон', max: 480 },
];
export const STATES = [
  { id: 'normal', name: 'Обычное', sel: '' },
  { id: 'hover', name: 'Наведение', sel: ':hover' },
  { id: 'active', name: 'Нажатие', sel: ':active' },
  { id: 'focus', name: 'Фокус', sel: ':focus' },
];
export const bpForWidth = (w) => (w <= 480 ? 'phone' : w <= 768 ? 'phoneL' : w <= 1024 ? 'tablet' : 'base');

const INLINE = new Set(['b', 'i', 'strong', 'em', 'a', 'span', 'br', 'u', 's', 'small', 'sup', 'sub', 'code', 'mark', 'abbr', 'time', 'q', 'cite']);
const TEXT_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'li', 'summary', 'blockquote', 'label', 'b', 'strong', 'em', 'small', 'td', 'th', 'figcaption', 'dt', 'dd', 'cite', 'q', 'code', 'pre']);
const VOID_TAGS = new Set(['input', 'hr', 'br', 'iframe']);
const RAW_TAGS = new Set(['svg', 'video', 'audio', 'select', 'textarea', 'canvas', 'picture', 'table']);
// Без скриптов: один общий список запрещённых тегов для узлов и для HTML внутри узлов,
// обработчики on*, опасные схемы ссылок и атрибуты SVG-анимаций не пропускаем.
const BAD_TAGS = ['script', 'object', 'embed', 'base', 'meta', 'link', 'style', 'title', 'template', 'noscript', 'xmp', 'plaintext',
  'noembed', 'noframes', 'animate', 'set', 'animatetransform', 'animatemotion', 'foreignobject', 'math', 'frame', 'frameset', 'applet', 'portal'];
export const BAD_TAG = new RegExp(`^(${BAD_TAGS.join('|')})$`, 'i');
export function safeAttr(k, v) {
  k = String(k).toLowerCase();
  if (!/^[a-z_:][\w:.-]*$/.test(k) || k.startsWith('on') || k === 'srcdoc') return false;
  if (/^(attributename|values|from|to|by)$/.test(k)) return false;
  if (/^(href|src|action|formaction|xlink:href|poster|data|background)$/.test(k)) {
    const u = String(v).replace(/[\u0000-\u0020\u007f-\u009f]/g, '').toLowerCase();
    if (/^(javascript|vbscript):/.test(u) || (u.startsWith('data:') && !/^data:image\/(png|jpe?g|gif|webp|avif)[;,]/.test(u))) return false;
  }
  return true;
}
export function cleanFragment(root) {
  root.querySelectorAll('*').forEach((el) => {
    if (BAD_TAG.test(el.localName)) return el.remove();
    if (el.localName === 'iframe') el.textContent = ''; // содержимое iframe сериализуется без экранирования
    [...el.attributes].forEach((a) => !safeAttr(a.name, a.value) && el.removeAttribute(a.name));
  });
}
// Чистим в том же контексте, где HTML будет жить (внутри своего тега), и в инертном документе:
// картинки там не грузятся и обработчики не срабатывают.
const inert = document.implementation.createHTMLDocument('');
const RAWTEXT = /^(iframe|textarea|title|xmp|noembed|noframes|noscript|style|script|plaintext)$/i;
export const cleanHtml = (html, tag = 'div') => {
  if (RAWTEXT.test(tag) || BAD_TAG.test(tag)) {
    // Контекст сырого текста: отдаём только экранированный текст, никакой разметки.
    const t = inert.createElement('div');
    t.innerHTML = html || '';
    return String(t.textContent).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  let el;
  try {
    el = tag === 'svg' ? inert.createElementNS('http://www.w3.org/2000/svg', 'svg') : inert.createElement(tag);
  } catch {
    el = inert.createElement('div');
  }
  el.innerHTML = html || '';
  cleanFragment(el);
  return el.innerHTML;
};
export const SELF_CLOSING = new Set(['img', 'input', 'hr', 'br', 'meta', 'link', 'source']);

export const TYPE_NAMES = { box: 'Группа', text: 'Текст', image: 'Картинка', void: 'Элемент', raw: 'Свой код', root: 'Страница' };
const TAG_NAMES = {
  section: 'Секция', header: 'Шапка', footer: 'Подвал', nav: 'Меню', form: 'Форма', ul: 'Список', ol: 'Список',
  li: 'Пункт', details: 'Раскрывашка', summary: 'Вопрос', h1: 'Заголовок 1', h2: 'Заголовок 2', h3: 'Заголовок 3',
  h4: 'Заголовок 4', p: 'Текст', a: 'Ссылка', button: 'Кнопка', blockquote: 'Цитата', iframe: 'Встройка',
  input: 'Поле', hr: 'Линия', img: 'Картинка', main: 'Основное', article: 'Статья', aside: 'Сбоку', span: 'Текст',
};

let seq = 0;
export function uid(nodes) {
  let id;
  do id = (Date.now().toString(36).slice(-3) + (seq++).toString(36) + Math.random().toString(36).slice(2, 4)).slice(-6);
  while (nodes && nodes[id]);
  return id;
}

export const isContainer = (n) => n && (n.type === 'box' || n.type === 'root');

export function nodeLabel(n) {
  if (!n) return '';
  if (n.name) return n.name;
  if (n.type === 'root') return 'Страница';
  if (n.type === 'text' && n.tag === 'a' && /k-btn/.test((n.classes || []).join(' '))) return 'Кнопка';
  if (n.tag === 'iframe' && /youtube|vimeo|rutube|vk\.com\/video/.test(n.attrs?.src || '')) return 'Видео';
  if (n.tag === 'iframe' && /map/.test(n.attrs?.src || '')) return 'Карта';
  return TAG_NAMES[n.tag] || TYPE_NAMES[n.type] || n.tag;
}

export function emptyProject(css) {
  return { v: 1, name: 'Мой сайт', css, pages: [], nodes: {}, assets: [] };
}

// ——— Разбор HTML в узлы ———
function parseStyleAttr(el) {
  const out = {};
  for (let i = 0; i < el.style.length; i++) {
    const p = el.style[i];
    out[p] = el.style.getPropertyValue(p);
  }
  return out;
}

function parseEl(el, nodes) {
  const tag = el.tagName.toLowerCase();
  const id = uid(nodes);
  const n = { id, type: 'box', tag, attrs: {}, classes: [], styles: {}, children: [] };
  for (const a of el.attributes) {
    if (a.name === 'class') n.classes = a.value.split(/\s+/).filter(Boolean);
    else if (a.name === 'style') {
      const st = parseStyleAttr(el);
      if (Object.keys(st).length) n.styles = { base: { normal: st } };
    } else if (a.name === 'data-k-name') n.name = a.value;
    else if (a.name === 'data-k-type' || a.name === 'data-kid' || !safeAttr(a.name, a.value)) continue;
    else n.attrs[a.name] = a.value;
  }
  const forced = el.getAttribute('data-k-type');
  if (forced === 'raw') {
    n.type = 'raw';
    n.html = el.innerHTML.trim();
    delete n.children;
  } else if (tag === 'img') {
    n.type = 'image';
    delete n.children;
  } else if (VOID_TAGS.has(tag)) {
    n.type = 'void';
    delete n.children;
  } else if (RAW_TAGS.has(tag)) {
    n.type = 'raw';
    n.html = el.innerHTML.trim();
    delete n.children;
  } else {
    const kids = [...el.children];
    const hasBlock = kids.some((k) => !INLINE.has(k.tagName.toLowerCase()));
    // Текстовый узел: текстовый тег без блочных детей или прямой текст внутри. Div с одними ссылками-кнопками — это группа.
    const directText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (!hasBlock && (TEXT_TAGS.has(tag) || directText)) {
      n.type = 'text';
      n.html = el.innerHTML.trim();
      delete n.children;
    } else {
      for (const c of el.childNodes) {
        if (c.nodeType === 1) n.children.push(parseEl(c, nodes));
        else if (c.nodeType === 3 && c.textContent.trim()) {
          const tid = uid(nodes);
          nodes[tid] = { id: tid, type: 'text', tag: 'span', attrs: {}, classes: [], styles: {}, html: c.textContent.trim() };
          n.children.push(tid);
        }
      }
    }
  }
  nodes[id] = n;
  return id;
}

// Возвращает id верхних узлов, сами узлы дописывает в nodes.
export function parseHtml(html, nodes) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  cleanFragment(doc.body);
  const ids = [];
  for (const c of doc.body.childNodes) {
    if (c.nodeType === 1) ids.push(parseEl(c, nodes));
    else if (c.nodeType === 3 && c.textContent.trim()) {
      const tid = uid(nodes);
      nodes[tid] = { id: tid, type: 'text', tag: 'p', attrs: {}, classes: [], styles: {}, html: c.textContent.trim() };
      ids.push(tid);
    }
  }
  return ids;
}

export function makePage(P, name, html, extra = {}) {
  const root = uid(P.nodes);
  P.nodes[root] = { id: root, type: 'root', tag: 'body', attrs: {}, classes: [], styles: {}, children: [] };
  P.nodes[root].children = parseHtml(html, P.nodes);
  const page = { id: uid(), name, slug: '', title: '', desc: '', root, ...extra };
  P.pages.push(page);
  return page;
}

const okVal = (v) => typeof v === 'string' && !/[<>{};]|\/\*|expression\(/i.test(v.replace(/url\("[^"<>{}()\\]*"\)/g, 'url()'));
function cleanStyles(st) {
  const out = {};
  for (const bp of BPS) {
    for (const stt of STATES) {
      const d = st?.[bp.id]?.[stt.id];
      if (!d || typeof d !== 'object') continue;
      for (const [k, v] of Object.entries(d)) {
        if (!/^-?[a-z][a-z-]*$/.test(k) || !okVal(v)) continue;
        ((out[bp.id] ||= {})[stt.id] ||= {})[k] = v;
      }
    }
  }
  return out;
}

// Проверка проекта из файла: id и теги только безопасного вида, html узлов чистится.
export function sanitizeProject(P) {
  const okId = (x) => typeof x === 'string' && /^[a-z0-9]{1,16}$/i.test(x);
  if (!P || !Array.isArray(P.pages) || typeof P.nodes !== 'object') throw new Error('не тот файл');
  for (const [id, n] of Object.entries(P.nodes)) {
    if (!okId(id) || n.id !== id || !/^[a-z][a-z0-9-]*$/.test(n.tag || '') || BAD_TAG.test(n.tag)) throw new Error('битый узел ' + String(id).slice(0, 20));
    n.styles = cleanStyles(n.styles);
    n.attrs = Object.fromEntries(Object.entries(n.attrs || {}).filter(([k, v]) => safeAttr(k, v)));
    n.classes = (n.classes || []).filter((c) => /^[\w-]+$/.test(c));
    if (n.children) n.children = n.children.filter(okId);
    if (n.html != null) n.html = cleanHtml(n.html, n.tag);
  }
  P.pages.forEach((p) => {
    if (!okId(p.id) || !P.nodes[p.root]) throw new Error('битая страница');
  });
  P.css = String(P.css || '').replace(/<\/style/gi, '');
  return P;
}

// ——— Операции с деревом ———
export function parentOf(P, id) {
  for (const n of Object.values(P.nodes)) if (n.children && n.children.includes(id)) return n;
  return null;
}

export function pathTo(P, id) {
  const path = [];
  let cur = P.nodes[id];
  while (cur) {
    path.unshift(cur);
    cur = parentOf(P, cur.id);
  }
  return path;
}

export function isInside(P, id, ancestorId) {
  let cur = id;
  while (cur) {
    if (cur === ancestorId) return true;
    cur = parentOf(P, cur)?.id;
  }
  return false;
}

export function subtreeIds(P, id, out = []) {
  const n = P.nodes[id];
  if (!n) return out;
  out.push(id);
  (n.children || []).forEach((c) => subtreeIds(P, c, out));
  return out;
}

export function removeNode(P, id) {
  const par = parentOf(P, id);
  if (!par) return null;
  par.children = par.children.filter((c) => c !== id);
  subtreeIds(P, id).forEach((x) => delete P.nodes[x]);
  return par.id;
}

export function insertNodes(P, parentId, index, ids) {
  const par = P.nodes[parentId];
  if (!isContainer(par)) return false;
  const i = index == null || index > par.children.length ? par.children.length : index;
  par.children.splice(i, 0, ...ids);
  return true;
}

export function moveNode(P, id, parentId, index) {
  if (isInside(P, parentId, id)) return false;
  const old = parentOf(P, id);
  if (!old) return false;
  const oldIdx = old.children.indexOf(id);
  old.children.splice(oldIdx, 1);
  if (old.id === parentId && index > oldIdx) index--;
  return insertNodes(P, parentId, index, [id]);
}

// Копия поддерева в виде переносимого фрагмента (для буфера и дублирования).
export function snapshotSubtree(P, id) {
  const nodes = {};
  subtreeIds(P, id).forEach((x) => (nodes[x] = JSON.parse(JSON.stringify(P.nodes[x]))));
  return { root: id, nodes };
}

export function pasteSubtree(P, snap) {
  const map = {};
  Object.keys(snap.nodes).forEach((old) => (map[old] = uid(P.nodes)));
  Object.values(snap.nodes).forEach((n) => {
    const c = JSON.parse(JSON.stringify(n));
    c.id = map[n.id];
    if (c.children) c.children = c.children.map((k) => map[k]);
    P.nodes[c.id] = c;
  });
  return map[snap.root];
}

// ——— Стили ———
export function getStyle(n, bp, state, prop) {
  return n?.styles?.[bp]?.[state]?.[prop];
}

export function setStyle(n, bp, state, prop, value) {
  n.styles = n.styles || {};
  if (value === '' || value == null) {
    const s = n.styles[bp]?.[state];
    if (!s) return;
    delete s[prop];
    if (!Object.keys(s).length) delete n.styles[bp][state];
    if (!Object.keys(n.styles[bp]).length) delete n.styles[bp];
    return;
  }
  n.styles[bp] = n.styles[bp] || {};
  n.styles[bp][state] = n.styles[bp][state] || {};
  n.styles[bp][state][prop] = value;
}

const hasStyles = (n) => n.styles && Object.keys(n.styles).length > 0;
export const nodeClass = (n) => (n.type === 'root' ? 'page' : 'n-' + n.id);

export function buildCss(P, ids) {
  const per = Object.fromEntries(BPS.map((b) => [b.id, []]));
  for (const id of ids) {
    const n = P.nodes[id];
    if (!n || !hasStyles(n)) continue;
    const cls = '.' + nodeClass(n);
    for (const bp of BPS) {
      const byState = n.styles[bp.id];
      if (!byState) continue;
      for (const st of STATES) {
        const decl = byState[st.id];
        if (!decl || !Object.keys(decl).length) continue;
        const body = Object.entries(decl).filter(([k, v]) => /^-?[a-z][a-z-]*$/.test(k) && okVal(String(v))).map(([k, v]) => `${k}:${v}`).join(';');
        if (body) per[bp.id].push(`${cls}${st.sel}{${body}}`);
      }
    }
  }
  return BPS.map((bp) => {
    const rules = per[bp.id];
    if (!rules.length) return '';
    return bp.max ? `@media (max-width:${bp.max}px){${rules.join('')}}` : rules.join('');
  }).join('\n');
}

// ——— Сборка HTML ———
const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function nodeToHtml(P, id, depth = 0) {
  const n = P.nodes[id];
  if (!n) return '';
  const classes = [...(n.classes || [])];
  if (hasStyles(n)) classes.push(nodeClass(n));
  if (n.type === 'root') return (n.children || []).map((c) => nodeToHtml(P, c, depth)).join('\n');
  let attrs = '';
  if (classes.length) attrs += ` class="${escAttr(classes.join(' '))}"`;
  for (const [k, v] of Object.entries(n.attrs || {})) attrs += v === '' ? ` ${k}` : ` ${k}="${escAttr(v)}"`;
  if (SELF_CLOSING.has(n.tag)) return `<${n.tag}${attrs}>`;
  let inner = '';
  if (n.type === 'text' || n.type === 'raw') inner = cleanHtml(n.html, n.tag); // повторная чистка на выгрузке
  else if (n.children) inner = n.children.map((c) => nodeToHtml(P, c, depth + 1)).join('');
  return `<${n.tag}${attrs}>${inner}</${n.tag}>`;
}

export function pageBodyClass(P, page) {
  const root = P.nodes[page.root];
  return [...(root.classes || []), hasStyles(root) ? 'page' : ''].filter(Boolean).join(' ');
}
