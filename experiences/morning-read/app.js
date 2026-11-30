'use strict';
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const books = [
  { id:'mao', name:'毛泽东选集', author:'毛泽东', cover:'书籍封面/mao.webp', art:MAO_CARDS[7].art, cards:MAO_CARDS, color:'#903b32' },
  { id:'hesse', name:'悉达多', author:'赫尔曼·黑塞', cover:'书籍封面/hesse.webp', art:HESSE_CARDS[3].art, cards:HESSE_CARDS, color:'#294c59',
    originalLabel:'德文原句', translationCredit:'朝读试译 · AI 辅助' },
  { id:'caigen', name:'菜根谭', author:'洪应明', cover:'书籍封面/caigen.webp', art:CAIGEN_CARDS[0].art, cards:CAIGEN_CARDS, color:'#a5aa86', shortNotes:true },
  { id:'birds', name:'飞鸟集', author:'泰戈尔', cover:'书籍封面/birds.webp', art:BIRDS_CARDS[3].art, cards:BIRDS_CARDS, color:'#b8c9c5',
    originalLabel:'英文原句', translationCredit:'郑振铎译', shortNotes:true }
];
// Retired selections can still be opened from an existing daily entry or favorite.
const readableBooks = [...books, {
  id:'ci', name:'人间词话', cards:ARCHIVED_CI_CARDS, edition:'1926 年朴社本 · 简体转写'
}];
const key = 'chaodu-paper-prototype-v1';

function loadRecords() {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '{}');
    return {
      daily: Object.fromEntries(Object.entries(stored.daily || {}).filter(([day, id]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(day) && findCard(id))),
      saved: Array.isArray(stored.saved) ? [...new Set(stored.saved.filter(findCard))] : []
    };
  } catch {
    return { daily: {}, saved: [] };
  }
}

function localDay() {
  const now = new Date();
  const two = n => String(n).padStart(2, '0');
  return [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
}

function findCard(id) {
  return readableBooks.flatMap(book => book.cards || []).find(card => card.id === id);
}

function escapeText(value) {
  const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
  return String(value).replace(/[&<>"']/g, c => entities[c]);
}

const records = loadRecords();
let page = 'shelf';
let archiveFrom = 'shelf';
let selected = 0;
let reading = null;
let mode = 'daily';
let readFrom = 'book';
let drawing = false;
let motionRun = 0;
const lastRoam = new Map();
let shelfGesture = null;
let paperGesture = null;
let ignoreClickUntil = 0;
let shelfPosition = 0;
let shelfTarget = 0;
let shelfFrame = 0;
let shelfFlow = 0;
let hoveredBook = null;
let previousFrame = 0;
let wheelEnd = 0;

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(records));
    notice.textContent = '';
  } catch {
    notice.textContent = '当前浏览器只能在本次打开期间保留记录。';
  }
}

function dailyCard() {
  return findCard(records.daily[localDay()]);
}

function topBar(left, title, right = '') {
  return '<header class="bar">' + left + '<span class="bar-title">' + title + '</span>' + (right || '<span></span>') + '</header>';
}

const glyphs = {
  left: '<path d="M19 12H5m5 5-5-5 5-5"/>',
  right: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  book: '<path d="M5 5h5.2l1.8 1.4L13.8 5H19v12.8h-5.2L12 19l-1.8-1.2H5zM12 6.4V19"/>',
  heart: '<path d="M12 20.3 4.9 13.4C1.1 9.7 4.3 4 8.7 5.4c1.5.5 2.6 1.7 3.3 2.7.7-1 1.8-2.2 3.3-2.7 4.4-1.4 7.6 4.3 3.8 8z"/>',
  'heart-off': '<path d="M12 20.3 5 13.4C1.1 9.7 4.3 4 8.7 5.4c1.5.5 2.6 1.7 3.3 2.7 1.9-3 5.1-3.8 7.3-1.7a4.6 4.6 0 0 1-.3 7l-7 6.9zM5 20 20 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[name] + '</svg>';
}

function textButton(action, label, cls = '') {
  const back = label.startsWith('‹ ');
  return '<button class="text-btn ' + cls + '" data-action="' + action + '">' +
    (back ? icon('back') : '') + '<span>' + (back ? label.slice(2) : label) + '</span></button>';
}

function shelfOpenButton() {
  return '<button class="open-button" id="enter" type="button" data-action="enter" aria-label="打开它">' +
    '<span class="open-button-track" aria-hidden="true"><span class="open-face">' + icon('book') +
    '<span>打开它</span></span><span class="open-face opening-face">' + icon('book') +
    '<span>正在打开</span></span></span></button>';
}

function favoriteButton(saved) {
  return '<button class="text-btn favorite-button" type="button" data-action="save" aria-label="收藏" aria-pressed="' + saved +
    '"><span class="heart-glyph">' + icon('heart') + '<span class="heart-pulse" aria-hidden="true"></span></span>' +
    '<span class="favorite-label">' + (saved ? '已收藏' : '收藏') + '</span></button>';
}

function artImg(source, alt = '') {
  return '<img src="' + escapeText(source) + '" alt="' + escapeText(alt) + '" decoding="async" draggable="false">';
}

function shelfMarkup() {
  const card = dailyCard();
  const date = new Date().toLocaleDateString('zh-CN', { month:'long', day:'numeric' });
  const covers = books.map((book, i) => {
    const cover = book.cover ? artImg(book.cover) : '';
    return '<button class="book" type="button" style="--bound:' + book.color + '" data-deck="' + book.id + '" data-action="cover" data-book="' + i +
      '" aria-label="' + escapeText(book.name) + '"><span class="book-volume"><span class="book-face ' + (book.cover ? 'illustrated' : 'cloth') + '">' +
      cover + '<span class="book-copy"><strong>' + book.name + '</strong><small>' + book.author + '</small></span></span>' +
      '<span class="book-spine" aria-hidden="true"><span>' + book.name + '</span></span>' +
      '<span class="book-pages" aria-hidden="true"></span></span></button>';
  }).join('');
  const ticks = books.map((book, i) => '<button class="index-mark" type="button" data-action="select-book" data-book="' + i +
    '" aria-label="切换到' + escapeText(book.name) + '"><span></span></button>').join('');
  return '<div class="page shelf-page">' +
    topBar('<span class="micro">' + date + '</span>', '朝读', textButton('archive', '藏签')) +
    '<div class="shelf-header"><h1>选一本书</h1><p class="micro">左右滑动，翻看书架</p></div>' +
    '<div class="shelf" tabindex="0" aria-label="选书，可按左右方向键"><div class="shelf-shadow"></div><svg class="shelf-ripple" viewBox="0 0 390 320" preserveAspectRatio="none" aria-hidden="true"><path/><path/></svg>' + covers + '</div>' +
    '<footer class="shelf-footer"><div class="book-caption"><div id="book-caption-track" aria-live="polite"></div></div>' +
    '<div class="book-index" aria-label="书架位置">' + ticks + '</div>' +
    '<div class="shelf-controls"><button class="icon-btn" data-action="prev" aria-label="上一本">' + icon('left') + '</button>' +
    shelfOpenButton() +
    '<button class="icon-btn" data-action="next" aria-label="下一本">' + icon('right') + '</button></div>' +
    '<div class="shelf-today">' + (card ? textButton('show-today', '查看今日签', 'quiet') : '') + '</div>' +
    '</footer></div>';
}

