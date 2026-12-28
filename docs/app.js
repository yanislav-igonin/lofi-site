import patterns from './patterns.js';
import { Cloth, mix, musicRow, wordMask, drawNeedle } from './fabric.js';
import { newTaste, nextTrack, vote, share } from './votes.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const TRACKS = {
  'lofi-tram': ['Tram', 60], 'lofi-kettle': ['Kettle', 60], 'lounge-late-checkout': ['Late Checkout', 60],
  'jazzhop-corner-club': ['Corner Club', 26], 'jazzhop-slow-ferry': ['Slow Ferry', 26], 'jazzhop-paper-lantern': ['Paper Lantern', 26],
};
const dye = (el = root) => { const s = getComputedStyle(el); return ['--yarn', '--thread', '--cloth', '--extra', '--ink'].map((n) => s.getPropertyValue(n).trim()); };

/* ---------- Player ---------- */
const audio = new Audio();
audio.preload = 'none';
// iOS: keep sounding with the ring switch off. Set before playback, a change on the go may interrupt it.
if (navigator.audioSession) navigator.audioSession.type = 'playback';
let id = 'lofi-tram';
const GENRES = {
  lofi: 'Lo-Fi: чаще всего это новая мелодия, написанная на месте.',
  lounge: 'Lounge: тоже в основном новые мелодии.',
  jazzhop: 'Jazz Hop: настоящие записанные петли, брейки и соло в новых сочетаниях.',
};
const seek = $('#seek'), status = $('#status'), about = () => GENRES[id.split('-')[0]];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function showTime(t = audio.currentTime) {
  const total = TRACKS[id][1];
  $('#time').textContent = `${clock(t)} / ${clock(total)}`;
  seek.value = t;
  seek.style.setProperty('--p', (t / total) * 100 + '%');
  seek.setAttribute('aria-valuetext', `${clock(t)} из ${clock(total)}`);
}
function showState() {
  const on = !audio.paused, title = TRACKS[id][0];
  root.classList.toggle('playing', on);
  $$('[data-toggle]').forEach((b) => b.setAttribute('aria-label', `${on ? 'Пауза' : 'Включить'} ${title}`));
  $$('[data-title]').forEach((e) => { e.textContent = title; });
  $$('.shade').forEach((b) => b.setAttribute('aria-pressed', b.dataset.play === id));
}
async function play() {
  status.textContent = about();
  sound?.ctx.resume(); wire();
  try { await audio.play(); } catch (e) {
    if (e.name !== 'AbortError') status.textContent = 'Запись не загрузилась. Проверьте связь и нажмите ещё раз.';
  }
}
function choose(next) {
  id = next; root.dataset.track = id;
  audio.src = `audio/${id}.mp3`; audio.playbackRate = tempo.value / 100;
  seek.max = TRACKS[id][1];
  $('meta[name=theme-color]').content = dye()[4];
  status.textContent = about();
  showTime(0); showState(); layCloth(true); drawTaste(); dyeScarf(); drawProbe(); drawEnding();
}
audio.src = `audio/${id}.mp3`;
for (const e of ['play', 'pause']) audio.addEventListener(e, () => { showState(); if (e === 'play') tick(); });
audio.addEventListener('timeupdate', () => showTime());
audio.addEventListener('waiting', () => { status.textContent = 'Загружается...'; });
audio.addEventListener('playing', () => { status.textContent = about(); });
audio.addEventListener('ended', () => { status.textContent = 'Запись кончилась, а приложение играло бы дальше. Выберите другой образец.'; });
$$('[data-toggle]').forEach((b) => b.addEventListener('click', () => (audio.paused ? play() : audio.pause())));
$$('.shade').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.play === id && !audio.paused) return audio.pause();
  if (b.dataset.play !== id) choose(b.dataset.play);
  play();
}));
seek.addEventListener('input', () => { audio.currentTime = +seek.value; showTime(+seek.value); });

/* ---------- Big cloth: grows one row per eighth note of the recording ---------- */
const hero = $('.hero'), cloth = new Cloth($('#cloth')), needle = $('#needle');
let colours = dye(), last = null, sweep = 0, shift = '';

