'use strict';

/* ---------- الحالة ---------- */
// كل جهة مستقلة: ألبومها أو خطؤها أو أنها لسه تنتظر.
const sides = {
  a: { album: null, error: null, loading: false },
  b: { album: null, error: null, loading: false },
};
const KEYS = ['a', 'b'];

// نقارن بالشارات اللي نحسبها من النشاط العام فقط، عشان تطلع نفس النتيجة لأي شخص يفتح الرابط.
const COUNTED = BADGES.filter((badge) => ['pull-shark', 'starstruck', 'yolo', 'quickdraw'].includes(badge.id));
const hasBadge = (stats, badge) => (badge.tiers ? stats[badge.id].count >= badge.tiers[0] : Boolean(stats[badge.id].found));
const countOf = (id) => ({ stats }) => (stats[id].failed ? null : stats[id].count);

// القيمة null تعني إن GitHub ما جاوب على هذا الرقم، فما يدخل في المقارنة.
const METRICS = [
  { icon: 'album', label: 'cmpBadges', show: (n) => t.outOf(n, COUNTED.length),
    value: ({ stats }) => (COUNTED.some((b) => stats[b.id].failed) ? null : COUNTED.filter((b) => hasBadge(stats, b)).length) },
  { icon: 'merge', label: 'statPrs', show: num, value: countOf('pull-shark') },
  { icon: 'star', label: 'statStars', show: num, value: countOf('starstruck') },
  { icon: 'user', label: 'cmpFollowers', show: num, value: ({ user }) => user.followers },
  { icon: 'code', label: 'cmpRepos', show: num, value: ({ user }) => user.repos },
];

const ready = () => KEYS.every((key) => sides[key].album);

// لكل رقم: القيمتين، ومين الأعلى، أو لا أحد عند التعادل.
function rows() {
  return METRICS.map((metric) => {
    const [a, b] = KEYS.map((key) => (sides[key].album ? metric.value(sides[key].album) : null));
    const lead = a === null || b === null || a === b ? null : a > b ? 'a' : 'b';
    return { metric, a, b, lead };
  });
}

const nameOf = (key) => sides[key].album.user.name || sides[key].album.user.login;

function verdictText(list) {
  const [a, b] = KEYS.map((key) => list.filter((row) => row.lead === key).length);
  if (a === b) return a ? t.cmpTie(a) : t.cmpEven;
  return t.cmpLead(`\u2068${nameOf(a > b ? 'a' : 'b')}\u2069`, Math.max(a, b), Math.min(a, b));
}

/* ---------- العرض ---------- */
function renderMetric({ metric, lead, ...values }, key) {
  const value = values[key];
  const li = el('li', lead === key ? 'best' : '');
  const label = el('span', 'label');
  label.append(icon(metric.icon), el('span', '', t[metric.label]));
  const data = el('span', 'value');
  if (lead === key) data.append(icon('crown'), el('span', 'sr', `${t.cmpHighest} `));
  data.append(el('b', '', value === null ? '–' : metric.show(value)));
  li.append(label, data);
  // الشريط يقارن بين الاثنين، فما له معنى إلا لو ظهر الحسابان.
  if (ready()) {
    const bar = el('i');
    const top = Math.max(values.a ?? 0, values.b ?? 0);
    bar.style.setProperty('--fill', `${value && top ? Math.max(3, (value / top) * 100) : 0}%`);
    li.append(bar);
  }
  return li;
}

function renderBadge(badge, { stats }) {
  const earned = !stats[badge.id].failed && hasBadge(stats, badge);
  const tier = earned ? tierFor(badge, stats[badge.id].count) : 0;
  const li = el('li', earned ? 'earned tilt' : 'missing');
  li.dataset.tier = tier;
  const picture = el('div', 'art');
  picture.innerHTML = drawArt(badge.art);
  li.append(picture, el('bdi', '', badge.name));
  const note = earned ? badge.tiers && t.tiers[tier] : stats[badge.id].failed ? '–' : t.cmpMissing;
  if (note) li.append(el('small', '', note));
  return li;
}