function drawMarkup() {
  const today = dailyCard();
  const book = books[selected];
  const title = today ? '随读一签' : '今日一签';
  return '<div class="page book-screen" data-deck="' + book.id + '">' +
    topBar(textButton('shelf', '‹ 书架'), '', textButton('archive', '藏签')) +
    '<div class="ticket-station"><article class="ticket" aria-label="' + escapeText(book.name) + ' · ' + title + '">' +
    '<div class="ticket-main"><header class="ticket-heading"><h1>' + escapeText(book.name) +
    '</h1><p>' + title + '</p></header><div class="ticket-art">' + artImg(book.art) + '</div></div>' +
    '<div class="ticket-seam" aria-hidden="true">' + '<i></i>'.repeat(19) + '</div>' +
    '<button class="ticket-stub" data-action="draw" aria-label="撕下票根">' +
    '<span>' + title + '</span><span class="ticket-pull">撕下票根 ' + icon('right') + '</span></button></article></div>' +
    '<footer class="actions ticket-actions"><p class="micro">拖动票根沿虚线撕下，也可点按</p>' +
    (today ? textButton('show-today', '查看今日签', 'quiet') : '') + '</footer></div>';
}

function plannedMarkup() {
  const book = books[selected];
  return '<div class="page">' + topBar(textButton('shelf', '‹ 书架'), '', textButton('archive', '藏签')) +
    '<div class="planned"><span class="seal" aria-hidden="true">待编</span><h1>《' + book.name +
    '》</h1><p class="micro">' + book.author + '</p><p class="micro">选读内容筹备中</p>' +
    (dailyCard() ? textButton('show-today', '查看今日签', 'quiet') : '') + '</div></div>';
}

function cardBook(card) {
  return readableBooks.find(book => book.cards?.includes(card));
}

function selectReadingBook() {
  selected = books.indexOf(cardBook(reading));
}

function cardLocation(card) {
  return card.section || '第' + card.volume + '卷';
}

function cardCredit(card) {
  if (card.work) return '《' + card.work + '》';
  const book = cardBook(card);
  const translation = card.originalText ? ' · ' + (card.translationSource ? book.translationCredit : '中译') : '';
  return '《' + book.name + '》 · ' + card.section + translation;
}

function readerMarkup() {
  const saved = records.saved.includes(reading.id);
  const book = cardBook(reading);
  const label = {daily:'今日签',roam:'随读',saved:'重读'}[mode];
  return '<div class="page result-page" data-deck="' + book.id + '">' + topBar(textButton('collapse', '‹ 返回'), label, favoriteButton(saved)) +
    '<div class="result-stage"><button class="note-tab" data-action="original" aria-haspopup="dialog" aria-label="查看原文"><span>原文</span></button>' +
    '<div class="card-frame"><div class="card-foil"><span class="card-halo" aria-hidden="true"></span>' +
    '<button class="result-card" aria-label="放大纸签插画" aria-describedby="reading-quote" data-action="full-art">' +
    artImg(reading.art,reading.artDescription) + '<span class="card-caption' + (Array.from(reading.text).length > 65 ? ' long-quote' : '') +
    '"><small>' + escapeText(book.name) + ' · ' + (reading.originalText ? escapeText(reading.translationSource ? book.translationCredit : '中译') : escapeText(cardLocation(reading))) +
    '</small><span class="card-quote" id="reading-quote">' + escapeText(reading.text) + '</span>' +
    (reading.work || reading.originalText ? '<small>' + escapeText(reading.work ? cardCredit(reading) : reading.section) + '</small>' : '') +
    '</span><span class="card-glint" aria-hidden="true"></span></button></div></div>' +
    '<button class="note-tab" data-action="analysis" aria-haspopup="dialog" aria-label="查看解析"><span>解析</span></button></div>' +
    '<div class="reader-commands">' + textButton('shelf', '返回书架') +
    (books.includes(book) ? textButton('choose-roam', '从这本书随读', 'quiet') : '') + '</div></div>';
}

function recordsRows(ids) {
  return ids.map(({ id, day }) => {
    const card = findCard(id);
    if (!card) return '';
    return '<button class="archive-row" data-action="open-record" data-card="' + id + '">' +
      escapeText(card.text) + '<small>' + (day ? day + ' · ' : '') + escapeText(cardCredit(card)) + '</small></button>';
  }).join('');
}

function savedContent() {
  const cards = records.saved.map(findCard).filter(Boolean);
  if (!cards.length) return '<p class="micro">收藏的纸签会留在这里。</p>';
  return cards.map(card => {
    const id = escapeText(card.id);
    const title = escapeText(cardCredit(card));
    return '<div class="swipe-card" role="group" aria-label="收藏纸签 ' + title + '" data-card="' + id + '">' +
      '<div class="swipe-card-body"><div class="swipe-rail" id="swipe-actions-' + id + '" inert aria-hidden="true">' +
      '<div class="swipe-rail-actions"><button type="button" class="swipe-read" data-action="open-record" data-card="' + id + '">' +
      icon('book') + '<span>重读</span></button><button type="button" class="swipe-remove" data-action="unsave-record">' +
      icon('heart-off') + '<span>取消收藏</span></button></div></div>' +
      '<div class="swipe-face"><button type="button" class="saved-quote" data-action="open-record" data-card="' + id + '">' +
      '<span>' + escapeText(card.text) + '</span><small>' + title + '</small></button>' +
      '<button type="button" class="swipe-toggle" data-action="toggle-saved-row" aria-label="纸签操作" aria-controls="swipe-actions-' +
      id + '" aria-expanded="false">' + icon('back') + '</button></div></div></div>';
  }).join('');
}