function idleRows() {
  const box = $('.word'), d = cloth.w / cloth.wCss;
  const w = Math.floor(box.clientWidth / cloth.wCss), h = Math.floor(Math.min(box.clientHeight, box.clientWidth * 0.42) / cloth.rowCss);
  const top = Math.round((box.offsetTop - 14) / cloth.rowCss) + 1;
  const left = Math.round((box.offsetLeft - cloth.x0 / d) / cloth.wCss), mask = wordMask(w, h);
  return Array.from({ length: cloth.rows }, (_, i) => {
    const y = i - top;
    if (y < -3 || y > h + 2) return musicRow(patterns[id], 40 - i, cloth.cols);
    const row = new Uint8Array(cloth.cols);
    if (y === -3 || y === h + 2) row.forEach((_, c) => { row[c] = c & 1; });
    if (y >= 0 && y < h) row.set(mask[y].subarray(0, cloth.cols - left), left);
    return row;
  });
}
function place(k) { // k: how much of the newest row has come out from under the needle
  const y = `translate(-50%, ${Math.round((k - 1) * cloth.h) / (cloth.h / cloth.rowCss)}px)`;
  if (y !== shift) cloth.el.style.transform = shift = y;
}
const stitchSize = () => (innerWidth >= 1000 ? [12, 10] : [7.5, 6.5]);
function layCloth(reknit) {
  colours = dye(); last = null; cancelAnimationFrame(sweep); sweep = 0;
  if (!reknit) cloth.size(hero.clientWidth, hero.clientHeight + 90, ...stitchSize());
  cloth.yarns(colours.slice(0, 2)); drawNeedle(needle, cloth, colours, colours[2]);
  const rows = idleRows();
  cloth.last = rows[0]; place(1);
  if (!reknit || calm.matches) return cloth.draw(rows);
  let i = cloth.rows - 1; cloth.n = 0; const step = Math.ceil(cloth.rows / 26); // re-knit upwards, about 0.4 s
  const up = () => {
    for (let n = 0; n < step && i >= 0; n++, i--) {
      cloth.g.fillStyle = cloth.gap; cloth.g.fillRect(0, i * cloth.h, cloth.el.width, cloth.h);
      if (rows[i + 1]) cloth.row((i + 1) * cloth.h, rows[i + 1]); // its tips were just wiped
      cloth.row(i * cloth.h, rows[i]);
    }
    sweep = i >= 0 ? requestAnimationFrame(up) : 0;
  };
  up();
}
let ticking = false;
function tick() {
  if (ticking || calm.matches) return;
  ticking = true;
  requestAnimationFrame(function frame() {
    ticking = !audio.paused;
    if (!ticking) return;
    requestAnimationFrame(frame);
    if (sweep || scrollY > hero.offsetHeight) return;
    const p = patterns[id], at = (audio.currentTime - p.t0) / p.step, i = Math.floor(at);
    if (i !== last) {
      const from = last !== null && i > last && i - last < 6 ? last + 1 : i;
      for (let n = from; n <= i; n++) cloth.push(musicRow(p, n, cloth.cols));
      last = i;
    }
    place(at - i);
  });
}

/* ---------- Small swatches of the recordings ---------- */
function drawSwatches() {
  for (const b of $$('.shade')) {
    const probe = document.createElement('i'); probe.dataset.track = b.dataset.play; b.append(probe);
    const el = b.querySelector('canvas'), w = b.clientWidth, h = innerWidth >= 1000 ? 46 : 40;
    const c = new Cloth(el); c.size(w, h, 6, 5); c.yarns(dye(probe).slice(0, 2)); probe.remove();
    el.style.width = el.style.height = ''; el.height = h * Math.min(2, devicePixelRatio || 1);
    c.draw(Array.from({ length: c.rows }, (_, i) => musicRow(patterns[b.dataset.play], 48 - i, c.cols)));
  }
}

