'use strict';

const API = 'https://api.github.com';
const CACHE_MINUTES = 10;
const QUICKDRAW_MS = 5 * 60 * 1000;

/* ---------- الرسومات ---------- */
// رسومات أصلية لهذا المشروع، وليست صور شارات GitHub الرسمية.
// علامة ~ تتبدل برقم فريد، عشان ما تتعارض ألوان الرسومات في نفس الصفحة.
const fade = (id, from, to, x2 = 0, y2 = 1) => `<linearGradient id="${id}~" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const glow = (id, from, to, at = '35%') => `<radialGradient id="${id}~" cx="${at}" cy="30%" r="80%"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>`;
const art = (defs, body) => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs><rect width="100" height="100" fill="url(#bg~)"/>${body}</svg>`;

const starPoint = (i, cx = 50, cy = 51) => {
  const angle = (i * 36 - 90) * Math.PI / 180;
  const radius = i % 2 ? 16.5 : 33.5;
  return `${(cx + radius * Math.cos(angle)).toFixed(1)} ${(cy + radius * Math.sin(angle)).toFixed(1)}`;
};
const starPath = `M${Array.from({ length: 10 }, (_, i) => starPoint(i)).join('L')}z`;
const starShade = Array.from({ length: 5 }, (_, i) => `M50 51L${starPoint(i * 2)}L${starPoint(i * 2 + 1)}z`).join('');
const pips = (matrix, spots, color) => `<g transform="matrix(${matrix})" fill="${color}">${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".105"/>`).join('')}</g>`;

const ART = {
  shark: art(
    fade('bg', '#a5e3ff', '#2f86e8') + fade('fin', '#3a4cae', '#0e1440', 1, 1) + fade('sea', '#2b52d8', '#101b66'),
    '<circle cx="77" cy="25" r="17" fill="#fff" opacity=".25"/><circle cx="77" cy="25" r="10.5" fill="#fff3c4"/><path d="M-4 66q13-9 26 0t26 0 26 0 34 0v40H-4z" fill="#1d62d6"/><path d="M24 76C32 45 46 24 68 15c-5 20 1 41 13 61z" fill="url(#fin~)"/><path d="M24 76C32 45 46 24 68 15 52 31 42 51 39 76z" fill="#7d90ea" opacity=".6"/><path d="M-6 76q12.5-10 25 0t25 0 25 0 25 0 25 0v30H-6z" fill="#fff"/><path d="M-6 82q12.5-10 25 0t25 0 25 0 25 0 25 0v24H-6z" fill="url(#sea~)"/><path d="M8 91q6-4 12 0M66 92q6-4 12 0" stroke="#7fa0ff" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
  ),
  star: art(
    glow('bg', '#a987ff', '#4a22b8', '50%') + fade('gold', '#ffe875', '#ffb01f'),
    `<g fill="#fff" opacity=".13">${Array.from({ length: 10 }, (_, i) => `<path d="M50 51L44-30h12z" transform="rotate(${i * 36} 50 51)"/>`).join('')}</g><path d="${starPath}" fill="#2c1280" stroke="#2c1280" stroke-width="9" stroke-linejoin="round" opacity=".45" transform="translate(2.5 4)"/><path d="${starPath}" fill="url(#gold~)" stroke="url(#gold~)" stroke-width="8" stroke-linejoin="round"/><path d="${starShade}" fill="#e07c00" opacity=".28"/><g fill="#141b4d"><ellipse cx="42.5" cy="48" rx="3.6" ry="4.8"/><ellipse cx="57.5" cy="48" rx="3.6" ry="4.8"/></g><g fill="#fff"><circle cx="43.8" cy="46.3" r="1.4"/><circle cx="58.8" cy="46.3" r="1.4"/></g><path d="M42.5 57q7.5 8 15 0" stroke="#141b4d" stroke-width="3.4" fill="none" stroke-linecap="round"/><g fill="#ff7a59" opacity=".7"><circle cx="36.5" cy="55" r="2.6"/><circle cx="63.5" cy="55" r="2.6"/></g>`,
  ),
  yolo: art(
    glow('bg', '#ffa3cb', '#e8317f') + fade('l', '#ffe3ef', '#f6a8c9') + fade('r', '#f7b3d0', '#d96b9d'),
    `<ellipse cx="51" cy="88" rx="27" ry="5" fill="#8d0f4b" opacity=".4"/><path d="M8 30h13M4 44h11M10 58h7" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".65"/><g transform="rotate(8 50 50)" stroke-width="7" stroke-linejoin="round"><path d="M22 34l28 15v33L22 67z" fill="url(#l~)" stroke="url(#l~)"/><path d="M78 34L50 49v33l28-15z" fill="url(#r~)" stroke="url(#r~)"/><path d="M50 19l28 15-28 15-28-15z" fill="#fff" stroke="#fff"/>${pips('28 15 -28 15 50 19', [[0.22, 0.22], [0.78, 0.22], [0.5, 0.5], [0.22, 0.78], [0.78, 0.78]], '#141b4d')}${pips('28 15 0 33 22 34', [[0.22, 0.22], [0.5, 0.5], [0.78, 0.78]], '#141b4d')}${pips('28 -15 0 33 50 49', [[0.28, 0.72], [0.72, 0.28]], '#141b4d')}</g>`,
  ),
  quick: art(
    glow('bg', '#fff07a', '#ff9417') + fade('bolt', '#2c3aa6', '#0e1440'),
    '<path d="M-2 26h27M-2 41h15M-2 74h20M80 24h24M88 60h16M74 78h30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/><g transform="translate(6 6) scale(.88)"><path d="M60 9L24 56h20l-8 36 39-51H54z" fill="#b85a00" opacity=".35" transform="translate(3 4)"/><path d="M60 9L24 56h20l-8 36 39-51H54z" fill="url(#bolt~)" stroke="url(#bolt~)" stroke-width="5" stroke-linejoin="round"/><path d="M59 12L26 55.5h18.5z" fill="#8093ff" opacity=".6"/></g>',
  ),
  pair: art(
    glow('bg', '#8ff5d8', '#0f9a7c', '50%') + fade('a', '#ffffff', '#cfe0ff') + fade('b', '#33429f', '#0e1440') + fade('lid', '#f3f6ff', '#b9c6f2'),
    '<path d="M4 104c-2-66 52-68 52 0z" fill="url(#a~)"/><circle cx="31" cy="38" r="14.5" fill="url(#a~)"/><path d="M44 104c0-68 54-66 52 0z" fill="url(#b~)"/><circle cx="69" cy="38" r="14.5" fill="url(#b~)"/><g fill="#141b4d"><circle cx="31" cy="39" r="1.9"/><circle cx="39" cy="39" r="1.9"/></g><path d="M32.5 44q3 2.8 6 0" stroke="#141b4d" stroke-width="1.9" fill="none" stroke-linecap="round"/><g fill="#fff"><circle cx="61" cy="39" r="1.9"/><circle cx="69" cy="39" r="1.9"/></g><path d="M61.5 44q3 2.8 6 0" stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round"/><rect x="28" y="62" width="44" height="27" rx="3.5" fill="url(#lid~)"/><path d="M50 68.5l2.1 4.4 4.8.6-3.5 3.3.9 4.8-4.3-2.4-4.3 2.4.9-4.8-3.5-3.3 4.8-.6z" fill="#ffb01f"/><path d="M20 89h60l-3 6H23z" fill="#8797d6"/><path d="M50 10v7M39 13l3 6M61 13l-3 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ),
  galaxy: art(
    glow('bg', '#4b2a9c', '#0a0f38', '70%') + glow('p', '#fff0a0', '#ff8a2b') + fade('ring', '#ff9fd0', '#c84dff', 1, 0),
    '<ellipse cx="22" cy="78" rx="34" ry="20" fill="#2f7bff" opacity=".25"/><ellipse cx="82" cy="20" rx="26" ry="16" fill="#ff5fa2" opacity=".25"/><g fill="#fff"><circle cx="18" cy="24" r="1.8"/><circle cx="36" cy="13" r="1.2"/><circle cx="87" cy="66" r="1.5"/><circle cx="66" cy="89" r="1.9"/><circle cx="28" cy="87" r="1.3"/><circle cx="10" cy="54" r="1.2"/><path d="M80 24l1.5 5.5L87 31l-5.5 1.5L80 38l-1.5-5.5L73 31l5.5-1.5zM16 68l1 3.5 3.5 1-3.5 1-1 3.5-1-3.5-3.5-1 3.5-1z"/></g><g transform="rotate(-20 50 50)"><path d="M8 50a42 13 0 0 1 84 0" fill="none" stroke="url(#ring~)" stroke-width="6" opacity=".75"/><circle cx="50" cy="50" r="23" fill="url(#p~)"/><path d="M28.5 42q21 7 43 0M29 59q21 6 42 0" stroke="#e8641b" stroke-width="3" fill="none" opacity=".45"/><circle cx="41" cy="37" r="3.5" fill="#fff" opacity=".6"/><path d="M8 50a42 13 0 0 0 84 0" fill="none" stroke="url(#ring~)" stroke-width="6" stroke-linecap="round"/><path d="M14 54a38 10 0 0 0 72 0" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6"/></g>',
  ),
  heart: art(
    glow('bg', '#ffc58a', '#f0483f') + fade('h', '#ffffff', '#ffc2d3'),
    '<g fill="#fff" opacity=".45"><path d="M17 30c-7-5-5-11-1-11 2 0 3 1 3.5 2.5C20 20 21 19 23 19c4 0 5 6-6 11zM84 84c-7-5-5-11-1-11 2 0 3 1 3.5 2.5C87 74 88 73 90 73c4 0 5 6-6 11z"/></g><path d="M50 84C12 58 17 26 37 26c7 0 11.5 5 13 10 1.5-5 6-10 13-10 20 0 25 32-13 58z" fill="#8f1330" opacity=".35" transform="translate(2.5 4)"/><path d="M50 82C12 56 17 24 37 24c7 0 11.5 5 13 10 1.5-5 6-10 13-10 20 0 25 32-13 58z" fill="url(#h~)"/><path d="M50 82C88 56 83 24 63 24c14 10 11 36-13 58z" fill="#ff7fa3" opacity=".45"/><path d="M29 47c-1-8 2-13 7-14" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M50 11v7M35 14l3 6M65 14l-3 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ),
};
let artCount = 0;
const drawArt = (id) => ART[id].replaceAll('~', `-${artCount += 1}`);

const BADGES = [
  { id: 'pull-shark', name: 'Pull Shark', art: 'shark', tiers: [2, 16, 128, 1024], unit: 'pr' },
  { id: 'starstruck', name: 'Starstruck', art: 'star', tiers: [16, 128, 512, 4096], unit: 'star' },
  { id: 'yolo', name: 'YOLO', art: 'yolo' },
  { id: 'quickdraw', name: 'Quickdraw', art: 'quick' },
  { id: 'pair', name: 'Pair Extraordinaire', art: 'pair' },
  { id: 'galaxy', name: 'Galaxy Brain', art: 'galaxy' },
  { id: 'sponsor', name: 'Public Sponsor', art: 'heart' },
];

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const icon = (name) => {
  const span = el('span', 'ico');
  span.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  return span.firstChild;
};
const num = (n) => n.toLocaleString('en-US');

/* ---------- اللغة ---------- */
let lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
let t = TEXT[lang];

// الصيغة الصحيحة للعدد: "نجمة واحدة" و"نجمتان" و"5 نجوم" و"15 نجمة"
function amount(n, unit) {
  const forms = t.units[unit];
  const form = n === 0 ? 'zero' : new Intl.PluralRules(lang).select(n);
  return (forms[form] || forms.other).replace('#', num(n));
}

/* ---------- التخزين ---------- */
// التخزين ممكن يكون مقفول في المتصفح، والموقع لازم يشتغل بدونه.
function load(store, key) {
  try { return JSON.parse(window[store].getItem(key)); } catch { return null; }
}
function save(store, key, value) {
  try { window[store].setItem(key, JSON.stringify(value)); } catch { /* تجاهل */ }
}

/* ---------- GitHub API ---------- */
class ApiError extends Error {
  constructor(status, reset) { super(`GitHub API ${status}`); this.status = status; this.reset = reset; }
}

async function get(path) {
  const res = await fetch(API + path, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new ApiError(res.status, Number(res.headers.get('X-RateLimit-Reset')) || 0);
  return res.json();
}
const search = (kind, query, params = '&per_page=1') => get(`/search/${kind}?q=${encodeURIComponent(query)}${params}`);

async function fetchAlbum(login) {
  const key = `album:${login.toLowerCase()}`;
  const cached = load('sessionStorage', key);
  if (cached && Date.now() - cached.at < CACHE_MINUTES * 60000) return cached;

  const user = await get(`/users/${encodeURIComponent(login)}`);
  if (user.type !== 'User') throw new ApiError('not-user');
  const name = user.login;

  const jobs = {
    'pull-shark': search('issues', `author:${name} type:pr is:merged is:public`)
      .then((r) => ({ count: r.total_count })),
    starstruck: search('repositories', `user:${name}`, '&sort=stars&order=desc&per_page=1')
      .then((r) => ({ count: r.items[0]?.stargazers_count ?? 0, repo: r.items[0]?.name })),
    yolo: search('issues', `author:${name} user:${name} type:pr is:merged review:none is:public`)
      .then((r) => ({ found: r.total_count > 0 })),
    quickdraw: search('issues', `author:${name} is:closed is:public`, '&sort=created&order=desc&per_page=100')
      .then((r) => ({
        found: r.items.some((i) => new Date(i.closed_at) - new Date(i.created_at) <= QUICKDRAW_MS),
        partial: r.total_count > r.items.length,
      })),
  };

  const ids = Object.keys(jobs);
  const settled = await Promise.allSettled(Object.values(jobs));
  const stats = {};
  settled.forEach((s, i) => { stats[ids[i]] = s.status === 'fulfilled' ? s.value : { failed: true }; });

  const album = { at: Date.now(), user: { login: name, name: user.name?.trim(), avatar: user.avatar_url }, stats };
  if (settled.every((s) => s.status === 'fulfilled')) save('sessionStorage', key, album);
  return album;
}

/* ---------- العرض ---------- */
let current = null;
const marksKey = () => `marks:${current.user.login.toLowerCase()}`;
const marks = () => (current && load('localStorage', marksKey())) || {};

function isEarned(badge) {
  const stat = current?.stats[badge.id];
  if (badge.tiers) return Boolean(stat && stat.count >= badge.tiers[0]);
  return Boolean(stat?.found || marks()[badge.id]);
}

// 0 أساسي، 1 برونزي، 2 فضي، 3 ذهبي
function tierOf(badge) {
  const count = current?.stats[badge.id]?.count ?? 0;
  return badge.tiers ? Math.max(0, badge.tiers.filter((goal) => count >= goal).length - 1) : 0;
}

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

function button(className, iconName, label) {
  const node = el('button', className);
  node.type = 'button';
  node.append(icon(iconName), el('span', '', label));
  return node;
}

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
  back.inert = true;
  const turn = (open) => {
    li.classList.toggle('flipped', open);
    front.inert = open;
    back.inert = !open;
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
  document.body.classList.toggle('has-album', Boolean(current));
  if (!current) return;
  const { login, name, avatar } = current.user;
  $('avatar').src = avatar;
  $('name').textContent = name || login;
  $('name').href = `https://github.com/${login}`;
  $('login').textContent = `@${login}`;
  renderSummary();
}