function archiveMarkup() {
  const recent = Object.entries(records.daily).sort(([a], [b]) => b.localeCompare(a));
  return '<div class="page">' + topBar(textButton('archive-back', archiveFrom === 'shelf' ? '‹ 书架' : '‹ 返回'), '藏签') +
    '<div class="archive"><section class="archive-favorites"><h2>收藏</h2>' +
    '<p class="saved-hint"' + (records.saved.length ? '' : ' hidden') + '>点按重读，左滑管理</p>' +
    '<div class="saved-content">' + savedContent() + '</div></section>' +
    '<section><h2>今日签记录</h2>' + (recordsRows(recent.map(([day,id]) => ({ id, day }))) ||
      '<p class="micro">抽过的今日签会留在这里。</p>') + '</section></div>' +
    '<div class="saved-feedback" hidden><span role="status"></span>' + textButton('undo-unsave','撤销') + '</div></div>';
}

function boundedBook(index) {
  return Math.max(0, Math.min(books.length - 1, index));
}

function paintShelf(root = activePage(), position = shelfPosition, flow = shelfFlow) {
  const shelf = root.querySelector('.shelf');
  const covers = shelf.querySelectorAll('.book');
  covers.forEach((book, index) => {
    const offset = index - position;
    const distance = Math.abs(offset);
    const unit = Math.min(1, distance);
    const turn = unit * unit * (3 - 2 * unit);
    const direction = Math.sign(offset);
    const x = direction * (115 * unit + 48 * Math.max(0, distance - 1));
    const y = 7 * Math.min(2, distance);
    const z = -117 * Math.min(2, distance);
    const yaw = direction * -25 * turn + flow * -5;
    const lean = direction * 4 * turn + flow * 2;
    book.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px) rotateY(' + yaw + 'deg) rotateZ(' + lean + 'deg)';
    book.style.zIndex = String(300 - Math.round(distance * 90));
    book.style.setProperty('--shade', Math.min(.21, turn * .15));
  });

  const ripple = shelf.querySelector('.shelf-ripple');
  const strength = Math.min(1, Math.abs(flow));
  ripple.style.opacity = String(strength * .28);
  const wave = flow * 36;
  const spread = 9 + strength * 36;
  const [left,right] = ripple.children;
  left.setAttribute('d', 'M0 37 C' + spread + ' ' + (38 + wave) + ' 8 104 ' + spread +
    ' 143 C8 195 ' + (spread + 12) + ' 225 0 288Z');
  right.setAttribute('d', 'M390 31 C' + (390-spread) + ' ' + (44 - wave) + ' 382 96 ' + (390-spread) +
    ' 146 C381 199 ' + (375-spread) + ' 230 390 287Z');
}

