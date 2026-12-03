// Библиотека блоков: компоненты, виджеты, готовые секции.
// BASE_CSS — стартовая тема сайта, кладётся в проект при создании и дальше правится в редакторе.

const ic = (d) =>
  `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const I = {
  group: ic('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 3v18M3 12h9"/>'),
  cols2: ic('<rect x="3" y="4" width="8" height="16" rx="2"/><rect x="13" y="4" width="8" height="16" rx="2"/>'),
  cols3: ic('<rect x="2.5" y="4" width="5.5" height="16" rx="1.5"/><rect x="9.25" y="4" width="5.5" height="16" rx="1.5"/><rect x="16" y="4" width="5.5" height="16" rx="1.5"/>'),
  text: ic('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),
  heading: ic('<path d="M6 4v16M18 4v16M6 12h12"/>'),
  button: ic('<rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7 12h10"/>'),
  image: ic('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  video: ic('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m10 9 5 3-5 3z"/>'),
  link: ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  divider: ic('<path d="M3 12h18"/><path d="M8 7h8M8 17h8" opacity=".4"/>'),
  spacer: ic('<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>'),
  list: ic('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  quote: ic('<path d="M7 7H4v6h4l-1 4M17 7h-3v6h4l-1 4"/>'),
  map: ic('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  form: ic('<rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="11" width="18" height="5" rx="1.5"/><path d="M14 20h7"/>'),
  faq: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>'),
  gallery: ic('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>'),
  stats: ic('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  tg: ic('<path d="m21 4-18 7 6 2 2 6 3-4 5 4z"/><path d="m9 13 8-6"/>'),
  code: ic('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
  header: ic('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M3 13h18M3 17h12" opacity=".4"/>'),
  hero: ic('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h8M7 12.5h5"/><rect x="7" y="15" width="5" height="2" rx="1"/>'),
  features: ic('<rect x="3" y="5" width="5" height="14" rx="1.5"/><rect x="9.5" y="5" width="5" height="14" rx="1.5"/><rect x="16" y="5" width="5" height="14" rx="1.5"/>'),
  steps: ic('<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3"/>'),
  price: ic('<path d="M20 12 12 20 4 12V4h8z"/><circle cx="8.5" cy="8.5" r="1.3"/>'),
  reviews: ic('<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
  cta: ic('<rect x="3" y="6" width="18" height="12" rx="3"/><path d="m12 9 3 3-3 3M8 12h7"/>'),
  footer: ic('<rect x="3" y="15" width="18" height="5" rx="1.5"/><path d="M3 5h18M3 9h12" opacity=".4"/>'),
};

const IMG = (w, h, seed) => `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;700;800&family=Unbounded:wght@500;700&family=Montserrat:wght@400;600;800&family=PT+Serif:wght@400;700&family=JetBrains+Mono:wght@400;600&display=swap';

// Сброс и шрифт по умолчанию: попадает и в холст, и в выгрузку.
export const RESET_CSS = `*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;color:#0f1115;background:#fff;-webkit-font-smoothing:antialiased}img{max-width:100%;display:block}`;