/* ---------- صورة الألبوم ---------- */
const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

// الـ SVG كصورة مستقلة يحتاج xmlns ومقاس صريح، وإلا ما يرسمه Firefox.
const loadArt = (id) => loadImage(`data:image/svg+xml,${encodeURIComponent(
  drawArt(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '),
)}`);

const CARD = { w: 1200, h: 630, scale: 2 };
const FOIL = ['#ff5fa2', '#ffe45c', '#5cf2c2', '#59b6ff', '#b184ff', '#ff5fa2'];
const METALS = [null, '#e59a5c', '#d5deee', '#ffd02e'];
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

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };

function foilGradient(ctx, x0, y0, x1, y1, repeat = 1) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  const steps = (FOIL.length - 1) * repeat;
  for (let i = 0; i <= steps; i += 1) gradient.addColorStop(i / steps, FOIL[i % (FOIL.length - 1)]);
  return gradient;
}

function drawCircle(ctx, img, x, y, r) {
  ctx.save();
  circle(ctx, x, y, r);
  ctx.clip();
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function drawSticker(ctx, img, x, y, r, tilt, metal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.shadowColor = 'rgb(8 13 58 / .55)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = metal || '#fff';
  circle(ctx, 0, 0, r);
  ctx.fill();
  ctx.restore();
  if (metal) {
    ctx.fillStyle = '#fff';
    circle(ctx, 0, 0, r * 0.94);
    ctx.fill();
  }
  const inner = r * (metal ? 0.87 : 0.9);
  ctx.rotate(tilt * Math.PI / 180);
  drawCircle(ctx, img, 0, 0, inner);
  // لمعة الهولوغرام
  circle(ctx, 0, 0, inner);
  ctx.clip();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = foilGradient(ctx, -r, -r, r, r, 2);
  ctx.fillRect(-r, -r, r * 2, r * 2);
  const shine = ctx.createRadialGradient(-r * 0.4, -r * 0.5, 0, -r * 0.4, -r * 0.5, r * 1.1);
  shine.addColorStop(0, 'rgb(255 255 255 / .95)');
  shine.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shine;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

function drawEmptySlot(ctx, img, x, y, r) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  drawCircle(ctx, img, x, y, r * 0.84);
  ctx.globalAlpha = 0.75;
  ctx.setLineDash([r * 0.2, r * 0.15]);
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.strokeStyle = '#fff';
  circle(ctx, x, y, r);
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, pattern, watermark, cx, cy) {
  const { w, h } = CARD;
  ctx.fillStyle = foilGradient(ctx, 0, 0, w, h, 2);
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 30);
  ctx.clip();

  const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, 900);
  base.addColorStop(0, '#4a68f5');
  base.addColorStop(0.45, '#2740c4');
  base.addColorStop(1, '#121c66');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let x = 0; x < w; x += 210) for (let y = 0; y < h; y += 210) ctx.drawImage(pattern, x, y, 210, 210);
  ctx.globalAlpha = 0.1;
  ctx.drawImage(watermark, cx < w / 2 ? 640 : -80, -20, 640, 640);
  ctx.restore();

  const light = ctx.createRadialGradient(cx, cy, 60, cx, cy, 620);
  light.addColorStop(0, 'rgb(255 255 255 / .2)');
  light.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = light;
  const rays = 18;
  for (let i = 0; i < rays; i += 1) {
    const angle = (i / rays) * Math.PI * 2 + 0.08;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 900, angle, angle + Math.PI / rays);
    ctx.fill();
  }
}