function updateSelection(previous) {
  const rail = app.querySelector('#book-caption-track');
  const book = books[selected];
  rail.innerHTML = '<div class="caption-line"><strong>' + book.name + '</strong><span>' +
    book.author + (book.cards ? '' : ' · 筹备中') + '</span></div>';
  if (previous !== selected && Number.isInteger(previous) && !motion.matches) {
    const direction = Math.sign(selected - previous);
    rail.firstElementChild.animate([
      {transform:'translateX(' + direction * 28 + 'px)'}, {transform:'translateX(0)'}
    ], {duration:320,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  app.querySelectorAll('.book, .index-mark').forEach(button => {
    button.setAttribute('aria-current', String(Number(button.dataset.book) === selected));
  });
  app.querySelector('[data-action=prev]').disabled = selected === 0;
  app.querySelector('[data-action=next]').disabled = selected === books.length - 1;
}

function tickShelf(time) {
  shelfFrame = 0;
  if (page !== 'shelf') return;
  const elapsed = previousFrame ? Math.min(50,time - previousFrame) : 16;
  previousFrame = time;
  const easing = shelfGesture?.moving ? .095 : .015;
  const distance = shelfTarget - shelfPosition;
  const step = Math.abs(distance) < .002 ? distance : distance * (1 - Math.exp(-easing * elapsed));
  shelfPosition += step;
  const velocity = Math.max(-1, Math.min(1, step / elapsed * 83));
  shelfFlow += (velocity - shelfFlow) * (1 - Math.exp(-.019 * elapsed));
  if (Math.abs(shelfFlow) < .006 && Math.abs(distance) < .005) shelfFlow = 0;
  paintShelf();
  if (Math.abs(shelfPosition - shelfTarget) > .001 || shelfFlow) shelfFrame = requestAnimationFrame(tickShelf);
  else previousFrame = 0;
}

function animateShelf() {
  if (motion.matches) {
    cancelAnimationFrame(shelfFrame);
    shelfFrame = previousFrame = 0;
    shelfPosition = shelfTarget;
    shelfFlow = 0;
    paintShelf();
  } else if (!shelfFrame) {
    shelfFrame = requestAnimationFrame(tickShelf);
  }
}

function selectBook(index) {
  if (openingBookTimer !== null) return;
  clearTimeout(wheelEnd);
  const previous = selected;
  selected = Math.round(boundedBook(index));
  shelfTarget = selected;
  if (previous !== selected) updateSelection(previous);
  animateShelf();
}

function chooseBook(step) {
  selectBook(selected + step);
}

function alignShelf() {
  clearTimeout(wheelEnd);
  cancelAnimationFrame(shelfFrame);
  shelfFrame = 0;
  previousFrame = 0;
  shelfTarget = shelfPosition = selected;
  shelfFlow = 0;
  hoveredBook = null;
  paintShelf();
  updateSelection();
}

const pages = {
  shelf: shelfMarkup, book: drawMarkup, planned: plannedMarkup,
  reader: readerMarkup, archive: archiveMarkup
};

function placeCurlGrip(parent, edge, kind) {
  const grip = document.createElement('span');
  grip.className = 'curl-grip';
  grip.dataset.curlEdge = edge;
  grip.dataset.curlKind = kind;
  grip.setAttribute('aria-hidden','true');
  parent.append(grip);
}

function preparePage(root, route) {
  placeCurlGrip(root, route === 'shelf' ? 'right' : 'left', 'route');
}

function render(focus = true) {
  app.innerHTML = pages[page]();
  preparePage(activePage(),page);
  if (page === 'shelf') alignShelf();
  if (focus) app.focus({ preventScroll:true });
}

let activeTurn = null;

function show(next, direction = 'forward') {
  clearTimeout(openingBookTimer);
  openingBookTimer = null;
  if (drawing) {
    drawing = false;
    motionRun++;
  }
  if (next === page) return;
  activeTurn?.cancel();
  const outgoing = activePage();
  page = next;
  render();
  if (!outgoing || motion.matches) return;
  const incoming = activePage();
  outgoing.classList.add('curl-outgoing');
  outgoing.inert = incoming.inert = true;
  app.append(outgoing);
  const curl = paperCurl.create(outgoing, app, direction === 'back' ? 'left' : 'right');
  const finish = () => {
    curl.remove();
    outgoing.remove();
    incoming.inert = false;
    activeTurn = null;
  };
  activeTurn = {cancel:finish};
  curl.travel(false, direction === 'back' ? 740 : 810, finish, true);
}

function backOrOpen() {
  if (page === 'shelf') return books[selected].cards ? 'book' : 'planned';
  if (page === 'archive') return archiveFrom;
  if (page === 'reader') return readFrom;
  return 'shelf';
}

function previewTurn(edge, grabY) {
  const outgoing = activePage();
  const next = backOrOpen();
  if (next === page) return null;
  const template = document.createElement('template');
  template.innerHTML = pages[next]();
  const incoming = template.content.firstElementChild;
  preparePage(incoming,next);
  incoming.inert = true;
  incoming.classList.add('curl-preview');
  app.append(incoming);
  if (next === 'shelf') paintShelf(incoming, selected, 0);
  outgoing.inert = true;
  outgoing.classList.add('curl-live');
  const curl = paperCurl.create(outgoing,app,edge,grabY);
  function finish(commit) {
    curl.remove();
    outgoing.inert = false;
    outgoing.classList.remove('curl-live');
    activeTurn = null;
    if (commit) {
      outgoing.remove();
      page = next;
      incoming.classList.remove('curl-preview');
      incoming.inert = false;
      if (page === 'shelf') alignShelf();
      app.focus({preventScroll:true});
    } else {
      incoming.remove();
    }
  }
  activeTurn = {cancel:() => finish(false)};
  return {
    curl,
    settle(commit) {
      curl.travel(!commit,commit ? 450 : 355,() => finish(commit));
    }
  };
}

function popCard() {
  if (motion.matches) return;
  app.querySelector('.card-frame').animate([
    {transform:'translateY(55px) scale(.91)', opacity:0},
    {transform:'translateY(0) scale(1)', opacity:1}
  ], {duration:480,easing:'cubic-bezier(.16,1,.3,1)'});
  app.querySelector('.card-caption').animate([{opacity:0},{opacity:1}], {
    duration:160, delay:450, fill:'backwards'
  });
}

function activePage() {
  return app.querySelector(':scope > .page');
}

let openingBookTimer = null;

function openBook() {
  if (page !== 'shelf' || openingBookTimer !== null) return;
  const button = app.querySelector('#enter');
  clearTimeout(wheelEnd);
  shelfTarget = selected;
  animateShelf();
  button.disabled = true;
  button.setAttribute('aria-busy','true');
  button.setAttribute('aria-label','正在打开');
  button.classList.add('is-opening');
  openingBookTimer = setTimeout(() => {
    show(books[selected].cards ? 'book' : 'planned');
  }, motion.matches ? 180 : 620);
}

function toggleFavorite(button) {
  const id = reading.id;
  const liked = !records.saved.includes(id);
  records.saved = liked ? [id, ...records.saved] : records.saved.filter(item => item !== id);
  save();
  button.setAttribute('aria-pressed', String(liked));
  button.querySelector('.favorite-label').textContent = liked ? '已收藏' : '收藏';
  if (motion.matches) return;
  const glyph = button.querySelector('svg');
  const pulse = button.querySelector('.heart-pulse');
  for (const part of [glyph,pulse]) part.getAnimations().forEach(animation => animation.cancel());
  glyph.animate(liked
    ? [{transform:'scale(.83)'}, {transform:'scale(1.25)',offset:.52}, {transform:'scale(1)'}]
    : [{transform:'scale(.86)'}, {transform:'scale(1)'}],
    {duration:liked ? 365 : 210,easing:'cubic-bezier(.18,.8,.23,1)'});
  if (liked) pulse.animate([
    {opacity:.7,transform:'scale(.65)'}, {opacity:0,transform:'scale(1.45)'}
  ], {duration:370,easing:'cubic-bezier(.18,.8,.23,1)'});
}

function randomCard(excluded) {
  const all = books[selected].cards;
  const eligible = all.filter(card => !excluded.includes(card.id));
  const pool = eligible.length ? eligible : all;
  const random = new Uint32Array(1);
  crypto.getRandomValues(random);
  return pool[random[0] % pool.length];
}

function extract() {
  if (drawing || page !== 'book') return;
  drawing = true;
  const run = ++motionRun;
  const today = dailyCard();
  if (today) {
    mode = 'roam';
    const book = books[selected];
    reading = randomCard([today.id,lastRoam.get(book.id)]);
    lastRoam.set(book.id,reading.id);
  } else {
    mode = 'daily';
    reading = randomCard([]);
    records.daily[localDay()] = reading.id;
    save();
  }

  const illustration = new Image();
  illustration.src = reading.art;
  const ticket = app.querySelector('.ticket');
  const stub = ticket.querySelector('.ticket-stub');
  stub.classList.remove('dragging');
  stub.disabled = true;
  ticket.setAttribute('aria-busy','true');
  const settle = () => {
    if (run !== motionRun) return;
    drawing = false;
    readFrom = 'book';
    show('reader');
    popCard();
  };
  if (motion.matches) {
    settle();
    return;
  }
  runTear(ticket, stub, run, settle);
}

function runTear(ticket, stub, run, settle) {
  const fibres = [...ticket.querySelectorAll('.ticket-seam i')].reverse();
  const startPull = Number(stub.dataset.pull || 0);
  const start = performance.now();
  const tearDuration = 945;
  let broken = 0;
  ticket.classList.add('tearing');
  function advance(now) {
    if (motionRun !== run || !stub.isConnected) return;
    const progress = Math.min(1,(now - start) / tearDuration);
    const count = Math.floor(progress * fibres.length);
    while (broken < count) fibres[broken++].setAttribute('data-broken','');
    const pull = startPull + (1 - startPull) * progress;
    drawStubPose(stub, pull);
    if (progress < 1) {
      requestAnimationFrame(advance);
      return;
    }
    const finalPose = getComputedStyle(stub).transform;
    ticket.classList.remove('tearing');
    ticket.classList.add('torn');
    const drift = stub.animate([
      {transform:finalPose,opacity:1,offset:0},
      {transform:'translate(25px,31px) rotate(12deg)',opacity:1,offset:.35},
      {transform:'translate(136px,144px) rotate(23deg) scale(.89)',opacity:.9,offset:.82},
      {transform:'translate(169px,201px) rotate(29deg) scale(.85)',opacity:0,offset:1}
    ], {duration:585,easing:'cubic-bezier(.28,.07,.29,1)',fill:'forwards'});
    drift.finished.then(settle, () => {});
  }
  requestAnimationFrame(advance);
}

function showToday() {
  const today = dailyCard();
  if (!today) return;
  reading = today;
  mode = 'daily';
  readFrom = page;
  show('reader');
}

const panelTurns = new WeakMap();

function finishPanelTurn(panel) {
  panelTurns.get(panel)?.remove();
  panelTurns.delete(panel);
}

function turnPanel(panel, hinge, opening, done = () => {}) {
  if (motion.matches || !panel.offsetWidth) {
    finishPanelTurn(panel);
    done();
    return;
  }
  const edge = hinge === 'left' ? 'right' : 'left';
  const current = panelTurns.get(panel);
  const curl = current || paperCurl.create(panel,panel.parentElement,edge);
  if (opening && !current) curl.paint(curl.limit,0);
  panelTurns.set(panel,curl);
  curl.travel(opening,opening ? 750 : 710,() => {
    finishPanelTurn(panel);
    done();
  }, !current);
}

function restoreArt(modal) {
  if (!modal.isConnected) return;
  modal.remove();
  activePage().inert = false;
  app.querySelector('.result-card').focus({preventScroll:true});
}

function closeArt() {
  const modal = app.querySelector('.art-modal');
  if (!modal || modal.hasAttribute('data-closing')) return;
  modal.dataset.closing = '';
  turnPanel(modal,'right',false,() => restoreArt(modal));
}

function openArt() {
  const modal = document.createElement('div');
  modal.className = 'art-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', reading.topic + ' · 纸签插画');
  modal.innerHTML = textButton('close-art','关闭') + artImg(reading.art,reading.artDescription);
  activePage().inert = true;
  app.append(modal);
  placeCurlGrip(modal,'left','panel');
  turnPanel(modal,'right',true);
  modal.querySelector('button').focus({preventScroll:true});
}

function markBookHover(book) {
  if (hoveredBook === book) return;
  hoveredBook?.removeAttribute('data-hovered');
  hoveredBook = book;
  hoveredBook?.setAttribute('data-hovered', '');
}

let cardGesture = null;
let suppressCardClickUntil = 0;

function setCardLight(card, clientX, clientY, bounds) {
  const rect = bounds || card.closest('.card-frame').getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  card.style.setProperty('--glint-x', (x * 100).toFixed(1) + '%');
  card.style.setProperty('--glint-y', (y * 100).toFixed(1) + '%');
  card.dataset.lit = '';
  card.closest('.card-frame').style.setProperty('--rim-offset', ((x-.5)*110).toFixed(1) + 'deg');
}

app.addEventListener('pointerdown', event => {
  const card = event.target.closest('.result-card');
  if (!card || !event.isPrimary || event.button !== 0) return;
  suppressCardClickUntil = 0;
  const frame = card.closest('.card-frame');
  cardGesture = {
    card, frame, foil:frame.querySelector('.card-foil'), id:event.pointerId,
    x:event.clientX, y:event.clientY, bounds:frame.getBoundingClientRect(), moving:false
  };
});

app.addEventListener('pointermove', event => {
  if (page === 'shelf' && event.pointerType !== 'touch' && !shelfGesture?.moving) {
    markBookHover(event.target.closest('.book'));
  }
  const grab = cardGesture;
  if (grab?.id === event.pointerId && grab.card.isConnected) {
    const dx = (event.clientX - grab.x) / grab.bounds.width;
    const dy = (event.clientY - grab.y) / grab.bounds.height;
    if (!grab.moving && Math.hypot(dx * grab.bounds.width, dy * grab.bounds.height) < 5) return;
    if (!grab.moving) {
      grab.moving = true;
      grab.card.setPointerCapture(event.pointerId);
      grab.frame.dataset.held = '';
    }
    const clamp = (value, max) => Math.max(-max, Math.min(max,value));
    if (!motion.matches) {
      grab.foil.style.setProperty('--tilt-y', clamp(dx * 34,16) + 'deg');
      grab.foil.style.setProperty('--tilt-x', clamp(-dy * 47,15) + 'deg');
    }
    setCardLight(grab.card,event.clientX,event.clientY,grab.bounds);
    return;
  }
  const card = event.target.closest('.result-card');
  if (card && event.pointerType !== 'touch') setCardLight(card,event.clientX,event.clientY);
});

function releaseCard(event) {
  const grab = cardGesture;
  if (!grab || grab.id !== event.pointerId) return;
  cardGesture = null;
  if (!grab.moving) return;
  suppressCardClickUntil = performance.now() + 350;
  delete grab.frame.dataset.held;
  grab.foil.style.removeProperty('--tilt-x');
  grab.foil.style.removeProperty('--tilt-y');
  delete grab.card.dataset.lit;
  grab.frame.style.removeProperty('--rim-offset');
}

window.addEventListener('pointerup',releaseCard);
app.addEventListener('pointercancel',releaseCard);
app.addEventListener('lostpointercapture',releaseCard);

app.addEventListener('pointerout', event => {
  const card = event.target.closest('.result-card');
  if (card && !cardGesture?.moving && !card.contains(event.relatedTarget)) {
    delete card.dataset.lit;
    card.closest('.card-frame').style.removeProperty('--rim-offset');
  }
  if (event.target.closest('.shelf') && !event.relatedTarget?.closest?.('.shelf')) markBookHover(null);
});

let noteTrigger;

function openNote(kind, trigger) {
  if (app.querySelector('.paper-overlay')) return;
  noteTrigger = trigger;
  const original = kind === 'original';
  const title = original ? '原文与出处' : '阅读解析';
  const book = cardBook(reading);
  const sourceLine = '《' + (reading.work || book.name) + '》 · ' + cardLocation(reading);
  const citation = book.edition || reading.sourceTitle;
  const quotedText = reading.originalText
    ? '<h2>' + escapeText(book.originalLabel) + '</h2><blockquote lang="' + escapeText(reading.originalLanguage) + '">' +
      escapeText(reading.originalText) + '</blockquote><h2>' + (reading.translationSource ? '郑振铎译文' : '卡面中译') +
      '</h2><p class="note-translation">' + escapeText(reading.text) + '</p>' +
      (reading.translationSource ? '' : '<p class="note-attribution">' + escapeText(book.translationCredit) + '</p>')
    : '<blockquote>' + escapeText(reading.text) + '</blockquote>';
  const sourceLinks = '<div class="note-links"><a href="' + escapeText(reading.source) +
    '" target="_blank" rel="noopener noreferrer">查看原文来源</a>' +
    (reading.translationSource ? '<a href="' + escapeText(reading.translationSource) +
      '" target="_blank" rel="noopener noreferrer">查看郑译出处</a>' : '') + '</div>';
  const interpretation = book.shortNotes
    ? '<h2>' + escapeText(reading.topic) + '</h2><p>' + escapeText(reading.hint) + '</p>'
    : '<h2>读这一段</h2><p>' + escapeText(reading.hint) + '</p><h2>放回原篇</h2><p>' + escapeText(reading.context) + '</p>';
  const content = original
    ? quotedText + '<p class="note-source">' + escapeText(sourceLine) + '<br>' + escapeText(citation) + '</p><p>' +
      escapeText(reading.context) + '</p>' + sourceLinks
    : interpretation + '<p class="note-attribution">解读供阅读参考 · 作者原文见左侧「原文」</p>';
  const overlay = document.createElement('div');
  overlay.className = 'paper-overlay';
  overlay.innerHTML = '<section class="paper-note" role="dialog" aria-modal="true" aria-labelledby="note-title" data-side="' +
    kind + '"><header><h1 id="note-title" tabindex="-1">' + title + '</h1></header><div class="note-scroll" tabindex="0" aria-label="纸条内容">' +
    content + '</div><footer>' + textButton('close-note', '合上纸页') +
    '<button class="note-close" data-action="crumple">揉掉纸条' +
    icon('close') + '</button></footer></section>';
  activePage().inert = true;
  app.append(overlay);
  const note = overlay.querySelector('.paper-note');
  placeCurlGrip(note,original ? 'right' : 'left','panel');
  turnPanel(note,original ? 'left' : 'right',true);
  overlay.querySelector('#note-title').focus({preventScroll:true});
}

function restoreNote(overlay) {
  if (!overlay.isConnected) return;
  overlay.remove();
  activePage().inert = false;
  noteTrigger?.focus({preventScroll:true});
  noteTrigger = null;
}

function dismissNote(discard = false) {
  const overlay = app.querySelector('.paper-overlay');
  if (!overlay || overlay.hasAttribute('data-closing')) return;
  overlay.dataset.closing = '';
  const note = overlay.querySelector('.paper-note');
  const restore = () => restoreNote(overlay);
  if (motion.matches || !note.offsetWidth) {
    finishPanelTurn(note);
    restore();
    return;
  }
  if (!discard) {
    turnPanel(note,note.dataset.side === 'original' ? 'left' : 'right',false,restore);
    return;
  }
  finishPanelTurn(note);
  app.focus({preventScroll:true});
  animatePaperCrumple(overlay,note).then(restore,restore);
}

app.addEventListener('keydown', event => {
  const note = app.querySelector('.paper-note');
  if (!note || note.inert || event.key !== 'Tab') return;
  const controls = [...note.querySelectorAll('[tabindex="0"], a[href], button')];
  const first = controls[0];
  const last = controls.at(-1);
  if (event.shiftKey && (document.activeElement === first || document.activeElement.id === 'note-title')) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});


let savedDrag = null;
let undoTimer = 0;
let undoSaved = null;

function openSavedRow(row, open) {
  const previous = activePage().querySelector('.swipe-card[data-open]');
  if (open && previous && previous !== row) openSavedRow(previous,false);
  row.toggleAttribute('data-open',open);
  row.removeAttribute('data-armed');
  row.style.removeProperty('--swipe-offset');
  const toggle = row.querySelector('.swipe-toggle');
  const rail = row.querySelector('.swipe-rail');
  if (!open && rail.contains(document.activeElement)) toggle.focus({preventScroll:true});
  rail.inert = !open;
  rail.setAttribute('aria-hidden',String(!open));
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open ? '收起纸签操作' : '纸签操作');
}

function savedRowUndoNotice(root, removed) {
  const banner = root.querySelector('.saved-feedback');
  undoSaved = removed;
  clearTimeout(undoTimer);
  banner.hidden = false;
  banner.querySelector('[role=status]').textContent = '已取消收藏';
  undoTimer = setTimeout(() => {
    if (banner.contains(document.activeElement)) return;
    banner.hidden = true;
    undoSaved = null;
  }, 9000);
}

function restoreSavedRow() {
  if (!undoSaved) return;
  clearTimeout(undoTimer);
  const {id, index} = undoSaved;
  undoSaved = null;
  if (!records.saved.includes(id)) {
    records.saved.splice(index,0,id);
    save();
  }
  const root = activePage();
  const list = root.querySelector('.saved-content');
  list.innerHTML = savedContent();
  root.querySelector('.saved-hint').hidden = false;
  root.querySelector('.saved-feedback').hidden = true;
  list.querySelector('.swipe-card[data-card="' + id + '"] .saved-quote')?.focus({preventScroll:true});
}

function removeSavedRow(row) {
  if (row.hasAttribute('data-removing')) return;
  const id = row.dataset.card;
  const index = records.saved.indexOf(id);
  if (index === -1) return;
  const root = activePage();
  const heldFocus = row.contains(document.activeElement);
  const next = row.nextElementSibling || row.previousElementSibling;
  row.dataset.removing = '';
  row.removeAttribute('data-open');
  if (heldFocus) (next?.querySelector('.saved-quote') || root.querySelector('.bar button')).focus({preventScroll:true});
  const rail = row.querySelector('.swipe-rail');
  rail.inert = true;
  rail.setAttribute('aria-hidden','true');
  row.querySelector('.swipe-face').inert = true;
  records.saved.splice(index,1);
  save();

  function finish() {
    if (!row.isConnected || root !== activePage()) return;
    const list = row.parentElement;
    row.remove();
    if (!list.querySelector('.swipe-card')) {
      list.innerHTML = savedContent();
      root.querySelector('.saved-hint').hidden = true;
    }
  }

  savedRowUndoNotice(root,{id,index});
  if (motion.matches) {
    finish();
    return;
  }
  row.dataset.armed = '';
  row.style.setProperty('--swipe-offset', -row.offsetWidth + 'px');
  setTimeout(() => {
    if (!row.isConnected) return;
    row.dataset.collapsing = '';
    setTimeout(finish,235);
  },180);
}

app.addEventListener('pointerdown',event => {
  if (page !== 'archive' || activeTurn || !event.isPrimary || event.button !== 0) return;
  const row = event.target.closest('.swipe-card');
  const face = event.target.closest('.swipe-face');
  if (!row || !face || row.hasAttribute('data-removing') || event.target.closest('.swipe-toggle')) return;
  const transform = getComputedStyle(face).transform;
  const exposed = transform === 'none' ? 0 : -new DOMMatrixReadOnly(transform).m41;
  savedDrag = {
    id:event.pointerId, row, face, exposed, width:row.offsetWidth,
    startX:event.clientX, startY:event.clientY, value:exposed, moving:false
  };
});

window.addEventListener('pointermove',event => {
  const drag = savedDrag;
  if (drag?.id !== event.pointerId) return;
  if (!drag.row.isConnected || page !== 'archive' || activeTurn) {
    savedDrag = null;
    return;
  }
  const dx = localDistance(drag.startX,event.clientX);
  const dy = localDistance(event.clientY,drag.startY);
  if (!drag.moving) {
    if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) {
      savedDrag = null;
      return;
    }
    if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(dy) ||
        (dx < 0 && drag.exposed < 1)) return;
    const previous = activePage().querySelector('.swipe-card[data-open]');
    if (previous && previous !== drag.row) openSavedRow(previous,false);
    drag.face.setPointerCapture(event.pointerId);
    drag.row.dataset.dragging = '';
    drag.moving = true;
  }
  const raw = drag.exposed + dx;
  const rail = drag.row.querySelector('.swipe-rail-actions').offsetWidth;
  drag.value = Math.max(0,Math.min(drag.width,raw > rail ? rail + (raw - rail) * .84 : raw));
  drag.row.style.setProperty('--swipe-offset',-drag.value + 'px');
  drag.row.toggleAttribute('data-armed',drag.value >= drag.width * .59);
});