function renderSide(key, list) {
  const { album, loading, error } = sides[key];
  const box = $(`side-${key}`);
  box.classList.toggle('empty', !album);
  box.setAttribute('aria-busy', String(loading));
  if (!album) {
    const text = loading ? t.cmpLoading : error ? t.cmpFix : t[key === 'a' ? 'cmpFirst' : 'cmpSecond'];
    const mark = el('span', 'medal');
    mark.append(icon(loading ? 'target' : 'user'));
    box.replaceChildren(mark, el('p', '', text));
    return;
  }
  const { login, avatar } = album.user;
  const header = el('header');
  const photo = el('img');
  Object.assign(photo, { src: avatar, alt: '', width: 88, height: 88 });
  const who = el('div', 'who');
  const title = el('h2');
  const link = el('a', '', nameOf(key));
  Object.assign(link, { href: `https://github.com/${login}`, target: '_blank', rel: 'noopener', dir: 'auto' });
  title.append(link);
  const handle = el('p', '', `@${login}`);
  handle.dir = 'ltr';
  who.append(title, handle);
  header.append(photo, who);

  const metrics = el('ul', 'metrics');
  metrics.append(...list.map((row) => renderMetric(row, key)));
  const deck = el('ul', 'deck');
  deck.append(...COUNTED.map((badge) => renderBadge(badge, album)));
  const more = el('a', 'more');
  more.href = `/?u=${encodeURIComponent(login)}`;
  more.append(icon('album'), el('span', '', t.cmpAlbum));
  box.replaceChildren(header, metrics, deck, more);
}

function renderErrors() {
  KEYS.forEach((key) => {
    const { error } = sides[key];
    $(`${key}-error`).textContent = error ? error() : '';
    $(key).setAttribute('aria-invalid', String(Boolean(error)));
  });
}

function render() {
  dim();
  const list = rows();
  KEYS.forEach((key) => renderSide(key, list));
  renderErrors();
  $('verdict').hidden = !ready();
  if (!ready()) return;
  $('verdict-text').textContent = verdictText(list);
  // نقولها بوضوح لو فيه رقم ما انحسب.
  $('verdict-note').textContent = list.some((row) => row.a === null || row.b === null) ? t.partial : t.cmpNote;
}

/* ---------- صورة المقارنة ---------- */
async function compareImage() {
  // نثبّت الحالة قبل التحميل، عشان ما تتغير لو بدأت مقارنة ثانية.
  const words = t;
  const list = rows().map((row) => ({
    ...row,
    label: t[row.metric.label],
    shown: KEYS.map((key) => (row[key] === null ? '–' : row.metric.show(row[key]))),
  }));
  const verdict = verdictText(list);
  const people = KEYS.map((key) => ({ user: sides[key].album.user, stats: sides[key].album.stats, name: nameOf(key) }));

  const [photos, arts, logo, watermark, pattern] = await Promise.all([
    Promise.all(people.map(({ user }) => loadImage(user.avatar).catch(() => null))),
    Promise.all(COUNTED.map((badge) => loadArt(badge.art))),
    loadImage('assets/logo.svg'),
    loadImage('assets/watermark.svg'),
    loadImage('assets/pattern.svg'),
    loadFonts(),
  ]);

  const { canvas, ctx, flipX, text, pill, display } = startCard();
  drawBackdrop(ctx, pattern, watermark, CARD.w / 2, 118);

  people.forEach(({ user, stats, name }, i) => {
    // الحساب الأول في بداية السطر، والثاني في نهايته.
    const mirror = (x) => (i ? CARD.w - x : x);
    const align = i ? 'left' : 'right';
    const x = flipX(mirror(1078));
    let start = 1140;
    if (photos[i]) {
      ctx.fillStyle = foilGradient(ctx, x - 62, 56, x + 62, 180);
      circle(ctx, x, 118, 62);
      ctx.fill();
      ctx.fillStyle = '#fff';
      circle(ctx, x, 118, 56);
      ctx.fill();
      drawCircle(ctx, photos[i], x, 118, 52);
      start = 998;
    }
    const max = start - 670;
    text(name, mirror(start), 120, { font: display, size: 52, color: '#ffd02e', align, dir: nameDir(name), max, min: 28 });
    text(`@${user.login}`, mirror(start), 156, { size: 22, color: '#dfe6ff', align, dir: 'ltr', max, min: 16 });

    COUNTED.forEach((badge, j) => {
      const cx = mirror(j % 2 ? 965 : 1083);
      const cy = j < 2 ? 268 : 402;
      if (stats[badge.id].failed || !hasBadge(stats, badge)) {
        drawEmptySlot(ctx, arts[j], flipX(cx), cy, 48);
        return;
      }
      const tier = tierFor(badge, stats[badge.id].count);
      drawSticker(ctx, arts[j], flipX(cx), cy, 54, [-7, 6, 5, -6][j], METALS[tier]);
      if (METALS[tier]) pill(words.tiers[tier], cx, cy + 50, 16, METALS[tier]);
    });
  });

  ctx.fillStyle = '#ffd02e';
  circle(ctx, CARD.w / 2, 118, 48);
  ctx.fill();
  text('VS', CARD.w / 2, 137, { font: display, size: 54, color: '#141b4d', align: 'center', dir: 'ltr' });

  list.forEach(({ label, shown, lead }, i) => {
    const y = 208 + i * 53;
    ctx.fillStyle = 'rgb(12 19 74 / .55)';
    ctx.beginPath();
    ctx.roundRect(305, y, 590, 45, 14);
    ctx.fill();
    text(label, CARD.w / 2, y + 31, { size: 23, align: 'center', max: 280, min: 16 });
    KEYS.forEach((key, side) => {
      const cx = side ? 378 : 822;
      if (lead === key) {
        ctx.fillStyle = '#ffd02e';
        ctx.beginPath();
        ctx.roundRect(flipX(cx - 67, 134), y + 4, 134, 37, 11);
        ctx.fill();
      }
      text(shown[side], cx, y + 32, { size: 25, color: lead === key ? '#141b4d' : '#fff', align: 'center', max: 122, min: 15 });
    });
  });

  ctx.fillStyle = '#ffd02e';
  ctx.beginPath();
  ctx.roundRect(60, 484, 1080, 58, 18);
  ctx.fill();
  text(verdict, CARD.w / 2, 522, { size: 27, color: '#141b4d', align: 'center', max: 1030 });

  ctx.drawImage(logo, flipX(1096, 46), 553, 46, 46);
  text('badgedex.vercel.app/compare', 1086, 585, { size: 24, dir: 'ltr' });
  text(words.cardNote, 60, 584, { size: 18, color: '#dfe6ff', align: 'left' });
  return toPng(canvas);
}