async function albumImage() {
  const { login, name, avatar } = current.user;
  // نثبّت الحالة قبل التحميل، عشان ما تتغير لو انفتح ألبوم ثاني.
  const words = t;
  const goal = closestGoal();
  const goalLine = goal ? goalText(goal, 'cardGoal') : '';
  // البطاقة الإنجليزية معكوسة: النص يسار والملصقات يمين.
  const ltr = lang === 'en';
  const flipX = (x, width = 0) => (ltr ? CARD.w - x - width : x);
  const flipped = { left: 'right', right: 'left', center: 'center' };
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
    document.fonts.load('80px Lalezar', 'Badgedex').catch(() => null),
    document.fonts.load('80px Lalezar', 'ملصوق').catch(() => null),
    document.fonts.load('600 40px "Readex Pro"', 'Aa').catch(() => null),
    document.fonts.load('600 40px "Readex Pro"', 'ملصوق').catch(() => null),
  ]);
  items.forEach((item, i) => { item.art = arts[i]; });
  const earned = items.filter((item) => item.earned);
  const missing = items.filter((item) => !item.earned);

  const canvas = document.createElement('canvas');
  canvas.width = CARD.w * CARD.scale;
  canvas.height = CARD.h * CARD.scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(CARD.scale, CARD.scale);
  const body = (size) => `600 ${size}px "Readex Pro", Tahoma, sans-serif`;
  const display = (size) => `400 ${size}px Lalezar, Tahoma, sans-serif`;
  // يصغّر الخط لين يدخل النص في المساحة، وإذا ما كفى يقصّه، ويرجّع عرضه.
  const text = (value, x, y, { font = body, size, color = '#fff', align = 'right', dir = ltr ? 'ltr' : 'rtl', max = Infinity, min = 18 }) => {
    let fit = size;
    ctx.font = font(fit);
    while (fit > min && ctx.measureText(value).width > max) { fit -= 1; ctx.font = font(fit); }
    let shown = value;
    for (let chars = [...value]; chars.length > 1 && ctx.measureText(shown).width > max;) {
      chars.pop();
      shown = `${chars.join('').trimEnd()}...`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = ltr ? flipped[align] : align;
    ctx.direction = dir;
    ctx.fillText(shown, flipX(x), y);
    return ctx.measureText(shown).width;
  };
  const pill = (value, x, y, size, fill) => {
    ctx.font = body(size);
    const width = ctx.measureText(value).width + size * 1.3;
    const height = size * 1.75;
    ctx.save();
    ctx.shadowColor = 'rgb(8 13 58 / .4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(flipX(x - width / 2, width), y - height / 2, width, height, height / 2);
    ctx.fill();
    ctx.restore();
    text(value, x, y + size * 0.35, { size, color: '#141b4d', align: 'center', dir: /[a-z]/i.test(value) ? 'ltr' : 'rtl' });
  };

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
  text(name || login, right, 128, { dir: /[\u0590-\u08ff]/.test(name || '') ? 'rtl' : 'ltr', font: display, size: 66, color: '#ffd02e', max: right - 640, min: 30 });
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

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png');
  });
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