function releaseSavedDrag(event) {
  const drag = savedDrag;
  if (drag?.id !== event.pointerId) return;
  savedDrag = null;
  if (!drag.moving || !drag.row.isConnected) return;
  drag.row.removeAttribute('data-dragging');
  if (event.type === 'pointerup') {
    drag.row.dataset.ignoreClickUntil = String(performance.now() + 180);
    if (drag.value >= drag.width * .59) {
      removeSavedRow(drag.row);
      return;
    }
  }
  const rail = drag.row.querySelector('.swipe-rail-actions').offsetWidth;
  const open = event.type === 'pointerup' ? drag.value >= rail * .36 : drag.row.hasAttribute('data-open');
  openSavedRow(drag.row,open);
}

window.addEventListener('pointerup',releaseSavedDrag);
window.addEventListener('pointercancel',releaseSavedDrag);
app.addEventListener('lostpointercapture',releaseSavedDrag);

function handleSavedRowKey(event) {
  const focused = event.target.closest('.swipe-card');
  const open = activePage().querySelector('.swipe-card[data-open]');
  if (event.key === 'Escape' && open) {
    openSavedRow(open,false);
    open.querySelector('.swipe-toggle').focus({preventScroll:true});
  } else if (event.key === 'ArrowLeft' && focused) {
    openSavedRow(focused,true);
    focused.querySelector('.swipe-read').focus({preventScroll:true});
  } else if (event.key === 'ArrowRight' && focused === open && open) {
    openSavedRow(open,false);
  } else return false;
  event.preventDefault();
  return true;
}