/* ---------- التفاعل ---------- */
let busy = false;
async function compare(scroll = false) {
  if (busy) return;
  const logins = KEYS.map((key) => cleanLogin($(key).value));
  KEYS.forEach((key, i) => {
    sides[key] = { album: null, error: logins[i] ? null : () => t.invalid, loading: Boolean(logins[i]) };
  });
  // نفس الحساب مرتين: الأول سليم، والثاني يحتاج تغيير.
  if (logins[0] && logins[0].toLowerCase() === logins[1].toLowerCase()) {
    sides.b = { album: null, error: () => t.cmpSame, loading: false };
  }
  busy = true;
  $('submit').disabled = true;
  render();

  await Promise.all(KEYS.map(async (key, i) => {
    if (!sides[key].loading) return;
    try {
      const album = await fetchAlbum(logins[i]);
      $(key).value = album.user.login;
      sides[key] = { album, error: null, loading: false };
    } catch (err) {
      sides[key] = { album: null, error: errorText(err), loading: false };
    }
    render();
  }));

  busy = false;
  $('submit').disabled = false;
  setQuery(Object.fromEntries(KEYS.map((key) => [key, ready() ? sides[key].album.user.login : ''])));
  if (!ready()) {
    $(KEYS.find((key) => sides[key].error)).focus({ preventScroll: !scroll });
  } else if (scroll) {
    $('verdict').focus({ preventScroll: true });
    $('verdict').scrollIntoView();
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  compare(true);
});

KEYS.forEach((key) => {
  cleanWhileTyping($(key));
  // الخطأ يختفي أول ما يبدأ يصححه.
  $(key).addEventListener('input', () => {
    if (!sides[key].error || busy) return;
    sides[key].error = null;
    render();
  });
});

$('demo').addEventListener('click', () => {
  $('a').value = 'torvalds';
  $('b').value = 'gvanrossum';
  compare(true);
});

$('download').addEventListener('click', () => {
  if (!ready()) return;
  const file = `badgedex-${KEYS.map((key) => sides[key].album.user.login).join('-vs-')}.png`;
  downloadCard($('download'), file, compareImage, { busy: 'cmpDrawing', idle: 'cmpDownload' });
});

$('share').addEventListener('click', () => copyLink($('share')));

Object.assign(view, { title: 'cmpPageTitle', about: 'cmpPageAbout', render });
applyLang();
const query = new URLSearchParams(location.search);
KEYS.forEach((key) => { $(key).value = stripLink(query.get(key) || ''); });
if (KEYS.every((key) => $(key).value)) compare();