export const BASE_CSS = `
.k-section{padding:96px 24px;}
.k-container{max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:24px;}
.k-eyebrow{font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#3355ff;}
.k-h1{font-family:Manrope,sans-serif;font-size:64px;line-height:1.04;font-weight:800;letter-spacing:-.03em;margin:0;}
.k-h2{font-family:Manrope,sans-serif;font-size:44px;line-height:1.1;font-weight:800;letter-spacing:-.02em;margin:0;}
.k-h3{font-family:Manrope,sans-serif;font-size:22px;line-height:1.25;font-weight:700;margin:0;}
.k-lead{font-size:20px;line-height:1.55;color:#4a4f5a;max-width:640px;margin:0;}
.k-text{font-size:17px;line-height:1.6;color:#3b404a;margin:0;}
.k-muted{font-size:14px;color:#7a808c;margin:0;}
.k-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;}
.k-group{display:flex;flex-direction:column;gap:16px;padding:24px;min-height:80px;}
.k-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;}
.k-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;}
.k-col{display:flex;flex-direction:column;gap:12px;min-height:60px;}
.k-card{background:#f4f5f7;border-radius:20px;padding:28px;display:flex;flex-direction:column;gap:12px;}
.k-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:16px 28px;border-radius:14px;background:#3355ff;color:#fff;font-weight:600;font-size:16px;line-height:1;text-decoration:none;border:0;cursor:pointer;}
.k-btn:hover{background:#2443e0;}
.k-btn--ghost{background:transparent;color:#0f1115;box-shadow:inset 0 0 0 1.5px #d6d9e0;}
.k-btn--ghost:hover{background:#f4f5f7;}
.k-img{width:100%;border-radius:20px;object-fit:cover;}
.k-video{position:relative;width:100%;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#000;}
.k-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0;}
.k-divider{border:0;height:1px;background:#e3e5ea;margin:8px 0;}
.k-spacer{height:64px;}
.k-list{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:8px;font-size:17px;line-height:1.55;}
.k-quote{margin:0;padding:8px 0 8px 24px;border-left:3px solid #3355ff;font-family:Manrope,sans-serif;font-size:24px;line-height:1.4;font-weight:700;}
.k-header{position:sticky;top:0;z-index:10;background:rgba(255,255,255,.86);backdrop-filter:blur(12px);border-bottom:1px solid #eceef2;}
.k-header-in{max-width:1120px;margin:0 auto;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:24px;}
.k-logo{font-family:Manrope,sans-serif;font-weight:800;font-size:20px;color:#0f1115;text-decoration:none;}
.k-nav{display:flex;gap:28px;}
.k-nav a{color:#4a4f5a;text-decoration:none;font-size:15px;font-weight:500;}
.k-nav a:hover{color:#0f1115;}
.k-hero{padding:120px 24px 96px;}
.k-hero .k-container{gap:28px;}
.k-num{font-family:Manrope,sans-serif;font-size:48px;font-weight:800;letter-spacing:-.03em;color:#3355ff;margin:0;}
.k-step{font-family:'JetBrains Mono',monospace;font-size:13px;color:#3355ff;font-weight:600;}
.k-price{background:#f4f5f7;border-radius:24px;padding:32px;display:flex;flex-direction:column;gap:16px;}
.k-price--hot{background:#0f1115;color:#fff;}
.k-price--hot .k-text,.k-price--hot .k-muted{color:#b9bec8;}
.k-price-sum{font-family:Manrope,sans-serif;font-size:40px;font-weight:800;margin:0;}
.k-review{background:#f4f5f7;border-radius:20px;padding:28px;display:flex;flex-direction:column;gap:16px;}
.k-person{display:flex;align-items:center;gap:12px;}
.k-ava{width:44px;height:44px;border-radius:50%;object-fit:cover;}
.k-faq{display:flex;flex-direction:column;gap:12px;}
.k-faq details{background:#f4f5f7;border-radius:16px;padding:20px 24px;}
.k-faq summary{cursor:pointer;font-weight:600;font-size:18px;list-style:none;}
.k-faq details p{margin:12px 0 0;color:#4a4f5a;line-height:1.6;}
.k-cta{background:#0f1115;color:#fff;border-radius:32px;padding:72px 48px;display:flex;flex-direction:column;align-items:flex-start;gap:20px;}
.k-cta .k-lead{color:#b9bec8;}
.k-form{display:flex;flex-direction:column;gap:12px;max-width:480px;width:100%;}
.k-input{width:100%;padding:16px 18px;border-radius:14px;border:1.5px solid #d6d9e0;font:inherit;font-size:16px;background:#fff;}
.k-map{width:100%;height:420px;border:0;border-radius:20px;}
.k-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.k-gallery img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;}
.k-footer{padding:48px 24px;border-top:1px solid #eceef2;}
.k-footer-in{max-width:1120px;margin:0 auto;display:flex;justify-content:space-between;flex-wrap:wrap;gap:16px;align-items:center;}
.k-embed{padding:24px;border:1.5px dashed #d6d9e0;border-radius:16px;}
@media (max-width:1024px){.k-h1{font-size:52px;}.k-h2{font-size:38px;}}
@media (max-width:768px){
.k-section{padding:64px 20px;}.k-hero{padding:72px 20px 56px;}
.k-h1{font-size:40px;}.k-h2{font-size:30px;}.k-lead{font-size:18px;}
.k-grid-2,.k-grid-3{grid-template-columns:1fr;}
.k-nav{display:none;}.k-cta{padding:44px 24px;border-radius:24px;}
.k-gallery{grid-template-columns:repeat(2,minmax(0,1fr));}
}
`;

