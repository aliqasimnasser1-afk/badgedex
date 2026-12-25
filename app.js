'use strict';

/* ---------- العرض ---------- */
let current = null;
const marksKey = () => `marks:${current.user.login.toLowerCase()}`;
const marks = () => (current && load('localStorage', marksKey())) || {};

function isEarned(badge) {
  const stat = current?.stats[badge.id];
  if (badge.tiers) return Boolean(stat && stat.count >= badge.tiers[0]);
  return Boolean(stat?.found || marks()[badge.id]);
}

const tierOf = (badge) => tierFor(badge, current?.stats[badge.id]?.count);

function tierBar(badge, count) {
  const bar = el('div', 'tiers');
  bar.setAttribute('aria-hidden', 'true');
  badge.tiers.forEach((goal, i) => {
    const from = i ? badge.tiers[i - 1] : 0;
    const fill = Math.min(1, Math.max(0, (count - from) / (goal - from)));
    const cell = el('span');
    const track = el('i');
    track.style.setProperty('--fill', `${fill * 100}%`);
    cell.append(track, t.tiers[i], el('b', '', num(goal)));
    bar.append(cell);
  });
  return bar;
}

function resultLines(badge) {
  const stat = current?.stats[badge.id];
  if (!stat) return [];
  if (stat.failed) return [t.uncounted];
  if (badge.tiers) {
    const next = badge.tiers.findIndex((goal) => stat.count < goal);
    const have = t.youHave(amount(stat.count, badge.unit));
    if (next === -1) return [have, t.topTier];
    const left = num(badge.tiers[next] - stat.count);
    return [have, next === 0 ? t.leftForBadge(left) : t.leftForTier(left, t.tiers[next])];
  }
  if (stat.found) return [t.found];
  return [stat.partial ? t.notFoundRecent : t.notFound];
}

// الكروت المقلوبة، عشان تبقى على حالها لو انرسمت من جديد.
const flipped = new Set();

function renderCard(badge, index, animate) {
  const earned = isEarned(badge);
  const stat = current?.stats[badge.id];
  const tier = earned ? tierOf(badge) : 0;
  const [need, how] = t.badges[badge.id];
  const li = el('li', 'card');
  if (current && !earned) li.classList.add('locked');
  else li.classList.add('tilt');
  if (earned) li.classList.add('earned');
  if (earned && animate) li.classList.add('dealt');
  li.dataset.tier = tier;
  li.style.setProperty('--delay', `${index * 0.08}s`);

  const front = el('div', 'face front');
  const back = el('div', 'face back');

  const picture = el('div', 'art');
  picture.innerHTML = drawArt(badge.art);
  if (current) {
    const seal = el('span', 'seal');
    seal.append(icon(earned ? 'check' : 'lock'));
    picture.append(seal);
  }

  const body = el('div', 'body');
  const title = el('h3');
  title.append(el('bdi', '', badge.name));
  if (earned && badge.tiers) title.append(el('span', 'tier', t.tiers[tier]));
  body.append(title, el('p', 'need', need));
  const lines = resultLines(badge);
  if (lines.length) {
    const result = el('p', 'result', lines[0]);
    if (lines[1]) result.append(el('span', '', lines[1]));
    body.append(result);
  }
  if (badge.tiers) body.append(tierBar(badge, stat?.count ?? 0));

  // الشارات بدون عدّاد يقدر المستخدم يعلّمها إذا ما اكتشفناها.
  if (!badge.tiers && !stat?.found && (current || !['yolo', 'quickdraw'].includes(badge.id))) {
    const label = el('label', 'mark');
    const box = el('input');
    box.type = 'checkbox';
    box.id = `mark-${badge.id}`;
    box.checked = Boolean(marks()[badge.id]);
    box.disabled = !current;
    box.addEventListener('change', () => {
      save('localStorage', marksKey(), { ...marks(), [badge.id]: box.checked });
      dim();
      const fresh = renderCard(badge, 0, true);
      li.replaceWith(fresh);
      $(`mark-${badge.id}`).focus();
      renderSummary();
    });
    label.append(box, el('span', '', current ? t.have : t.openFirst));
    body.append(label);
  }

  const flip = button('turn', 'help', t.howTo);
  flip.setAttribute('aria-label', `${t.howTo} ${badge.name}`);
  body.append(flip);
  front.append(picture, body);

  const backTitle = el('h3');
  backTitle.append(el('bdi', '', badge.name));
  const unflip = button('turn', 'back', t.back);
  back.append(backTitle, el('p', '', how), unflip);
  const show = (open) => {
    li.classList.toggle('flipped', open);
    front.inert = open;
    back.inert = !open;
  };
  show(flipped.has(badge.id));
  const turn = (open) => {
    if (open) flipped.add(badge.id);
    else flipped.delete(badge.id);
    show(open);
    (open ? unflip : flip).focus({ preventScroll: true });
  };
  flip.addEventListener('click', () => turn(true));
  unflip.addEventListener('click', () => turn(false));

  const inner = el('div', 'inner');
  inner.append(front, back);
  li.append(inner);
  return li;
}