app.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  const savedRow = button?.closest('.swipe-card');
  if (activeTurn) return;
  if (page === 'archive' && !event.target.closest('.swipe-card')) {
    const open = activePage().querySelector('.swipe-card[data-open]');
    if (open) openSavedRow(open,false);
  }
  if (!button || (event.detail > 0 && performance.now() < ignoreClickUntil && button.closest('.shelf, .ticket'))) return;
  if (savedRow?.hasAttribute('data-removing') ||
      (savedRow && event.detail > 0 && performance.now() < Number(savedRow.dataset.ignoreClickUntil))) return;
  switch (button.dataset.action) {
    case 'toggle-saved-row': {
      const open = !savedRow.hasAttribute('data-open');
      openSavedRow(savedRow,open);
      if (open && event.detail === 0) savedRow.querySelector('.swipe-read').focus({preventScroll:true});
      break;
    }
    case 'unsave-record': removeSavedRow(savedRow); break;
    case 'undo-unsave': restoreSavedRow(); break;
    case 'prev': chooseBook(-1); if (button.disabled) app.querySelector('.shelf').focus(); break;
    case 'next': chooseBook(1); if (button.disabled) app.querySelector('.shelf').focus(); break;
    case 'select-book': selectBook(Number(button.dataset.book)); break;
    case 'cover': {
      const index = Number(button.dataset.book);
      if (index === selected) openBook();
      else selectBook(index);
      break;
    }
    case 'enter': openBook(); break;
    case 'draw': extract(); break;
    case 'show-today': showToday(); break;
    case 'collapse': show(readFrom,'back'); break;
    case 'original':
    case 'analysis':
      openNote(button.dataset.action, button);
      break;
    case 'close-note': dismissNote(); break;
    case 'crumple': dismissNote(true); break;

    case 'save': toggleFavorite(button); break;
    case 'open-record':
      reading = findCard(button.dataset.card);
      mode = reading.id === dailyCard()?.id ? 'daily' : 'saved';
      readFrom = 'archive';
      show('reader');
      break;
    case 'full-art':
      if (event.detail === 0 || performance.now() >= suppressCardClickUntil) openArt();
      break;
    case 'close-art': closeArt(); break;
    case 'choose-roam': selectReadingBook(); show('book'); break;
    case 'shelf': show('shelf','back'); break;
    case 'archive':
      archiveFrom = page;
      show('archive');
      break;
    case 'archive-back': show(archiveFrom,'back'); break;
  }
});