// ——— Готовые секции ———
const S = {
  header: `<header class="k-header"><div class="k-header-in">
<a class="k-logo" href="#">Бренд</a>
<nav class="k-nav"><a href="#how">Как это работает</a><a href="#price">Цены</a><a href="#faq">Вопросы</a></nav>
<a class="k-btn" href="#form">Оставить заявку</a></div></header>`,

  hero: `<section class="k-hero"><div class="k-container">
<div class="k-eyebrow">Новый продукт · 2026</div>
<h1 class="k-h1">Большой заголовок,<br/>который цепляет с первой строки</h1>
<p class="k-lead">Одна-две фразы о том, что получит человек. Без воды: результат, срок, для кого.</p>
<div class="k-row"><a class="k-btn" href="#form">Главное действие</a><a class="k-btn k-btn--ghost" href="#how">Подробнее</a></div>
<p class="k-muted">Мелкая подпись под кнопками: что будет после клика.</p>
</div></section>`,

  heroImage: `<section class="k-hero"><div class="k-container"><div class="k-grid-2" style="align-items:center">
<div class="k-col" style="gap:24px"><div class="k-eyebrow">Для экспертов</div>
<h1 class="k-h1">Заголовок рядом с картинкой</h1>
<p class="k-lead">Подзаголовок: что делаем и почему это работает.</p>
<div class="k-row"><a class="k-btn" href="#form">Записаться</a></div></div>
<img class="k-img" src="${IMG(1000, 1100, 'hero')}" alt="" style="aspect-ratio:10/11"/>
</div></div></section>`,

  features: `<section class="k-section"><div class="k-container">
<div class="k-eyebrow">Что внутри</div><h2 class="k-h2">Три причины выбрать нас</h2>
<div class="k-grid-3">
<div class="k-card"><h3 class="k-h3">Первое преимущество</h3><p class="k-text">Коротко и по делу: что человек получает.</p></div>
<div class="k-card"><h3 class="k-h3">Второе преимущество</h3><p class="k-text">Конкретика вместо общих слов. Цифры, сроки.</p></div>
<div class="k-card"><h3 class="k-h3">Третье преимущество</h3><p class="k-text">То, чего нет у других на рынке.</p></div>
</div></div></section>`,

  steps: `<section class="k-section" id="how"><div class="k-container">
<div class="k-eyebrow">Как это работает</div><h2 class="k-h2">Четыре шага до результата</h2>
<div class="k-grid-2">
<div class="k-card"><div class="k-step">01</div><h3 class="k-h3">Заявка</h3><p class="k-text">Оставляете контакт, мы пишем в течение часа.</p></div>
<div class="k-card"><div class="k-step">02</div><h3 class="k-h3">Разбор</h3><p class="k-text">Созвон на 30 минут, разбираем задачу.</p></div>
<div class="k-card"><div class="k-step">03</div><h3 class="k-h3">Работа</h3><p class="k-text">Делаем, показываем промежуточный итог.</p></div>
<div class="k-card"><div class="k-step">04</div><h3 class="k-h3">Результат</h3><p class="k-text">Сдаём готовое и остаёмся на связи.</p></div>
</div></div></section>`,

  stats: `<section class="k-section"><div class="k-container"><div class="k-grid-3">
<div class="k-col"><p class="k-num">120+</p><p class="k-text">клиентов за год</p></div>
<div class="k-col"><p class="k-num">14 дней</p><p class="k-text">от заявки до запуска</p></div>
<div class="k-col"><p class="k-num">4,9</p><p class="k-text">средняя оценка</p></div>
</div></div></section>`,

  pricing: `<section class="k-section" id="price"><div class="k-container">
<div class="k-eyebrow">Цены</div><h2 class="k-h2">Выберите формат</h2>
<div class="k-grid-3">
<div class="k-price"><h3 class="k-h3">Старт</h3><p class="k-price-sum">9 900 ₽</p><p class="k-text">Для тех, кто хочет попробовать.</p><ul class="k-list"><li>Пункт тарифа</li><li>Пункт тарифа</li></ul><a class="k-btn k-btn--ghost" href="#form">Выбрать</a></div>
<div class="k-price k-price--hot"><h3 class="k-h3">Основной</h3><p class="k-price-sum">24 900 ₽</p><p class="k-text">Самый популярный вариант.</p><ul class="k-list"><li>Всё из «Старта»</li><li>Пункт тарифа</li><li>Пункт тарифа</li></ul><a class="k-btn" href="#form">Выбрать</a></div>
<div class="k-price"><h3 class="k-h3">Под ключ</h3><p class="k-price-sum">59 900 ₽</p><p class="k-text">Делаем всё за вас.</p><ul class="k-list"><li>Всё из «Основного»</li><li>Личное ведение</li></ul><a class="k-btn k-btn--ghost" href="#form">Выбрать</a></div>
</div></div></section>`,

  reviews: `<section class="k-section"><div class="k-container">
<div class="k-eyebrow">Отзывы</div><h2 class="k-h2">Что говорят клиенты</h2>
<div class="k-grid-3">
<div class="k-review"><p class="k-text">«Текст отзыва: что было до, что стало после. Живыми словами клиента.»</p><div class="k-person"><img class="k-ava" src="${IMG(96, 96, 'a1')}" alt=""/><div><b>Имя Фамилия</b><p class="k-muted">кто это</p></div></div></div>
<div class="k-review"><p class="k-text">«Второй отзыв. Конкретный результат в цифрах работает лучше всего.»</p><div class="k-person"><img class="k-ava" src="${IMG(96, 96, 'a2')}" alt=""/><div><b>Имя Фамилия</b><p class="k-muted">кто это</p></div></div></div>
<div class="k-review"><p class="k-text">«Третий отзыв. Можно вставить скрин переписки картинкой.»</p><div class="k-person"><img class="k-ava" src="${IMG(96, 96, 'a3')}" alt=""/><div><b>Имя Фамилия</b><p class="k-muted">кто это</p></div></div></div>
</div></div></section>`,

  faq: `<section class="k-section" id="faq"><div class="k-container" style="max-width:800px">
<div class="k-eyebrow">Вопросы</div><h2 class="k-h2">Частые вопросы</h2>
<div class="k-faq">
<details><summary>Сколько это стоит?</summary><p>Ответ на вопрос. Коротко и честно.</p></details>
<details><summary>Сколько времени занимает?</summary><p>Ответ на вопрос.</p></details>
<details><summary>Что если не подойдёт?</summary><p>Ответ на вопрос.</p></details>
</div></div></section>`,

  cta: `<section class="k-section" id="form"><div class="k-container"><div class="k-cta">
<h2 class="k-h2">Готовы начать?</h2><p class="k-lead">Оставьте контакт, ответим в течение часа.</p>
<div class="k-row"><a class="k-btn" href="https://t.me/">Написать в Telegram</a></div>
</div></div></section>`,

  footer: `<footer class="k-footer"><div class="k-footer-in">
<a class="k-logo" href="#">Бренд</a><p class="k-muted">© 2026 · Все права защищены</p>
<a class="k-muted" href="#">Политика конфиденциальности</a></div></footer>`,
};