function renderCta() {
  const li = el('li', 'cta');
  const text = el('div');
  text.append(el('h3', '', t.ctaTitle), el('p', '', t.ctaText));
  const get = button('btn dark', 'download', current ? t.download : t.ctaLocked);
  get.dataset.act = 'image';
  get.disabled = !current;
  li.append(text, get);
  return li;
}

// أقرب مستوى جاي بين الشارات اللي لها عدّاد.
function closestGoal() {
  return BADGES.filter((b) => b.tiers && current.stats[b.id] && !current.stats[b.id].failed)
    .map((badge) => {
      const { count } = current.stats[badge.id];
      const tier = badge.tiers.findIndex((goal) => count < goal);
      return { badge, tier, left: badge.tiers[tier] - count, ratio: count / badge.tiers[tier] };
    })
    .filter((g) => g.tier !== -1)
    .sort((a, b) => b.ratio - a.ratio)[0];
}
const goalText = (goal, key = 'goal') => t[key](`\u2068${goal.badge.name}\u2069`, goal.tier ? t.tiers[goal.tier] : '', amount(goal.left, goal.badge.unit));

function renderSummary() {
  const count = BADGES.filter(isEarned).length;
  $('pips').replaceChildren(...BADGES.map((_, i) => el('i', i < count ? 'on' : '')));
  const value = (id) => (current.stats[id]?.failed ? '–' : num(current.stats[id].count));
  $('stats').replaceChildren(...[
    ['album', t.statBadges, t.outOf(count, BADGES.length)],
    ['merge', t.statPrs, value('pull-shark')],
    ['star', t.statStars, value('starstruck')],
  ].map(([name, label, data]) => {
    const row = el('div');
    const term = el('dt');
    term.append(icon(name), el('span', '', label));
    row.append(term, el('dd', '', data));
    return row;
  }));
  const goal = closestGoal();
  $('next').hidden = !goal;
  if (goal) $('next').replaceChildren(icon('target'), el('span', '', goalText(goal)));
}

function render(animate = false) {
  dim();
  $('cards').replaceChildren(...BADGES.map((b, i) => renderCard(b, i, animate)), renderCta());
  $('owner').hidden = !current;
  if (!current) return;
  // تبقى حتى لو اختفى الألبوم، عشان ما تنزل رسالة الخطأ من مكانها في الجوال.
  document.body.classList.add('has-album');
  const { login, name, avatar } = current.user;
  $('avatar').src = avatar;
  $('name').textContent = name || login;
  $('name').href = `https://github.com/${login}`;
  $('login').textContent = `@${login}`;
  renderSummary();
}