app.addEventListener('wheel', event => {
  if (activeTurn || page !== 'shelf' || !event.target.closest('.shelf') || event.ctrlKey || shelfGesture?.moving) return;
  if (openingBookTimer !== null) { event.preventDefault(); return; }
  const axis = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!axis) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 220 : 1;
  const distance = axis * unit;
  const previous = selected;
  shelfTarget = boundedBook(shelfTarget + Math.max(-1, Math.min(1, distance / 120)));
  selected = Math.round(shelfTarget);
  if (selected !== previous) updateSelection(previous);
  animateShelf();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => { if (page === 'shelf') selectBook(shelfTarget); }, 120);
}, {passive:false});

app.addEventListener('keydown', event => {
  if (activeTurn || curlGesture) return;
  if (page === 'archive' && handleSavedRowKey(event)) return;
  if (event.key === 'Escape') {
    if (app.querySelector('.paper-overlay')) dismissNote();
    else if (app.querySelector('.art-modal')) closeArt();
    else if (page !== 'shelf') activePage().querySelector('.bar > button:first-child')?.click();
    return;
  }
  if (page === 'shelf' && app.querySelector('.shelf').contains(event.target) &&
      ['ArrowLeft','ArrowRight'].includes(event.key)) {
    event.preventDefault();
    chooseBook(event.key === 'ArrowRight' ? 1 : -1);
    app.querySelector('.shelf').focus();
  }
});

let curlGesture = null;