/* ---------- Votes: a scarf where one band is one track ---------- */
const COLS = 36, BAND = 14, NAMES = ['Мелодия', 'Инструменты', 'Барабаны', 'Темп'];
const TUNES = [
  (x, y) => (Math.abs(x) + Math.abs(y) === 3 || (!x && !y)),
  (x, y, p) => Math.abs(Math.round((Math.abs(x) / (p / 2)) * 6) - 3 - y) < 1,
  (x, y) => Math.abs(x) <= 3 && (Math.abs(x) === Math.abs(y) || ((!x || !y) && Math.abs(x + y) !== 1)),
];
const WORDS = [['фразы', 'волна', 'скачки'], ['клавиши', 'гитара', 'вибрафон'], ['редкие', 'ровные', 'частые'], ['медленно', 'средне', 'быстро']];
const DRUMS = [(x) => (x & 3) === 0, (x) => x & 1, (x, second) => (second ? 1 : x & 1)];
const PERIOD = [18, 12, 9];
const tune = (kind, x, y, p) => TUNES[kind](((x % p) + p) % p - (p >> 1), y, p);

function bandRow([t, yarn, drums, tempo], y, cols = COLS) {
  const row = new Uint8Array(cols), e = Math.min(y, BAND - 1 - y);
  for (let x = 0; x < cols; x++) {
    if (e === 1 || e === 0) row[x] = DRUMS[drums](x, e === 0) ? yarn + 1 : 0;
    else if (y >= 4 && y <= 10) row[x] = tune(t, x, y - 7, PERIOD[tempo]) ? yarn + 1 : 0;
  }
  return row;
}
$('#parts').innerHTML = NAMES.map((n, p) => `<div><h3>${n}</h3><ul>${WORDS[p].map((w) => `<li class="kind"><canvas aria-hidden="true"></canvas><span>${w}</span><em></em><i></i></li>`).join('')}</ul></div>`).join('');
const taste = newTaste(), scarf = new Cloth($('#scarf')), log = $('#log'), told = $('#told'), fringe = $('.fringe');
let made = [], knitting = 0, finish = null;