/* ---------- صورة الألبوم ---------- */
// أماكن الملصقات الكبيرة حسب عددها: نصف القطر ثم المراكز.
const CLUSTERS = {
  1: [178, [315, 296]],
  2: [146, [212, 210], [424, 398]],
  3: [132, [188, 196], [440, 196], [314, 416]],
  4: [118, [182, 182], [440, 182], [182, 432], [440, 432]],
  5: [108, [160, 162], [468, 162], [160, 448], [468, 448], [314, 300]],
  6: [96, [132, 196], [314, 164], [496, 196], [132, 440], [314, 408], [496, 440]],
  7: [90, [212, 134], [416, 134], [124, 296], [314, 296], [504, 296], [212, 458], [416, 458]],
};

async function albumImage() {
  const { login, name, avatar } = current.user;
  // نثبّت الحالة قبل التحميل، عشان ما تتغير لو انفتح ألبوم ثاني.
  const words = t;
  const goal = closestGoal();
  const goalLine = goal ? goalText(goal, 'cardGoal') : '';
  const counted = BADGES.filter((b) => b.tiers).every((b) => current.stats[b.id] && !current.stats[b.id].failed);
  const items = BADGES.map((badge) => {
    const earned = isEarned(badge);
    return { badge, earned, tier: earned ? tierOf(badge) : 0 };
  });
  const [photo, logo, watermark, pattern, ...arts] = await Promise.all([
    loadImage(avatar).catch(() => null),
    loadImage('assets/logo.svg'),
    loadImage('assets/watermark.svg'),
    loadImage('assets/pattern.svg'),
    ...BADGES.map((b) => loadArt(b.art)),
    loadFonts(),
  ]);
  items.forEach((item, i) => { item.art = arts[i]; });
  const earned = items.filter((item) => item.earned);
  const missing = items.filter((item) => !item.earned);

  const { canvas, ctx, flipX, text, pill, display } = startCard();
  drawBackdrop(ctx, pattern, watermark, flipX(314), 300);

  /* الملصقات الكبيرة */
  if (earned.length) {
    const [r, ...spots] = CLUSTERS[earned.length];
    earned.forEach((item, i) => drawSticker(ctx, item.art, flipX(spots[i][0]), spots[i][1], r, [-8, 7, -4, 9][i % 4], METALS[item.tier]));
    const size = Math.max(17, Math.round(r * 0.17));
    earned.forEach((item, i) => {
      const [x, y] = spots[i];
      pill(item.badge.name, x, y + r * 0.8, size, '#fff');
      if (METALS[item.tier]) pill(words.tiers[item.tier], x, y + r * 0.8 + size * 1.7, Math.round(size * 0.86), METALS[item.tier]);
    });
  } else {
    drawEmptySlot(ctx, logo, flipX(314), 290, 170);
    pill(words.cardFirst, 314, 480, 28, '#fff');
  }

  /* صاحب البطاقة */
  const edge = 1140;
  let right = edge;
  if (photo) {
    ctx.fillStyle = foilGradient(ctx, flipX(1072) - 68, 60, flipX(1072) + 68, 196);
    circle(ctx, flipX(1072), 128, 68);
    ctx.fill();
    ctx.fillStyle = '#fff';
    circle(ctx, flipX(1072), 128, 62);
    ctx.fill();
    drawCircle(ctx, photo, flipX(1072), 128, 58);
    right = 984;
  }
  text(name || login, right, 128, { dir: nameDir(name), font: display, size: 66, color: '#ffd02e', max: right - 640, min: 30 });
  text(`@${login}`, right, 168, { size: 26, color: '#dfe6ff', dir: 'ltr', max: right - 640 });

  /* الرصيد */
  const big = text(String(earned.length), edge, 366, { font: display, size: 210 });
  text(words.cardOf(BADGES.length), edge - big - 22, 304, { font: display, size: 62 });
  text(missing.length ? words.cardIn : words.cardFull, edge - big - 22, 350, { size: 30, color: '#dfe6ff' });

  /* الهدف الجاي */
  let banner = '';
  if (goal) {
    banner = goalLine;
  } else if (counted) {
    banner = missing.length ? words.cardTop : words.cardAll;
  }
  if (banner) {
    ctx.fillStyle = '#ffd02e';
    ctx.beginPath();
    ctx.roundRect(flipX(640, 500), 396, 500, 62, 18);
    ctx.fill();
    text(banner, edge - 22, 436, { size: 25, color: '#141b4d', max: 456 });
  }

  /* الخانات الفاضية */
  if (missing.length) {
    const label = text(words.cardMissing, edge, 516, { size: 24, color: '#dfe6ff' });
    missing.forEach((item, i) => drawEmptySlot(ctx, item.art, flipX(edge - label - 46 - i * 58), 508, 24));
  }

  ctx.drawImage(logo, flipX(1096, 46), 546, 46, 46);
  text('badgedex.vercel.app', 1086, 578, { size: 25, dir: 'ltr' });
  text(words.cardNote, 640, 577, { size: 18, color: '#dfe6ff', align: 'left' });

  return toPng(canvas);
}