function errorText(err) {
  if (err.status === 404) return () => t.missing;
  if (err.status === 'not-user') return () => t.notUser;
  if (err.status === 403 || err.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.reset * 1000 - Date.now()) / 60000));
    return () => t.limited(minutes);
  }
  if (err instanceof ApiError) return () => t.down;
  return () => t.offline;
}

// يقبل الاسم لحاله، أو ‎@name، أو رابط البروفايل كامل.
function cleanLogin(raw) {
  const login = raw.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  return /^[a-z\d][a-z\d_-]{0,38}$/i.test(login) ? login : '';
}

function setQuery(changes) {
  const url = new URL(location.href);
  Object.entries(changes).forEach(([key, value]) => url.searchParams.set(key, value));
  try { history.replaceState(null, '', url); } catch { /* تجاهل */ }
}

let busy = false;
async function open(raw, scroll = false) {
  if (busy) return;
  const login = cleanLogin(raw);
  if (!login) {
    setStatus(() => t.invalid, true);
    $('user').focus();
    return;
  }
  busy = true;
  $('submit').disabled = true;
  setStatus(() => t.loading);
  try {
    current = await fetchAlbum(login);
    $('user').value = current.user.login;
    setQuery({ u: current.user.login });
    const failed = Object.values(current.stats).some((s) => s.failed);
    setStatus(() => (failed ? t.partial : ''), failed);
    render(true);
    if (scroll) $('owner').focus({ preventScroll: true });
    if (scroll) $('owner').scrollIntoView();
  } catch (err) {
    setStatus(errorText(err), true);
  } finally {
    busy = false;
    $('submit').disabled = false;
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  open($('user').value, true);
});