const scarfRows = () => made.flatMap((t) => Array.from({ length: BAND }, (_, y) => bandRow(t.parts, y)));
function hang(rows) {
  scarf.el.style.clipPath = `inset(0 0 ${Math.max(0, scarf.el.clientHeight - rows * scarf.rowCss)}px)`;
  fringe.style.transform = `translateY(${rows * scarf.rowCss - 1}px)`;
}
function dyeScarf() {
  if (!scarf.w) return;
  finish?.(); scarf.yarns(dye()); scarf.draw(scarfRows()); scarf.last = scarfRows()[0]; hang(made.length * BAND);
}
function sizeScarf() {
  const box = $('.scarf'), w = innerWidth >= 1280 ? 13 : innerWidth >= 1000 ? 11 : Math.min(9, Math.floor((box.clientWidth - 104) / COLS));
  box.style.setProperty('--scarf-w', COLS * w + 'px');
  scarf.size(COLS * w, box.clientHeight, w, w * 0.86); scarf.cols = COLS; scarf.x0 = 0;
  dyeScarf();
}
function addBand(track, animate) {
  finish?.();
  const li = document.createElement('li');
  li.style.height = BAND * scarf.rowCss + 'px';
  li.innerHTML = `<div><b>Трек ${track.number}</b><span>${track.experiment ? 'эксперимент' : ''}</span></div>`;
  log.prepend(li); made.unshift(track);
  while (made.length > 14) { made.pop(); log.lastChild.remove(); } // longer than any screen
  const before = (made.length - 1) * BAND;
  let y = BAND - 1;
  const row = () => { scarf.push(bandRow(track.parts, y--)); const done = BAND - 1 - y; hang(before + done); log.style.transform = `translateY(${(done - BAND) * scarf.rowCss}px)`; };
  finish = () => { cancelAnimationFrame(knitting); while (y >= 0) row(); finish = null; };
  if (!animate || calm.matches) return finish();
  let start;
  knitting = requestAnimationFrame(function go(t) {
    start ??= t;
    while (y >= 0 && BAND - 1 - y < (t - start) / 45) row();
    if (y >= 0) knitting = requestAnimationFrame(go); else finish = null;
  });
}
function drawTaste() { // a small swatch for every option
  if (!made.length) return;
  const colours = dye();
  [...$('#parts').children].forEach((group, part) => group.querySelectorAll('canvas').forEach((el, kind) => {
    const c = new Cloth(el); c.size(12 * 5, 9 * 5, 5, 5); c.cols = 12; c.x0 = 0; c.yarns(colours);
    el.style.width = el.style.height = ''; el.height = 9 * c.h;
    c.draw(Array.from({ length: 9 }, (_, y) => Uint8Array.from({ length: 12 }, (_, x) => {
      if (part === 0) return tune(kind, x - 1, y - 4, kind === 1 ? 12 : 9) && (kind === 1 || (x > 0 && x < 10)) ? 1 : 0;
      if (part === 1) return kind + 1;
      if (part === 2) return (y & 3) < 2 && DRUMS[kind](x, (y & 3) === 0) ? 1 : 0;
      return Math.abs(((x + 1) % [12, 6, 4][kind]) - [6, 3, 2][kind]) + Math.abs(y - 4) <= [2, 1, 1][kind] ? 1 : 0;
    })));
  }));
  showTaste();
}
function showTaste() {
  [...$('#parts').children].forEach((group, part) => {
    const s = share(taste, part);
    group.querySelectorAll('.kind').forEach((k, i) => {
      k.classList.toggle('on', made[0]?.parts[part] === i);
      k.querySelector('i').style.setProperty('--s', k.querySelector('em').textContent = Math.round(s[i] * 100) + '%');
    });
  });
}
$$('[data-vote]').forEach((b) => b.addEventListener('click', () => {
  startVotes();
  const kind = b.dataset.vote, current = made[0];
  if (kind !== 'skip') {
    vote(taste, current, kind === 'yes');
    log.firstChild.querySelector('span').textContent = (current.experiment ? 'эксперимент, ' : '') + (kind === 'yes' ? 'нравится' : 'не\u00a0то');
  }
  const next = nextTrack(taste);
  addBand(next, true); showTaste();
  const did = { yes: 'Запомнил: такие части и пары теперь выпадают чаще.', no: 'Запомнил: такие части и пары теперь выпадают реже.', skip: 'Без оценки, вкус не изменился.' }[kind];
  told.textContent = next.experiment ? `${did} Трек ${next.number} - нарочно эксперимент из того, что выпадает реже всего.` : `${did} Связан трек ${next.number}.`;
}));

/* ---------- Sliders on top of the recording ---------- */
const [volume, tempo, bright, vinyl] = ['#volume', '#tempo', '#bright', '#vinyl'].map($);
let sound = null, touched = false;

function crackle(ctx) { // six seconds of hiss and clicks
  const b = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate), d = b.getChannelData(0);
  let low = 0;
  for (let i = 0; i < d.length; i++) d[i] = (low += (Math.random() * 2 - 1 - low) * 0.25) * 0.05;
  for (let n = 0; n < 70; n++) {
    const at = Math.floor(Math.random() * (d.length - 200)), a = 0.12 + Math.random() ** 3 * 0.7;
    for (let i = 0; i < 160; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 22);
  }
  return b;
}
// The recording plays through a plain <audio> until a slider is touched: that path never fails.
async function wire() {
  if (!touched) return;
  if (!sound) {
    const ctx = new AudioContext(), filter = new BiquadFilterNode(ctx, { type: 'lowpass', Q: 0.5 }), gain = new GainNode(ctx), noise = new GainNode(ctx, { gain: 0 });
    const loop = new AudioBufferSourceNode(ctx, { buffer: crackle(ctx), loop: true });
    loop.connect(noise).connect(gain); filter.connect(gain).connect(ctx.destination); loop.start();
    sound = { ctx, filter, gain, noise, joined: false };
  }
  await sound.ctx.resume();
  if (!sound.joined && sound.ctx.state === 'running') { sound.joined = true; sound.ctx.createMediaElementSource(audio).connect(sound.filter); }
  mixSound();
}
function mixSound() {
  if (!sound) return;
  const t = sound.ctx.currentTime, to = (p, v) => p.setTargetAtTime(v, t, 0.03);
  to(sound.gain.gain, (volume.value / 100) ** 2);
  to(sound.filter.frequency, 350 * (20000 / 350) ** (bright.value / 100));
  to(sound.noise.gain, audio.paused ? 0 : (vinyl.value / 100) * 0.9);
}
function showKnobs() {
  for (const k of [volume, tempo, bright, vinyl]) {
    k.style.setProperty('--p', ((k.value - k.min) / (k.max - k.min)) * 100 + '%');
    const v = +k.value, text = k !== tempo ? v + '%' : v === 100 ? 'как в записи' : `на ${Math.abs(v - 100)}% ${v > 100 ? 'быстрее' : 'медленнее'}`;
    k.parentNode.querySelector('output').textContent = text; k.setAttribute('aria-valuetext', text);
  }
}
$('#knobs').addEventListener('input', () => { audio.playbackRate = tempo.value / 100; showKnobs(); mixSound(); drawProbe(); });
for (const e of ['pointerup', 'keyup']) $('#knobs').addEventListener(e, () => { touched = true; wire(); });
$('#knobs').addEventListener('pointerdown', () => { touched = true; wire(); });
for (const e of ['play', 'pause']) audio.addEventListener(e, mixSound);