/* ---------- التفاعل ---------- */
// نحفظ الحالة كدالة، عشان تتترجم لو تغيّرت اللغة وهي ظاهرة.
let status = { text: () => '', isError: false };
function showStatus() {
  $('status').textContent = status.text();
  $('status').classList.toggle('error', status.isError);
}
function setStatus(text, isError = false) {
  status = { text, isError };
  showStatus();
}

// الألبوم القديم ما يبقى تحت رسالة الخطأ.
function fail(text) {
  if (current) {
    current = null;
    flipped.clear();
    render();
  }
  setQuery({ u: '' });
  setStatus(text, true);
}

let busy = false;
async function open(raw, scroll = false) {
  if (busy) return;
  const login = cleanLogin(raw);
  if (!login) {
    fail(() => t.invalid);
    $('user').focus();
    return;
  }
  busy = true;
  $('submit').disabled = true;
  setStatus(() => t.loading);
  try {
    const album = await fetchAlbum(login);
    if (album.user.login !== current?.user.login) flipped.clear();
    current = album;
    $('user').value = current.user.login;
    setQuery({ u: current.user.login });
    const failed = Object.values(current.stats).some((s) => s.failed);
    setStatus(() => (failed ? t.partial : ''), failed);
    render(true);
    if (scroll) $('owner').focus({ preventScroll: true });
    if (scroll) $('owner').scrollIntoView();
  } catch (err) {
    fail(errorText(err));
  } finally {
    busy = false;
    $('submit').disabled = false;
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  open($('user').value, true);
});

cleanWhileTyping($('user'));

$('demo').addEventListener('click', () => {
  $('user').value = 'torvalds';
  open('torvalds', true);
});

document.addEventListener('click', (event) => {
  const node = event.target.closest?.('[data-act="image"]');
  if (node && current) downloadCard(node, `badgedex-${current.user.login}.png`, albumImage, { busy: 'drawing', idle: 'download' });
});

$('share').addEventListener('click', () => copyLink($('share')));

/* ---------- كروت الواجهة ---------- */
const FAN = [
  // [الشارة، الإزاحة، النزول، الميل، الترتيب، المعدن]
  ['yolo', -27, 9, -20, 1, 0],
  ['quickdraw', 27, 9, 20, 1, 0],
  ['pull-shark', -14.5, 2.5, -10, 2, 1],
  ['galaxy', 14.5, 2.5, 10, 2, 2],
  ['starstruck', 0, 0, 0, 3, 3],
];
$('fan').replaceChildren(...FAN.map(([id, x, y, tilt, z, metal], i) => {
  const badge = BADGES.find((b) => b.id === id);
  const card = el('div', 'mini tilt');
  card.dataset.tier = metal;
  const picture = el('div', 'art');
  picture.innerHTML = drawArt(badge.art);
  card.append(picture, el('span', '', badge.name));
  Object.entries({ x: `${x}cqw`, y: `${y}cqw`, tilt: `${tilt}deg`, z, delay: `${0.1 + i * 0.09}s` })
    .forEach(([key, value]) => card.style.setProperty(`--${key}`, value));
  return card;
}));

view.render = () => { showStatus(); render(); };
applyLang();
const shared = new URLSearchParams(location.search).get('u');
if (shared) {
  $('user').value = stripLink(shared);
  open(shared);
}
