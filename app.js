'use strict';

const API = 'https://api.github.com';
const CACHE_MINUTES = 10;
const QUICKDRAW_MS = 5 * 60 * 1000;
const TIER_NAMES = ['أساسية', 'برونزي', 'فضي', 'ذهبي'];

// رسومات أصلية لهذا المشروع، وليست صور شارات GitHub الرسمية.
const art = (bg, body) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${body}</svg>`;
const ART = {
  shark: art('#58b8f5', '<path d="M27 70C33 42 47 24 66 18c-4 18 0 36 11 52z" fill="#141b4d"/><path d="M0 68q12.500-10 25 0t25 0 25 0 25 0v32H0z" fill="#fff"/><path d="M0 81q12.500-10 25 0t25 0 25 0 25 0v19H0z" fill="#2740c4"/>'),
  star: art('#7b4fe0', '<path d="M50 15l10.500 23 25 3-18.500 17 5 25L50 70.500 28 83l5-25-18.500-17 25-3z" fill="#ffd02e"/><circle cx="42" cy="49" r="4" fill="#141b4d"/><circle cx="58" cy="49" r="4" fill="#141b4d"/><path d="M42 58q8 9 16 0" stroke="#141b4d" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  yolo: art('#ff6fa3', '<g transform="rotate(-14 50 50)"><rect x="25" y="25" width="50" height="50" rx="11" fill="#fff"/><g fill="#141b4d"><circle cx="38" cy="38" r="5"/><circle cx="62" cy="38" r="5"/><circle cx="50" cy="50" r="5"/><circle cx="38" cy="62" r="5"/><circle cx="62" cy="62" r="5"/></g></g>'),
  quick: art('#ffd02e', '<path d="M57 13L27 55h19l-6 33 33-45H53z" fill="#141b4d"/>'),
  pair: art('#2fc6a0', '<circle cx="35" cy="40" r="13" fill="#fff"/><circle cx="65" cy="40" r="13" fill="#141b4d"/><path d="M12 84c0-34 46-34 46 0z" fill="#fff"/><path d="M42 84c0-34 46-34 46 0z" fill="#141b4d"/>'),
  galaxy: art('#141b4d', '<ellipse cx="50" cy="50" rx="39" ry="13" fill="none" stroke="#ff6fa3" stroke-width="5" transform="rotate(-24 50 50)"/><circle cx="50" cy="50" r="19" fill="#ffd02e"/><path d="M33 58l34-15" stroke="#ff6fa3" stroke-width="5"/><g fill="#fff"><circle cx="22" cy="27" r="3"/><circle cx="77" cy="75" r="3"/><circle cx="72" cy="17" r="2"/><circle cx="30" cy="80" r="2"/></g>'),
  heart: art('#ff8a5c', '<path d="M50 80C16 56 20 28 38 28c7 0 11 5 12 9 1-4 5-9 12-9 18 0 22 28-12 52z" fill="#fff"/>'),
};

const BADGES = [
  { id: 'pull-shark', page: 'auto', name: 'Pull Shark', art: 'shark', tiers: [2, 16, 128, 1024], unit: 'PR مدموج',
    need: 'اندمج لك طلبين دمج (PR).',
    how: 'صلّح خطأ أو حسّن التوثيق في مشروع تستخدمه، وافتح PR لصاحبه.' },
  { id: 'starstruck', page: 'auto', name: 'Starstruck', art: 'star', tiers: [16, 128, 512, 4096], unit: 'نجمة',
    need: 'مشروع واحد لك يوصل 16 نجمة.',
    how: 'ركّز على مشروع واحد: صورة في أول الـ README، ورابط تجربة، وبعدها انشره عند ناس يفيدهم. النجوم ما تنجمع من أكثر من مشروع.' },
  { id: 'yolo', page: 'auto', name: 'YOLO', art: 'yolo',
    need: 'دمجت PR لك بدون مراجعة.',
    how: 'افتح PR في مشروع عام لك وادمجه بدون ما تطلب مراجعة.' },
  { id: 'quickdraw', page: 'auto', name: 'Quickdraw', art: 'quick',
    need: 'قفلت issue أو PR خلال 5 دقايق من فتحه.',
    how: 'افتح issue في مشروعك، وإذا انحل بسرعة اقفله قبل 5 دقايق.' },
  { id: 'pair', page: 'manual', name: 'Pair Extraordinaire', art: 'pair',
    need: 'شاركت في كتابة commit داخل PR مدموج.',
    how: 'اشتغل مع شخص ثاني، وأضف في آخر رسالة الـ commit سطر Co-authored-by باسمه وإيميله في GitHub.' },
  { id: 'galaxy', page: 'manual', name: 'Galaxy Brain', art: 'galaxy',
    need: 'انقبلت لك إجابتين في Discussions.',
    how: 'جاوب على أسئلة قسم Q&A في المشاريع اللي تعرف لها. مجتمع GitHub الرسمي ما ينحسب.' },
  { id: 'sponsor', page: 'manual', name: 'Public Sponsor', art: 'heart',
    need: 'دعمت مطور عن طريق GitHub Sponsors.',
    how: 'اختر مطور تستفيد من شغله وخل الدعم عام. هذي الشارة بفلوس.' },
];

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const num = (n) => n.toLocaleString('en-US');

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

  const album = { at: Date.now(), user: { login: name, name: user.name, avatar: user.avatar_url }, stats };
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

function tierBar(badge, count) {
  const bar = el('div', 'tiers');
  bar.setAttribute('aria-hidden', 'true');
  badge.tiers.forEach((goal, i) => {
    const from = i ? badge.tiers[i - 1] : 0;
    const fill = Math.min(1, Math.max(0, (count - from) / (goal - from)));
    const cell = el('span');
    const track = el('i');
    track.style.setProperty('--fill', `${fill * 100}%`);
    cell.append(track, `${TIER_NAMES[i]} ${num(goal)}`);
    bar.append(cell);
  });
  return bar;
}

function resultText(badge) {
  const stat = current?.stats[badge.id];
  if (!stat) return '';
  if (stat.failed) return 'ما قدرنا نحسبها الآن. جرّب بعد دقيقة.';
  if (badge.tiers) {
    const next = badge.tiers.findIndex((goal) => stat.count < goal);
    const have = `عندك ${num(stat.count)} ${badge.unit}`;
    if (next === -1) return `${have}، ووصلت أعلى مستوى.`;
    const target = next === 0 ? 'الشارة' : `ال${TIER_NAMES[next]}`;
    return `${have}، والباقي على ${target}: ${num(badge.tiers[next] - stat.count)}.`;
  }
  if (stat.found) return 'لقينا نشاط يطابق شرطها.';
  return stat.partial ? 'ما لقيناها في آخر 100 عنصر مقفول.' : 'ما لقينا نشاط يطابق شرطها.';
}

function renderSlot(badge, index, animate) {
  const earned = isEarned(badge);
  const stat = current?.stats[badge.id];
  const li = el('li', `slot${earned ? ' earned' : ''}${earned && animate ? ' stick' : ''}`);
  li.style.setProperty('--tilt', `${[-6, 5, -3, 7][index % 4]}deg`);
  li.style.setProperty('--delay', `${index * 0.09}s`);

  const sticker = el('div', 'sticker');
  sticker.innerHTML = ART[badge.art];

  const text = el('div');
  const title = el('h3');
  title.append(el('bdi', '', badge.name));
  text.append(title, el('p', 'need', badge.need));

  const result = resultText(badge);
  if (result) text.append(el('p', 'result', result));
  if (badge.tiers) text.append(tierBar(badge, stat?.count ?? 0));

  // الشارات بدون عدّاد يقدر المستخدم يعلّمها إذا ما اكتشفناها.
  if (!badge.tiers && !stat?.found && (badge.page === 'manual' || current)) {
    const label = el('label', 'mark');
    const box = el('input');
    box.type = 'checkbox';
    box.id = `mark-${badge.id}`;
    box.checked = Boolean(marks()[badge.id]);
    box.disabled = !current;
    box.addEventListener('change', () => {
      save('localStorage', marksKey(), { ...marks(), [badge.id]: box.checked });
      const fresh = renderSlot(badge, index, true);
      fresh.style.setProperty('--delay', '0s');
      li.replaceWith(fresh);
      $(`mark-${badge.id}`).focus();
      renderSummary();
    });
    label.append(box, current ? 'عندي هذي الشارة' : 'افتح ألبومك أول عشان تعلّمها');
    text.append(label);
  }

  const details = el('details');
  details.append(el('summary', '', 'كيف أجيبها'), el('p', '', badge.how));
  text.append(details);

  li.append(sticker, text);
  return li;
}

function summaryText() {
  const count = BADGES.filter(isEarned).length;
  return count === BADGES.length ? 'الألبوم كامل!' : `ملصوق ${count} من ${BADGES.length}`;
}

function renderSummary() {
  $('summary').textContent = summaryText();
}

function render(animate = false) {
  for (const page of ['auto', 'manual']) {
    $(page).replaceChildren(...BADGES.filter((b) => b.page === page).map((b, i) => renderSlot(b, i, animate)));
  }
  $('owner').hidden = !current;
  if (!current) return;
  const { login, name, avatar } = current.user;
  $('avatar').src = avatar;
  $('name').textContent = name || login;
  $('name').href = `https://github.com/${login}`;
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
  ART[id].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '),
)}`);

function drawCircle(ctx, img, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function drawSticker(ctx, img, x, y, r, earned, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  if (earned) {
    ctx.save();
    ctx.shadowColor = 'rgb(20 27 77 / .35)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    ctx.rotate(tilt * Math.PI / 180);
    drawCircle(ctx, img, 0, 0, r - 8);
  } else {
    ctx.setLineDash([9, 7]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a9b6e6';
    ctx.stroke();
    ctx.globalAlpha = 0.16;
    drawCircle(ctx, img, 0, 0, r - 9);
  }
  ctx.restore();
}

async function albumImage() {
  const { login, name, avatar } = current.user;
  // نثبّت الحالة قبل التحميل، عشان ما تتغير لو انفتح ألبوم ثاني.
  const summary = summaryText();
  const earned = BADGES.map(isEarned);
  const [photo, ...arts] = await Promise.all([
    loadImage(avatar).catch(() => null),
    ...BADGES.map((b) => loadArt(b.art)),
    document.fonts.load('80px Lalezar', 'Badgedex').catch(() => null),
    document.fonts.load('600 40px "Readex Pro"', 'ملصوق Aa').catch(() => null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  const body = '"Readex Pro", Tahoma, sans-serif';
  const text = (value, x, y, font, color, align, dir = 'rtl', maxWidth) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.direction = dir;
    ctx.fillText(value, x, y, maxWidth);
  };

  ctx.fillStyle = '#2740c4';
  ctx.fillRect(0, 0, 1200, 630);

  let right = 1140;
  if (photo) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(1080, 118, 60, 0, Math.PI * 2);
    ctx.fill();
    drawCircle(ctx, photo, 1080, 118, 55);
    right = 996;
  }
  text(name || login, right, 110, `600 42px ${body}`, '#fff', 'right', 'rtl', right - 480);
  text(summary, right, 164, `400 32px ${body}`, '#fff', 'right');
  text('Badgedex', 60, 140, '80px Lalezar, Tahoma, sans-serif', '#ffd02e', 'left', 'ltr');

  ctx.fillStyle = '#edf2ff';
  ctx.beginPath();
  ctx.roundRect(40, 222, 1120, 316, 20);
  ctx.fill();

  const step = 1080 / BADGES.length;
  BADGES.forEach((badge, i) => {
    const x = 1140 - step * (i + 0.5);
    drawSticker(ctx, arts[i], x, 350, 66, earned[i], [-6, 5, -3, 7][i % 4]);
    badge.name.split(' ').forEach((word, line) => {
      text(word, x, 458 + line * 28, `600 21px ${body}`, earned[i] ? '#141b4d' : '#6d76a8', 'center', 'ltr');
    });
  });

  text('badgedex.vercel.app', 60, 594, `600 26px ${body}`, '#fff', 'left', 'ltr');
  text('نتائج تقديرية من النشاط العام', 1140, 592, `400 22px ${body}`, '#dfe6ff', 'right');

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), 'image/png');
  });
}

/* ---------- التفاعل ---------- */
function setStatus(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

function errorText(err) {
  if (err.status === 404) return 'ما فيه حساب بهذا الاسم. تأكد من كتابته.';
  if (err.status === 'not-user') return 'هذا حساب منظمة، والشارات للأشخاص فقط.';
  if (err.status === 403 || err.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.reset * 1000 - Date.now()) / 60000));
    return `وصلت حد الطلبات المجاني من GitHub. جرّب بعد ${minutes} دقيقة.`;
  }
  if (err instanceof ApiError) return 'خدمة GitHub ما ردّت. جرّب بعد شوي.';
  return 'ما قدرنا نوصل لـ GitHub. تأكد من اتصالك وجرّب مرة ثانية.';
}

// يقبل الاسم لحاله، أو ‎@name، أو رابط البروفايل كامل.
function cleanLogin(raw) {
  const login = raw.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  return /^[a-z\d][a-z\d_-]{0,38}$/i.test(login) ? login : '';
}

let busy = false;
async function open(raw) {
  if (busy) return;
  const login = cleanLogin(raw);
  if (!login) {
    setStatus('اكتب اسم مستخدم صحيح: حروف إنجليزية وأرقام وشرطات.', true);
    $('user').focus();
    return;
  }
  busy = true;
  $('submit').disabled = true;
  setStatus('نفتح الألبوم…');
  try {
    current = await fetchAlbum(login);
    $('user').value = current.user.login;
    try { history.replaceState(null, '', `?u=${encodeURIComponent(current.user.login)}`); } catch { /* تجاهل */ }
    const failed = Object.values(current.stats).some((s) => s.failed);
    setStatus(failed ? 'بعض الشارات ما انحسبت، غالبًا بسبب حد الطلبات. جرّب بعد دقيقة.' : '', failed);
    render(true);
  } catch (err) {
    setStatus(errorText(err), true);
  } finally {
    busy = false;
    $('submit').disabled = false;
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  open($('user').value);
});

$('image').addEventListener('click', async () => {
  const button = $('image');
  const file = `badgedex-${current.user.login}.png`;
  button.disabled = true;
  button.textContent = 'نجهّز الصورة…';
  try {
    const link = el('a');
    link.href = URL.createObjectURL(await albumImage());
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    button.textContent = 'نزلت الصورة';
  } catch {
    button.textContent = 'ما انرسمت الصورة، جرّب مرة ثانية';
  }
  button.disabled = false;
  setTimeout(() => { button.textContent = 'نزّل صورة الألبوم'; }, 2500);
});

$('share').addEventListener('click', async () => {
  const button = $('share');
  try {
    await navigator.clipboard.writeText(location.href);
    button.textContent = 'انتسخ الرابط';
  } catch {
    button.textContent = 'انسخه من شريط العنوان';
  }
  setTimeout(() => { button.textContent = 'انسخ رابط الألبوم'; }, 2500);
});

render();
const shared = new URLSearchParams(location.search).get('u');
if (shared) {
  $('user').value = shared;
  open(shared);
}