$('demo').addEventListener('click', () => {
  $('user').value = 'torvalds';
  open('torvalds', true);
});

// يغيّر نص الزر مؤقتًا، ويرجّعه بلغة الصفحة وقتها.
function flash(node, key, back) {
  const label = node.querySelector('span');
  label.textContent = t[key];
  clearTimeout(node.timer);
  if (back) node.timer = setTimeout(() => { label.textContent = t[back]; }, 2500);
}

document.addEventListener('click', async (event) => {
  const node = event.target.closest?.('[data-act="image"]');
  if (!node || !current) return;
  const file = `badgedex-${current.user.login}.png`;
  node.disabled = true;
  flash(node, 'drawing');
  try {
    const link = el('a');
    link.href = URL.createObjectURL(await albumImage());
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    flash(node, 'downloaded', 'download');
  } catch {
    flash(node, 'drawFailed', 'download');
  }
  node.disabled = false;
});

$('share').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    flash($('share'), 'copied', 'copy');
  } catch {
    flash($('share'), 'copyFailed', 'copy');
  }
});

/* ---------- تبديل اللغة ---------- */
function applyLang() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t.pageTitle;
  document.querySelector('meta[name="description"]').content = t.pageAbout;
  document.querySelectorAll('[data-t]').forEach((node) => { node.textContent = t[node.dataset.t]; });
  document.querySelectorAll('[data-t-label]').forEach((node) => node.setAttribute('aria-label', t[node.dataset.tLabel]));
  // الزر يعرض اللغة الثانية بلغتها.
  const other = lang === 'ar' ? 'en' : 'ar';
  $('lang').lang = other;
  $('lang').querySelector('span').textContent = other === 'en' ? 'English' : 'العربية';
  showStatus();
  render();
  root.classList.remove('translating');
}

$('lang').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  t = TEXT[lang];
  try { localStorage.setItem('lang', lang); } catch { /* تجاهل */ }
  if (new URLSearchParams(location.search).has('lang')) setQuery({ lang });
  applyLang();
});

/* ---------- كروت الواجهة ولمعتها ---------- */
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

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let lit = null;
function dim() {
  if (!lit) return;
  lit.classList.remove('live');
  ['--mx', '--my', '--rx', '--ry'].forEach((key) => lit.style.removeProperty(key));
  lit = null;
}
document.addEventListener('pointermove', (event) => {
  const card = event.target.closest?.('.tilt');
  if (card !== lit) dim();
  if (!card || calm.matches || event.pointerType === 'touch') return;
  lit = card;
  const box = card.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
  card.classList.add('live');
  card.style.setProperty('--mx', `${x * 100}%`);
  card.style.setProperty('--my', `${y * 100}%`);
  card.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
  card.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
});
document.addEventListener('pointerleave', dim);
document.addEventListener('pointercancel', dim);

applyLang();
const shared = new URLSearchParams(location.search).get('u');
if (shared) {
  $('user').value = shared;
  open(shared);
}
