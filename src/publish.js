// Выгрузка страниц в HTML и публикация на GitHub Pages через API.
import { FONTS_URL, RESET_CSS } from './blocks.js';
import { buildCss, nodeToHtml, subtreeIds, pageBodyClass } from './model.js';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
export const slugify = (s) =>
  String(s || '').toLowerCase().split('').map((c) => TR[c] ?? c).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page';

export const pageFile = (page, i) => {
  const slug = slugify(page.slug) !== 'page' ? slugify(page.slug) : i === 0 ? 'index' : slugify(page.name);
  return slug === 'index' ? 'index.html' : `${slug}.html`;
};

export function pageToHtml(P, page) {
  const ids = subtreeIds(P, page.root);
  const body = nodeToHtml(P, page.root);
  const css = [RESET_CSS, P.css || '', buildCss(P, ids)].join('\n').replace(/<\/style/gi, '<\\/style');
  const title = page.title || page.name || 'Страница';
  const desc = page.desc || '';
  const bodyCls = pageBodyClass(P, page);
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">\n<meta property="og:description" content="${esc(desc)}">\n` : ''}<meta property="og:title" content="${esc(title)}">
<meta name="generator" content="Конструктор">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS_URL}" rel="stylesheet">
<style>
${css}
</style>
</head>
<body${bodyCls ? ` class="${esc(bodyCls)}"` : ''}>
${body}
</body>
</html>`;
}

export function collectFiles(P) {
  return P.pages.map((p, i) => ({ path: pageFile(p, i), content: pageToHtml(P, p) }));
}

function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export async function downloadSite(P) {
  const files = collectFiles(P);
  if (files.length === 1) return download(files[0].path, new Blob([files[0].content], { type: 'text/html' }));
  const zip = new window.JSZip();
  files.forEach((f) => zip.file(f.path, f.content));
  download('site.zip', await zip.generateAsync({ type: 'blob' }));
}

export function downloadJson(name, data) {
  download(name, new Blob([JSON.stringify(data)], { type: 'application/json' }));
}

// UTF-8 → base64 кусками, чтобы не упасть на больших страницах с картинками.
function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function publishToGitHub({ token, owner, repo, branch = 'main', dir = '', files, log }) {
  const api = async (path, opts = {}) => {
    const r = await fetch('https://api.github.com' + path, {
      ...opts,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    let data = null;
    try { data = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, data };
  };

  const me = await api('/user');
  if (!me.ok) throw new Error('Токен не подходит: GitHub ответил ' + me.status);
  owner = owner || me.data.login;
  log(`Аккаунт: ${me.data.login}`);

  let rr = await api(`/repos/${owner}/${repo}`);
  if (rr.status === 404) {
    log(`Репозитория ${owner}/${repo} нет, создаю…`);
    const path = owner === me.data.login ? '/user/repos' : `/orgs/${owner}/repos`;
    const c = await api(path, { method: 'POST', body: JSON.stringify({ name: repo, auto_init: true, description: 'Сайт из Конструктора' }) });
    if (!c.ok) throw new Error('Не смог создать репозиторий: ' + (c.data?.message || c.status));
    await new Promise((r) => setTimeout(r, 2500));
    rr = await api(`/repos/${owner}/${repo}`);
  }
  if (!rr.ok) throw new Error('Нет доступа к репозиторию: ' + (rr.data?.message || rr.status));
  if (!branch) branch = rr.data.default_branch;

  const prefix = dir ? dir.replace(/^\/+|\/+$/g, '') + '/' : '';
  for (const f of files) {
    const path = prefix + f.path;
    const cur = await api(`/repos/${owner}/${repo}/contents/${encodeURI(path)}?ref=${encodeURIComponent(branch)}`);
    const body = { message: `Конструктор: ${path}`, content: b64(f.content), branch };
    if (cur.ok && cur.data?.sha) body.sha = cur.data.sha;
    const put = await api(`/repos/${owner}/${repo}/contents/${encodeURI(path)}`, { method: 'PUT', body: JSON.stringify(body) });
    if (!put.ok) throw new Error(`${path}: ${put.data?.message || put.status}`);
    log(`Залил ${path}`);
  }

  const pages = await api(`/repos/${owner}/${repo}/pages`);
  if (pages.status === 404) {
    const en = await api(`/repos/${owner}/${repo}/pages`, { method: 'POST', body: JSON.stringify({ source: { branch, path: '/' } }) });
    log(en.ok ? 'Включил GitHub Pages' : `Pages не включились сами (${en.data?.message || en.status}), включи в настройках репо`);
  }
  const base = pages.ok && pages.data?.html_url ? pages.data.html_url.replace(/\/?$/, '/') : `https://${owner.toLowerCase()}.github.io/${repo}/`;
  return base + prefix;
}