app.addEventListener('pointerdown',event => {
  const grip = event.target.closest('.curl-grip');
  if (!grip || !event.isPrimary || event.button !== 0 || activeTurn || curlGesture ||
      drawing || openingBookTimer !== null || motion.matches) return;
  const panel = grip.closest('.paper-note, .art-modal');
  if (panel && (panelTurns.has(panel) || panel.closest('[data-closing]'))) return;
  const face = panel || activePage();
  const bounds = face.getBoundingClientRect();
  curlGesture = {
    id:event.pointerId, edge:grip.dataset.curlEdge, panel, face, bounds,
    startX:event.clientX, startY:event.clientY, zoom:bounds.width / face.offsetWidth,
    travel:0, session:null
  };
  event.preventDefault();
  app.setPointerCapture(event.pointerId);
});

app.addEventListener('pointermove',event => {
  const drag = curlGesture;
  if (drag?.id !== event.pointerId) return;
  const sign = drag.edge === 'left' ? 1 : -1;
  const dx = (event.clientX - drag.startX) * sign / drag.zoom;
  const dy = (event.clientY - drag.startY) / drag.zoom;
  if (!drag.session && dx < 5) return;
  if (!drag.face.isConnected) return;
  if (!drag.session) {
    const y = (drag.startY - drag.bounds.top) / drag.bounds.height;
    if (drag.panel) {
      const panel = drag.panel;
      const curl = paperCurl.create(panel,panel.parentElement,drag.edge,y);
      panelTurns.set(panel,curl);
      drag.session = {
        curl,
        settle(commit) {
          const overlay = panel.closest('.paper-overlay');
          const owner = overlay || panel;
          if (commit) owner.dataset.closing = '';
          curl.travel(!commit,commit ? 420 : 325,() => {
            finishPanelTurn(panel);
            if (commit) {
              if (overlay) restoreNote(overlay);
              else restoreArt(panel);
            }
          });
        }
      };
    } else drag.session = previewTurn(drag.edge,y);
  }
  drag.travel = dx;
  drag.session?.curl.paint(dx,dy);
});

function releaseCurl(event) {
  const drag = curlGesture;
  if (drag?.id !== event.pointerId) return;
  curlGesture = null;
  if (app.hasPointerCapture(event.pointerId)) app.releasePointerCapture(event.pointerId);
  if (!drag.session || !drag.face.isConnected) return;
  const commit = event.type === 'pointerup' && drag.travel >= drag.session.curl.width * .38;
  drag.session.settle(commit);
}
app.addEventListener('pointerup',releaseCurl);
app.addEventListener('pointercancel',releaseCurl);
app.addEventListener('lostpointercapture',releaseCurl);

function localDistance(value, start) {
  const zoom = app.getBoundingClientRect().width / app.offsetWidth;
  return (value - start) / zoom;
}

function tearDistance(event, gesture) {
  const down = localDistance(event.clientY, gesture.start);
  const right = localDistance(event.clientX, gesture.cross);
  return Math.max(0, down + .48 * Math.max(0, right));
}

function drawStubPose(stub, progress) {
  stub.style.setProperty('--pull-y', (Math.pow(progress,7) * 4).toFixed(2) + 'px');
  stub.style.setProperty('--pull-x', (Math.pow(progress,5) * 3).toFixed(2) + 'px');
  stub.style.setProperty('--pull-angle', (progress * 9).toFixed(2) + 'deg');
}

function poseTicket(stub, distance) {
  const pull = Math.pow(Math.min(1,distance / 91),1.6) * .31;
  stub.dataset.pull = String(pull);
  drawStubPose(stub,pull);
}

app.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || drawing || activeTurn || openingBookTimer !== null) return;
  const shelf = event.target.closest('.shelf');
  const paper = event.target.closest('.ticket-stub');
  if (shelf) {
    shelfGesture = { id:event.pointerId, start:event.clientX, cross:event.clientY, target:shelf, moving:false,
      position:shelfPosition, selected };
  }
  if (paper) paperGesture = { id:event.pointerId, start:event.clientY, cross:event.clientX, target:paper, moving:false };
});

app.addEventListener('pointermove', event => {
  const gesture = [shelfGesture,paperGesture].find(item => item?.id === event.pointerId);
  if (!gesture) return;
  const onShelf = gesture === shelfGesture;
  const delta = onShelf ? localDistance(event.clientX, gesture.start) : tearDistance(event,gesture);
  if (!gesture.moving && Math.abs(delta) < 6) return;
  if (!gesture.moving && onShelf && Math.abs(localDistance(event.clientY, gesture.cross)) > Math.abs(delta)) return;
  if (!gesture.moving) {
    gesture.moving = true;
    gesture.target.setPointerCapture(event.pointerId);
    gesture.target.classList.add('dragging');
    if (onShelf) {
      clearTimeout(wheelEnd);
      markBookHover(null);
    }
  }
  if (onShelf) {
    const requested = gesture.position - delta / 132;
    const end = boundedBook(requested);
    shelfTarget = end + Math.max(-.24, Math.min(.24,(requested - end) * .20));
    const previous = selected;
    selected = Math.round(end);
    if (selected !== previous) updateSelection(previous);
    animateShelf();
  } else {
    poseTicket(gesture.target, delta);
    if (delta >= 91) {
      paperGesture = null;
      ignoreClickUntil = performance.now() + 550;
      extract();
    }
  }
});

function release(event) {
  const gesture = [shelfGesture,paperGesture].find(item => item?.id === event.pointerId);
  if (!gesture) return;
  const wasShelf = gesture === shelfGesture;
  const delta = wasShelf ? localDistance(event.clientX, gesture.start) : tearDistance(event,gesture);
  const cancelled = event.type === 'pointercancel';
  shelfGesture = null;
  paperGesture = null;
  if (!gesture.moving) return;
  ignoreClickUntil = performance.now() + 160;
  gesture.target.classList.remove('dragging');
  if (wasShelf) {
    const projected = gesture.position - delta / 132;
    const step = Math.abs(delta) > 38 ? Math.sign(-delta) : 0;
    const landing = step && Math.round(projected) === gesture.selected ? gesture.selected + step : projected;
    selectBook(cancelled ? gesture.selected : landing);
  } else if (!cancelled && delta >= 61) {
    extract();
  } else {
    poseTicket(gesture.target, 0);
  }
}
window.addEventListener('pointerup',release);
app.addEventListener('pointercancel',release);

let observedDay = localDay();
function checkDay() {
  const current = localDay();
  if (current === observedDay) return;
  if (activeTurn || openingBookTimer !== null || drawing) return;
  observedDay = current;
  if (page === 'shelf' || page === 'book') render(false);
}
document.addEventListener('visibilitychange',checkDay);
setInterval(checkDay,30000);

render(false);