const named = (html, name) => html.replace(/^\s*<(\w+)/, `<$1 data-k-name="${name}"`);

export const TEMPLATES = {
  landing:
    named(S.header, 'Шапка') + named(S.hero, 'Первый экран') + named(S.features, 'Преимущества') +
    named(S.steps, 'Шаги') + named(S.stats, 'Цифры') + named(S.pricing, 'Цены') + named(S.reviews, 'Отзывы') +
    named(S.faq, 'Вопросы') + named(S.cta, 'Призыв') + named(S.footer, 'Подвал'),
  blank: named(`<section class="k-section"><div class="k-container"><h1 class="k-h1">Новая страница</h1><p class="k-lead">Перетащите блоки слева.</p></div></section>`, 'Секция'),
};

const B = (id, label, icon, cat, html) => ({ id, label, icon, cat, html: cat === 'content' ? named(html, label) : html });

export const BLOCKS = [
  // Компоненты
  B('group', 'Группа', I.group, 'components', '<div class="k-group"></div>'),
  B('section', 'Секция', I.hero, 'components', '<section class="k-section" data-k-name="Секция"><div class="k-container"></div></section>'),
  B('cols2', '2 колонки', I.cols2, 'components', '<div class="k-grid-2" data-k-name="2 колонки"><div class="k-col"></div><div class="k-col"></div></div>'),
  B('cols3', '3 колонки', I.cols3, 'components', '<div class="k-grid-3" data-k-name="3 колонки"><div class="k-col"></div><div class="k-col"></div><div class="k-col"></div></div>'),
  B('heading', 'Заголовок', I.heading, 'components', '<h2 class="k-h2">Заголовок</h2>'),
  B('text', 'Текст', I.text, 'components', '<p class="k-text">Напишите здесь текст. Двойной клик, чтобы редактировать.</p>'),
  B('button', 'Кнопка', I.button, 'components', '<a class="k-btn" href="#">Кнопка</a>'),
  B('image', 'Картинка', I.image, 'components', `<img class="k-img" src="${IMG(1200, 800, 'pic')}" alt=""/>`),
  B('video', 'Видео', I.video, 'components', '<div class="k-video" data-k-name="Видео"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" allowfullscreen></iframe></div>'),
  B('link', 'Ссылка', I.link, 'components', '<a href="#">Ссылка</a>'),
  B('list', 'Список', I.list, 'components', '<ul class="k-list"><li>Первый пункт</li><li>Второй пункт</li><li>Третий пункт</li></ul>'),
  B('quote', 'Цитата', I.quote, 'components', '<blockquote class="k-quote">Яркая мысль, которую стоит выделить.</blockquote>'),
  B('divider', 'Линия', I.divider, 'components', '<hr class="k-divider"/>'),
  B('spacer', 'Отступ', I.spacer, 'components', '<div class="k-spacer" data-k-name="Отступ"></div>'),
  // Виджеты
  B('form', 'Форма', I.form, 'widgets', '<form class="k-form" action="https://formsubmit.co/your@email" method="POST" data-k-name="Форма"><input class="k-input" name="name" placeholder="Имя"/><input class="k-input" name="phone" placeholder="Телефон"/><button class="k-btn" type="submit">Отправить</button></form>'),
  B('tg', 'Telegram', I.tg, 'widgets', '<a class="k-btn" href="https://t.me/username" target="_blank">Написать в Telegram</a>'),
  B('faqw', 'Вопрос-ответ', I.faq, 'widgets', '<div class="k-faq" data-k-name="Вопросы"><details><summary>Вопрос</summary><p>Ответ на вопрос.</p></details></div>'),
  B('gallery', 'Галерея', I.gallery, 'widgets', `<div class="k-gallery" data-k-name="Галерея">${[1, 2, 3, 4, 5, 6].map((n) => `<img src="${IMG(600, 600, 'g' + n)}" alt=""/>`).join('')}</div>`),
  B('statsw', 'Цифры', I.stats, 'widgets', '<div class="k-grid-3" data-k-name="Цифры"><div class="k-col"><p class="k-num">100+</p><p class="k-text">подпись</p></div><div class="k-col"><p class="k-num">24/7</p><p class="k-text">подпись</p></div><div class="k-col"><p class="k-num">5 лет</p><p class="k-text">подпись</p></div></div>'),
  B('map', 'Карта', I.map, 'widgets', '<iframe class="k-map" src="https://yandex.ru/map-widget/v1/?ll=39.891523%2C59.220496&z=13"></iframe>'),
  B('embed', 'Свой код', I.code, 'widgets', '<div class="k-embed" data-k-type="raw" data-k-name="Свой код"><p>Свой HTML: выделите и нажмите «Код» справа.</p></div>'),
  // Секции
  B('s-header', 'Шапка', I.header, 'content', S.header),
  B('s-hero', 'Первый экран', I.hero, 'content', S.hero),
  B('s-hero-img', 'Экран с фото', I.image, 'content', S.heroImage),
  B('s-features', 'Преимущества', I.features, 'content', S.features),
  B('s-steps', 'Шаги', I.steps, 'content', S.steps),
  B('s-stats', 'Цифры', I.stats, 'content', S.stats),
  B('s-pricing', 'Цены', I.price, 'content', S.pricing),
  B('s-reviews', 'Отзывы', I.reviews, 'content', S.reviews),
  B('s-faq', 'Вопросы', I.faq, 'content', S.faq),
  B('s-cta', 'Призыв', I.cta, 'content', S.cta),
  B('s-footer', 'Подвал', I.footer, 'content', S.footer),
];