// The same sliders on a knitted sample, so they can be seen even without sound
const probe = new Cloth($('#probe')), stray = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function drawProbe() {
  if (!probe.w) return;
  const [yarn, thread] = dye(), rows = probe.rows, half = (rows / 2) * (volume.value / 100);
  probe.yarns([yarn, mix(thread, '#000000', (1 - bright.value / 100) * 0.6)]);
  probe.draw(Array.from({ length: rows }, (_, y) => {
    const row = Math.abs(y - (rows - 1) / 2) < half ? musicRow(patterns[id], 44 + Math.floor(y * (tempo.value / 100) ** 2.5), probe.cols) : new Uint8Array(probe.cols);
    return row.map((v, x) => (stray(x, y) < (vinyl.value / 100) * 0.22 ? 1 - v : v));
  }));
}
function sizeProbe() {
  const w = $('#knobs').clientWidth, s = w > 500 ? 12 : 9;
  probe.size(w, s * 0.84 * 12, s, s * 0.84); drawProbe();
}

/* ---------- Ending: cloth that is still on the needle ---------- */
const cloth2 = new Cloth($('#cloth2'));
function drawEnding() {
  if (!cloth2.w) return;
  const c = dye(); cloth2.yarns(c.slice(0, 2)); drawNeedle($('#needle2'), cloth2, c, c[2]);
  cloth2.draw(Array.from({ length: cloth2.rows }, (_, i) => musicRow(patterns[id], 60 - i, cloth2.cols)));
}
function sizeEnding() { cloth2.size($('.care').clientWidth, $('.care').clientHeight, ...stitchSize()); drawEnding(); }

const near = (el, run) => new IntersectionObserver((e, self) => { if (e.some((x) => x.isIntersecting)) { self.disconnect(); run(); } }, { rootMargin: '500px' }).observe(el);

/* ---------- Start ---------- */
layCloth(); drawSwatches(); sizeScarf();
function startVotes() { // far below the first screen, so it is knitted when the visitor gets close
  if (made.length) return;
  for (let i = 0; i < 4; i++) addBand(nextTrack(taste), false);
  drawTaste(); told.textContent = `Трек ${made[0].number} на спицах. Нравится?`;
}
near($('.votes'), startVotes); near($('.panel'), sizeProbe); near($('.care'), sizeEnding);
showKnobs(); showTime(0); showState();

let width = innerWidth, timer;
new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => {
  if (hero.clientHeight > cloth.boxH || innerWidth !== width) layCloth();
  if (innerWidth !== width) { width = innerWidth; drawSwatches(); sizeScarf(); if (probe.w) sizeProbe(); if (cloth2.w) sizeEnding(); [...log.children].forEach((li) => { li.style.height = BAND * scarf.rowCss + 'px'; }); }
}, 120); }).observe(hero);
