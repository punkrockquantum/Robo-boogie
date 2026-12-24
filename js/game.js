const $ = id => document.getElementById(id);
const cv = $('game'), cx = cv.getContext('2d');
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const RED = '#f2503b', BOTCOLS = ['#3b9ae8', '#ff7ab8', '#35c26b', '#ffc83d', '#a77bea', '#5cc8e8', '#ff9a2e'], SHAPES = ['box', 'dome', 'can', 'wide'];
const SAVE = 'robo-boogie-v1';
let save = { level: 0, powers: [], items: [], up: {}, got: [], muted: false, v: 2 }; // up: stars per power, got: levels whose power-up was won
try {
  const old = JSON.parse(localStorage.getItem(SAVE) || 'null');
  if (old && !old.v) { // Disco and Toy shop moved from 13 and 14 to 3 and 4: keep everything that was unlocked or won
    if (old.level > 1 && old.level < 14) old.level = Math.min(14, old.level + 2);
    old.got = (old.got || []).map(i => i === 12 ? 2 : i === 13 ? 7 : i > 1 && i < 12 ? i + 2 : i);
  }
  save = { ...save, ...old, v: 2 };
} catch (e) { /* play without saving */ }
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) { /* ignore */ } };

let mode = 'title', G = null, W = 0, H = 0, now = 0, card = null, sel = save.level, load = [];
const cam = { x: 0, y: 0, z: 1, shake: 0 };

/* ---------- building a level ---------- */
// gap: clear space kept around it, so a fully grown robot can always squeeze past
function freeSpot(r, away = 0, gap = 24) {
  let p; const e = gap > 40 ? gap : 40;
  for (let i = 0; i < 200; i++) {
    p = { x: rnd(r + e, G.L.w - r - e), y: rnd(r + e + 50, G.L.h - r - e) };
    if (dist(p, G.me) > away && dist(p, G.door) > r + 130 && [...G.props, ...G.terms, ...G.pads].every(o => dist(p, o) > r + o.r + gap)) return p;
  }
  return gap > 40 ? null : p;
}
function newLevel(i) {
  const L = levelAt(i);
  G = {
    i, L, t: 0, bots: [], humans: [], parts: [], food: [], props: [], terms: [], lost: [], veg: [], vegN: 0, box: null, pads: [], minis: [], goal: GOALS[L.type || 'grow'], shots: [], fx: [], texts: [], rings: [], bolts: [],
    door: { x: L.w / 2, y: 130, r: 46, open: false }, seen: {}, hintT: 0, idle: 0, bossLeft: L.boss || 0, refill: 3,
    me: { x: L.w / 2, y: L.h / 2 + 60, dx: 0, dy: 0, fx: 1, fy: 0, r: 26, base: 26, p: 0, boost: 0, inv: 2, sleep: 0, giant: 0, kind: '', juice: 0, ice: 0, fly: 0, mimic: 0, air: 0, magnet: 0, disco: 0, bubble: 0, strong: 0, flex: 0, treats: 0, slow: 1, vx: 0, vy: 0, work: null, carry: null, cds: {}, tick: 0, kx: 0, ky: 0, joy: 0 },
  };
  for (let k = 0; k < L.n; k++) { const r = rnd(34, 50), p = freeSpot(r, 190, 140); if (p) G.props.push({ ...p, r, kind: L.props[k % L.props.length], v: k % 3 }); }
  for (const item of L.items || []) G.terms.push({ ...freeSpot(42, 260), r: 40, item, k: 0, on: true });
  addPads();
  for (let k = 0; k < L.humans; k++) {
    const h = { ...freeSpot(30, 330), r: 30, skin: pick(['#f7cfa4', '#c98a5a', '#8d5a3b', '#f3b98a', '#5f3a28']), hair: pick(['#4a2a1a', '#e8b04a', '#1f1a2b', '#b5482a', '#d8d4e0']), shirt: pick(['#ffc83d', '#5cc8e8', '#ff7ab8', '#fff', '#35c26b']), style: k % 4, vx: 0, vy: 0, tw: 0, worry: 0, cool: 3, t: rnd(9) };
    if (k < (L.wants || 0)) { h.want = ['teddy', 'ball', 'flower'][(k + i) % 3]; G.lost.push({ ...freeSpot(20, 250), r: 20, kind: h.want, human: h }); }
    G.humans.push(h);
  }
  for (let k = 0; k < 26; k++) addPart();
  for (let k = 0; k < L.food; k++) addFood();
  for (let k = 0; k < L.small; k++) addBot(false);
  for (let k = 0; k < L.big; k++) addBot(true);
  const win = L.power && !has(L.power) ? L.power : L.up && !save.got.includes(i) && !(has(L.up) && stars(L.up) > 2) ? L.up : null; // a power the player never won comes before its upgrade
  if (win) addBot(false, { special: win, r: 22 });
  if (i >= VEG.from) G.box = freeSpot(24, 260);
  if (L.boss) addBoss(); G.goal.init?.(); barIcon(G.goal.icon);
  cam.x = G.me.x; cam.y = G.me.y; drawPowers();
}
function addPart(x, y, burst) {
  const p = x === undefined ? freeSpot(12) : { x, y };
  G.parts.push({ ...p, kind: pick(['bolt', 'gear', 'spring', 'nut']), vx: burst ? rnd(-260, 260) : 0, vy: burst ? rnd(-260, 260) : 0, wait: burst ? .5 : 0, a: rnd(TAU), home: burst === 2 });
}
function addFood() { G.food.push({ ...freeSpot(18, 120), kind: G.food.length % 2 ? 'juice' : 'ice' }); }
function addBot(big, o = {}) {
  const m = G.me, r = o.r || (big ? clamp(m.base * rnd(1.25, 1.6), 44, 92) : clamp(m.base * rnd(.55, .92), 17, 58));
  const b = { r, col: pick(BOTCOLS), shape: pick(SHAPES), vx: 0, vy: 0, kx: 0, ky: 0, tw: 0, stun: 0, inv: 0, t: rnd(9), ...freeSpot(r, G.t ? 480 : 340), ...o };
  G.bots.push(b); return b;
}

/* ---------- helpers ---------- */
const has = p => save.powers.includes(p);
const say = (t, f) => Sound.say(t, f);
function text(x, y, s, col = '#fff', size = 34) { G.texts.push({ x, y, s, col, size, life: 1.3 }); }
function puff(x, y, n, col, sp = 200, ic) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.4, .9), col, s: rnd(5, 12), ic, a }); } }
function hint(s, key, quiet) { if (key) { if (G.seen[key]) return; G.seen[key] = 1; } $('hint').textContent = s; $('hint').classList.add('on'); G.hintT = 3.6; if (!quiet) say(s); }
const smaller = b => b.stun > 0 || (!b.king && b.r <= G.me.base * (1.02 + VEG.each * G.me.strong));
const safe = () => { const m = G.me; return m.inv > 0 || m.sleep > 0 || up(m) || m.mimic > 0 || m.bubble > 0 || m.disco > 0; };
function gain(n) { const m = G.me, was = tierOf(m.p); m.p += n; if (tierOf(m.p) > was) { Sound.fx('win'); text(m.x, m.y - m.r * 3.2, 'Bigger!', '#ffe03d', 44); puff(m.x, m.y - m.r, 14, '#ffe03d', 300); m.joy = 1.2; } }
function tierOf(p) { const f = p / G.L.goal; return f < .14 ? 0 : f < .4 ? 1 : f < .7 ? 2 : f < 1 ? 3 : 4; }
function lose(frac, cap) { const m = G.me, n = Math.min(m.p, cap, Math.ceil(m.p * frac)); m.p -= n; for (let i = 0; i < n; i++) addPart(m.x, m.y, 1); return n; }
function openDoor() { if (G.door.open) return; G.door.open = true; Sound.fx('win'); hint('The door is open! Follow the arrow!'); puff(G.door.x, G.door.y, 24, '#ffe03d', 320); }

/* ---------- steering ---------- */
let held = null, lastTap = { t: -9 };
function steerTo(px, py) {
  const m = G.me, z = cam.z, sx = (m.x - cam.x) * z + W / 2, sy = (m.y - m.r * .9 - cam.y) * z + H / 2, d = Math.hypot(px - sx, py - sy);
  if (d < 14) return; m.dx = (px - sx) / d; m.dy = (py - sy) / d;
}
function boost() {
  const m = G.me; if (mode !== 'play' || m.boost > 0 || m.sleep > 0) return;
  if (!m.dx && !m.dy) { m.dx = m.fx; m.dy = m.fy; }
  m.boost = 1.1; G.seen.boosted = 1; Sound.fx('boost'); puff(m.x, m.y, 8, '#fff', 180);
}
cv.addEventListener('pointerdown', e => {
  Sound.start(); if (mode !== 'play') return; e.preventDefault();
  held = { id: e.pointerId, x: e.clientX, y: e.clientY }; steerTo(e.clientX, e.clientY);
  const t = performance.now(), close = Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 130;
  if (t - lastTap.t < 380 && close) { boost(); lastTap = { t: -9 }; } else lastTap = { t, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => { if (held && held.id === e.pointerId) { held.x = e.clientX; held.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (held && held.id === e.pointerId) held = null; });
addEventListener('contextmenu', e => e.preventDefault());
const keys = {}, DIRS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
function keySteer() { let x = 0, y = 0; for (const k in DIRS) if (keys[k]) { x += DIRS[k][0]; y += DIRS[k][1]; } const d = Math.hypot(x, y); if (d) { G.me.dx = x / d; G.me.dy = y / d; } }
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.repeat && mode === 'play') { if (DIRS[k] || k === ' ') e.preventDefault(); return; }
  if (k === 'p' || k === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') $('go').click(); return; }
  if (mode !== 'play') { if (k === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('go').click(); return; }
  if (DIRS[k]) { keys[k] = 1; keySteer(); e.preventDefault(); }
  if (k === ' ') { boost(); e.preventDefault(); }
  if (k >= '1' && k <= '4') usePower(load[k - 1]);
});
addEventListener('keyup', e => { delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (mode === 'play') keySteer(); });
addEventListener('blur', () => { for (const k in keys) delete keys[k]; held = null; });

/* ---------- powers ---------- */
const btns = {};
function drawPower(c, p) { const k = c.getContext('2d'), n = stars(p); icon(k, p, 90, n > 1 ? 82 : 92, n > 1 ? 52 : 58); for (let i = 1; i < n; i++) icon(k, 'star', 90 + (i - n / 2) * 40, 152, 18); }
// Up to four powers go along to a level: what suits it, then the newest.
function pickLoad(L) { load = [...new Set([L.up, L.power, ...(L.fav || []), ...load, ...[...save.powers].reverse()])].filter(p => p && has(p)).slice(0, 4); }
function drawPowers() {
  $('powers').replaceChildren(); for (const k in btns) delete btns[k];
  for (const p of load) {
    const b = document.createElement('button'), c = document.createElement('canvas'), i = document.createElement('i');
    b.className = 'power'; b.setAttribute('aria-label', POWERS[p].name); c.width = c.height = 180; drawPower(c, p); b.append(c, i);
    b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); usePower(p); });
    b.addEventListener('click', e => { if (e.detail === 0) usePower(p); });
    $('powers').append(b); btns[p] = { b, i };
  }
}
function stun(b, t) {
  if (b.grudge) { puff(b.x, b.y - 10, 8, '#fff'); text(b.x, b.y - 40, 'Sorry!', '#fff', 24); b.gone = true; addPart(b.x, b.y, 2); return; }
  if (b.inv > 0) return; b.stun = Math.max(b.stun, b.boss ? Math.max(t, 4) : t);
}
function burp(R, big) {
  const m = G.me; Sound.burp(big); G.rings.push({ x: m.x, y: m.y - m.r * .5, r: m.r, R, life: .6, col: '#a4dd3c' }); puff(m.x + m.fx * m.r, m.y - m.r * 1.4, 18, '#a4dd3c', R * 1.3); text(m.x, m.y - m.r * 3, pick(['BURP!', 'BUUURP!', 'BRRRAP!']), '#c8f56a', big ? 58 : 44); cam.shake = big ? 9 : 5;
  for (const b of G.bots) { const d = dist(b, m); if (d < R + b.r) { b.kx += (b.x - m.x) / d * 520 * (b.boss ? .15 : 1); b.ky += (b.y - m.y) / d * 520 * (b.boss ? .15 : 1); stun(b, 2.6); } }
  for (const h of G.humans) if (dist(h, m) < R + 60) { h.laugh = 2; h.worry = Math.max(0, h.worry - .3); text(h.x, h.y - 100, 'Ha ha!', '#fff', 28); Sound.fx('giggle'); }
}
function usePower(p) {
  const m = G?.me; if (!p || mode !== 'play' || !load.includes(p) || m.cds[p] > 0 || m.sleep > 0) return;
  const cd = s => { m.cds[p] = s; };
  if ((p === 'zap' || p === 'punch' || p === 'stomp') && G.humans.some(h => dist(h, m) < m.r + 110)) {
    const h = G.humans.reduce((a, b) => dist(a, m) < dist(b, m) ? a : b); h.shield = 1; cd(1); Sound.fx('no'); hint('Robot rule: never hurt a human!'); return;
  }
  if (p === 'burp') { burp(m.r + 170 * more(p)); cd(cooldown(p)); }
  if (p === 'fly') { m.fly = m.fly0 = 4.2 * more(p); m.work = null; Sound.fx('fly'); cd(cooldown(p) + m.fly - 4.2); if (!m.dx && !m.dy) m.dx = m.fx || 1; }
  if (p === 'mimic') { m.mimic = 6 * more(p); Sound.fx('mimic'); puff(m.x, m.y - m.r, 14, '#ffd1e6'); cd(cooldown(p)); for (const h of G.humans) h.worry *= .3; hint('Shh! You look like a human!', 'mim'); }
  if (p === 'zap') {
    const near = G.bots.filter(b => dist(b, m) < m.r + 270 * more(p) && b.inv <= 0).sort((a, b) => dist(a, m) - dist(b, m)).slice(0, 3 + 2 * stars(p)); Sound.fx('zap'); cam.shake = 4;
    let from = { x: m.x, y: m.y - m.r * 2 };
    for (const b of near) { const to = { x: b.x, y: b.y - b.r }; G.bolts.push({ a: from, b: to, life: .45 }); from = to; stun(b, 4.5 * more(p)); puff(b.x, b.y - b.r, 8, '#ffe03d'); }
    if (!near.length) for (let i = 0; i < 5; i++) { const a = rnd(TAU); G.bolts.push({ a: from, b: { x: m.x + Math.cos(a) * 150, y: m.y + Math.sin(a) * 150 }, life: .3 }); }
    cd(near.length ? cooldown(p) : 2);
  }
  if (p === 'punch') {
    const best = b => dist(b, m) - (b.r > m.base ? 150 : 0), t = G.bots.filter(b => b.inv <= 0 && dist(b, m) < 620).sort((a, b) => best(a) - best(b));
    for (let i = 0; i < stars(p); i++) G.shots.push({ x: m.x, y: m.y - m.r, t: t[i] || t[0], dx: m.fx + i * .3, dy: m.fy, life: 1.6 }); Sound.fx('punch'); cd(cooldown(p));
  }
  if (MORE_POWERS[p]) { cd(cooldown(p)); MORE_POWERS[p](m); }
}

/* ---------- one step of the game ---------- */
function bump(o, solids, extra = 0) {
  let hit = null;
  for (const s of solids) { const R = o.r * .8 + s.r + extra, dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy) || 1; if (d < R) { o.x = s.x + dx / d * R; o.y = s.y + dy / d * R; hit = { s, nx: dx / d, ny: dy / d }; } }
  return hit;
}
function inWorld(o) {
  const L = G.L, r = o.r * .8; let hx = 0, hy = 0;
  if (o.x < r) { o.x = r; hx = 1; } if (o.x > L.w - r) { o.x = L.w - r; hx = -1; } if (o.y < r + 40) { o.y = r + 40; hy = 1; } if (o.y > L.h - r) { o.y = L.h - r; hy = -1; }
  return hx || hy ? [hx, hy] : null;
}
function getPart() { gain(1); Sound.fx('part'); }
function eat(f) {
  const m = G.me; m[f.kind]++; m.tick = 2.5; Sound.fx(f.kind); gain(1); puff(f.x, f.y, 6, f.kind === 'ice' ? '#ff9ecb' : '#ff9a2e'); m.joy = .8;
  if (m.giant > 0) {
    m.treats++; m.kind = f.kind; m.juice = m.ice = 0; m.giant = Math.min(12, m.giant + 3); if (m.treats >= TREATS.pop) return explode();
    Sound.fx('giant'); if (m.treats === TREATS.pop - 1) { Sound.fx('alert'); hint('So full! One more and you will pop!'); } return;
  }
  if (m[f.kind] >= TREATS.full) { m.kind = f.kind; m.treats = TREATS.full; m.giant = TREATS.seconds; m.juice = m.ice = 0; m.gasp = .8; m.fly = 0; Sound.fx('giant'); cam.shake = 8; hint(f.kind === 'ice' ? 'Too much ice cream! Now you are big and slow!' : 'Too much juice! Now you are big and slow!'); }
  else if (!G.seen['f' + f.kind]) { G.seen['f' + f.kind] = 1; text(f.x, f.y - 60, 'Yum!', '#fff'); }
}
// Too many treats: kaboom! All the parts fly off and he is tiny again.
function explode() {
  const m = G.me, y = m.y - m.r; Sound.fx('kaboom'); Sound.burp(true); cam.shake = 26; G.rings.push({ x: m.x, y, r: 20, R: 330, life: .6, col: '#ffe03d' });
  puff(m.x, y, 40, m.kind === 'ice' ? '#ff9ecb' : '#ff9a2e', 620); puff(m.x, y, 30, '#fff', 420); puff(m.x, y, 12, '', 520, 'gear'); text(m.x, y - 40, 'KABOOM!', '#ffe03d', 84);
  const n = Math.min(m.p, 26); m.p = 0; for (let i = 0; i < n; i++) addPart(m.x, m.y, 1); for (const q of G.parts.slice(-n || G.parts.length)) { q.vx *= 2; q.vy *= 2; q.wait = 1; }
  m.giant = m.treats = m.boost = m.strong = 0; m.work = null; m.r = 26; m.inv = 3; m.joy = 0; hint('Kaboom! Too many treats! You are tiny again!');
}
function unscrewed(b) {
  const m = G.me, n = clamp(Math.round(b.r / 7), 2, 10); Sound.fx('pop'); m.joy = .7; cam.shake = Math.max(cam.shake, 3);
  for (let i = 0; i < n; i++) addPart(b.x + rnd(-b.r, b.r), b.y - rnd(b.r * 1.5), 2);
  puff(b.x, b.y - b.r, 10, b.col, 260); G.seen.did = 1;
  if (b.boss) {
    bossHit(b); return;
  }
  b.gone = true;
  if (b.special) { winPower(b.special); return; }
  G.kills = (G.kills || 0) + 1;
  if (G.L.grudge && G.kills % 5 === 0 && !(G.me.disco > 0)) { // their friends come to complain, all together
    const p = freeSpot(20, 420); Sound.fx('alert'); hint('Here come the grumpy little robots!');
    for (let i = 0; i < clamp(G.i + 1, 3, 6); i++) addBot(false, { grudge: true, r: 15, x: p.x + rnd(-50, 50), y: p.y + rnd(-50, 50), stunless: 0 });
  } else if (rnd() < G.L.grudge && G.bots.filter(g => g.grudge).length < 7) addBot(false, { grudge: true, r: 15, x: b.x, y: b.y, col: b.col, shape: b.shape, stunless: 1.2 });
}
function update(dt) {
  const m = G.me, L = G.L; G.t += dt; now += dt;
  for (const k in m.cds) m.cds[k] = Math.max(0, m.cds[k] - dt);
  for (const k of ['boost', 'inv', 'sleep', 'giant', 'fly', 'mimic', 'air', 'magnet', 'disco', 'bubble', 'tick', 'flex', 'joy']) { const was = m[k]; m[k] = Math.max(0, m[k] - dt); if (was > 0 && !m[k]) { if (k === 'sleep') { m.inv = 2.5; Sound.fx('on'); } if (k === 'giant') { m.inv = 1.5; Sound.burp(false); text(m.x, m.y - m.r * 3, 'Phew!'); } if (k === 'mimic') puff(m.x, m.y - m.r, 10, '#fff'); if (k === 'air') { if (m.slam) slam(m); m.slam = false; m.inv = Math.max(m.inv, .4); } if (k === 'bubble') { Sound.fx('bubble'); puff(m.x, m.y - m.r, 16, '#b8f0ff'); } } }
  if (!m.fly) Sound.propeller(false);
  if (G.hintT > 0 && (G.hintT -= dt) <= 0) $('hint').classList.remove('on');
  if (held) steerTo(held.x, held.y);

  // the player
  m.base = 26 + 42 * Math.min(1.15, m.p / L.goal); m.r += (m.base * (m.giant ? 1 + .2 * m.treats : 1) - m.r) * Math.min(1, dt * 7);
  const ox = m.x, oy = m.y; let sp = (165 + Math.min(8, save.items.length) * 4) * m.slow * (m.air ? 1.35 : 1) * (m.boost ? 2.1 : 1) * (m.giant ? .8 - .08 * m.treats : 1) * (m.fly ? 1.25 : 1) * (m.work ? .25 : 1); if (m.sleep) sp = 0;
  if (m.dx || m.dy) { m.fx = m.dx; m.fy = m.dy; }
  const grip = Math.min(1, dt * (L.slip && !m.fly ? L.slip * (m.boost ? 2 : 1) : 16)); m.vx += (m.dx * sp - m.vx) * grip; m.vy += (m.dy * sp - m.vy) * grip;
  m.x += (m.vx + m.kx) * dt; m.y += (m.vy + m.ky) * dt; m.kx *= 1 - Math.min(1, dt * 5); m.ky *= 1 - Math.min(1, dt * 5);
  m.moving = sp > 0 && (m.dx || m.dy); G.idle = m.dx || m.dy ? 0 : G.idle + dt;
  if (m.boost && rnd() < .6) G.fx.push({ x: m.x - m.dx * m.r, y: m.y - 8, vx: -m.dx * 90, vy: -m.dy * 90, life: .45, col: pick(['#ffe03d', '#ff9a2e', '#fff']), s: rnd(7, 14) });
  if (m.giant && !up(m)) for (const o of G.props) if (dist(o, m) < m.r * .8 + o.r) { // giants smash things
    if (o.hide) G.goal.find(o); o.gone = true; Sound.fx('crunch'); cam.shake = 9; puff(o.x, o.y - o.r, 18, '#fff6dc', 380); text(o.x, o.y - o.r * 2, 'Crunch!', '#fff', 40); for (let i = 0; i < 3; i++) addPart(o.x, o.y, 2);
  }
  if (!up(m)) { const h = bump(m, G.props); if (h && m.dx * h.nx + m.dy * h.ny < -.2) { const c = m.dx * -h.ny + m.dy * h.nx, s = c < 0 ? -1 : 1; m.x += -h.ny * s * sp * .7 * dt; m.y += h.nx * s * sp * .7 * dt; } }
  if (!up(m)) { // Rule one: robots stop for humans.
    const h = bump(m, G.humans, 8);
    if (h) { if (m.boost) { m.boost = 0; if (!h.s.friend) h.s.worry += .25; Sound.fx('no'); hint('Careful! Be gentle with humans.', 'gentle'); m.kx = h.nx * 260; m.ky = h.ny * 260; } else if (m.dx * h.nx + m.dy * h.ny < 0) { m.x += -h.ny * sp * .7 * dt; m.y += h.nx * sp * .7 * dt; } }
  }
  const w = inWorld(m); if (w) { if (w[0]) { m.dx = Math.abs(m.dx) * w[0]; m.vx = Math.abs(m.vx) * w[0]; } if (w[1]) { m.dy = Math.abs(m.dy) * w[1]; m.vy = Math.abs(m.vy) * w[1]; } }
  // Pinned between things? Boing off somewhere new.
  m.stuck = m.moving && !m.work && !(L.slip && Math.hypot(m.vx, m.vy) < sp * .5 && Math.hypot(m.x - ox, m.y - oy) > sp * dt * .05) && Math.hypot(m.x - ox, m.y - oy) < sp * dt * .3 ? (m.stuck || 0) + dt : 0;
  if (m.stuck > .3) { const a = Math.atan2(m.dy, m.dx) + Math.PI + rnd(-1.1, 1.1); m.dx = Math.cos(a); m.dy = Math.sin(a); m.kx = m.dx * 420; m.ky = m.dy * 420; m.stuck = 0; Sound.fx('boing'); }
  if (m.giant) { // too much of a good thing
    m.gasp -= dt;
    if (m.gasp <= 0) { m.gasp = 2.2; Sound.burp(m.treats > 4); puff(m.x + m.fx * m.r, m.y - m.r * 1.6, 8, m.kind === 'ice' ? '#ffd1e6' : '#ffd76a', 160); text(m.x, m.y - m.r * 3, pick(['Urp!', 'Hic!', 'Oof!']), '#fff', 36); } // funny, but no use in a fight
  }

  stepWorld(dt); stepVeg(dt); stepPowers(dt); if (mode !== 'play') return; G.goal.step?.(dt);

  // parts and food
  const reach = m.r + 26 + Math.min(8, save.items.length) * 7;
  for (const p of G.parts) {
    p.a += dt * 2; p.wait -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - Math.min(1, dt * 4); p.vy *= 1 - Math.min(1, dt * 4);
    p.x = clamp(p.x, 16, L.w - 16); p.y = clamp(p.y, 50, L.h - 16);
    const d = dist(p, m); if (p.wait > 0 || m.sleep) continue;
    if (d < reach + 40) p.home = true; if (p.home) { const v = 520 * dt; p.x += (m.x - p.x) / (d || 1) * Math.min(v, d); p.y += (m.y - p.y) / (d || 1) * Math.min(v, d); }
    if (d < m.r + 8) { p.gone = true; getPart(); }
  }
  for (const f of G.food) if (!m.sleep && dist(f, m) < m.r + 22) { f.gone = true; eat(f); G.refill = 5; }
  if (G.parts.length < 20) addPart();
  if (G.food.length < L.food && (G.refill -= dt) <= 0) { addFood(); G.refill = 5; }

  // robots
  const gang = G.bots.filter(b => b.grudge && !b.gone && dist(b, m) < 340).length >= 3 && !safe();
  if (gang) hint('Uh oh! They want their parts! Tap tap to zoom!', 'gang');
  let danger = gang, prey = 0; m.near = null;
  for (const b of G.bots) {
    if (b.gone) continue;
    b.t += dt; b.inv = Math.max(0, b.inv - dt); b.stun = Math.max(0, b.stun - dt); b.frozen = Math.max(0, (b.frozen || 0) - dt);
    b.dance = Math.max(0, (b.dance || 0) - dt); if (b.to) { b.r += (b.to - b.r) * Math.min(1, dt * 6); if (b.r - b.to < .5) b.to = 0; }
    b.x += b.kx * dt; b.y += b.ky * dt; b.kx *= 1 - Math.min(1, dt * 4); b.ky *= 1 - Math.min(1, dt * 4);
    const d = dist(b, m) || 1, ux = (m.x - b.x) / d, uy = (m.y - b.y) / d, less = smaller(b), held = m.work?.b === b; let v = 0; b.mood = 'happy';
    if (!b.grudge && less) prey++;
    if (b.king && G.t > 40 && (b.nap = (b.nap ?? 0) - dt) < 0 && !b.inv && !b.stun) { b.nap = 20; b.stun = 7; b.ph = 'walk'; hint('Look! Dizzy! Unscrew it now!'); } // a helping hand if it takes a while
    if (held) b.mood = 'dizzy';
    else if (b.stun) b.mood = b.dance ? 'joy' : 'dizzy';
    else if (b.charge) { v = charge(b, dt, d, ux, uy); danger = d < 500 || danger; }
    else if (b.grudge) {
      b.mood = 'angry'; b.stunless -= dt;
      if (gang) { v = 185; b.vx = ux; b.vy = uy; } else if (d > 150) { v = d > 340 ? 200 : 155; b.vx = ux; b.vy = uy; } else if (d < 95) { v = 110; b.vx = -ux; b.vy = -uy; }
      if (safe() && !m.inv) v *= .3;
    } else if (!less && d < 330 + b.r && !safe()) { v = b.boss ? 78 : 84 + Math.min(4, G.i) * 6; b.vx = ux; b.vy = uy; b.mood = 'angry'; danger = d < 270 + b.r || danger; if (!b.saw) { b.saw = 1; Sound.fx('alert'); text(b.x, b.y - b.r * 3, '!', '#ff5a45', 70); hint('A bigger robot! Run away!', 'big'); } }
    else if (less && d < 190 + m.r && !m.mimic && !b.special) { v = 72; b.vx = -ux; b.vy = -uy; b.mood = 'scared'; }
    else { if ((b.tw -= dt) < 0) { b.tw = rnd(1, 3); const a = rnd(TAU); b.vx = Math.cos(a); b.vy = Math.sin(a); if (rnd() < .25) b.vx = b.vy = 0; } v = b.special ? 30 : 42; }
    b.v = v; b.x += b.vx * v * dt; b.y += b.vy * v * dt; { const h = bump(b, G.props); if (h && b.ph === 'dash') crashed(b); } const e = inWorld(b); if (e) { if (b.ph === 'dash') crashed(b); if (e[0]) b.vx = Math.abs(b.vx) * e[0]; if (e[1]) b.vy = Math.abs(b.vy) * e[1]; }
    for (const o of G.bots) if (o !== b && !o.gone) { const q = dist(o, b), R = (o.r + b.r) * .7; if (q < R && q > 0) { b.x += (b.x - o.x) / q * (R - q) * .3; b.y += (b.y - o.y) / q * (R - q) * .3; } }
    // touching the player
    if (d < m.r * .8 + b.r * .8 + 10 && !up(m) && !m.sleep) {
      if (b.grudge) {
        if (m.boost && b.stunless <= 0) stun(b, 1);
        else if (gang) { b.gone = true; m.p = Math.max(0, m.p - 1); Sound.fx('bonk'); text(b.x, b.y - 50, 'Mine!', '#fff', 28); heartPuff(b); m.inv = Math.max(m.inv, .15); }
      } else if (less && b.inv <= 0) { if (!m.work) m.work = { b, k: 0 }; }
      else if (!less && m.bubble && b.inv <= 0) { b.kx = -ux * (b.boss ? 200 : 620); b.ky = -uy * (b.boss ? 200 : 620); stun(b, 2); b.inv = b.boss ? 0 : .1; Sound.fx('boing'); text(b.x, b.y - b.r * 3, 'Boing!', '#b8f0ff', 44); }
      else if (!less && !safe() && b.inv <= 0) {
        const n = lose(.22 - .025 * m.strong, 9); Sound.fx('bonk'); m.kx = ux * 620; m.ky = uy * 620; m.inv = 2.2; m.work = null; G.goal.bonk?.(); cam.shake = 11; text(m.x, m.y - m.r * 3, 'Bonk!', '#fff', 46); if (n) hint('Get your parts back!', 'back');
      }
    }
  }
  if (m.work) { // the screwdriver
    const k = m.work, b = k.b; k.k += dt * (1 + .15 * m.strong) / (b.boss ? 1 : .32 + b.r * .006);
    if (b.gone || dist(b, m) > m.r + b.r + 50 || !smaller(b)) m.work = null;
    else { if (rnd() < dt * 16) { Sound.fx('screw'); G.fx.push({ x: b.x + rnd(-b.r, b.r), y: b.y - b.r, vx: rnd(-160, 160), vy: rnd(-240, -80), life: .5, ic: 'nut', s: 9, a: 0 }); } if (k.k >= 1) { m.work = null; unscrewed(b); if (mode !== 'play') return; } }
  }
  if (G.t > 1) { const c = G.bots.filter(b => !b.gone && !b.grudge && !b.special && !b.boss); if (prey < Math.max(3, L.small - 2) || c.length < L.small) addBot(false); if (c.filter(b => b.r > m.base * 1.02).length < L.big && rnd() < dt * .35) addBot(true); while (c.length > L.small + L.big + 5) { const f = c.sort((a, b) => dist(b, m) - dist(a, m)).shift(); f.gone = true; } }

  // rocket fists
  for (const s of G.shots) {
    s.life -= dt; if (s.t && !s.t.gone) { const d = Math.hypot(s.t.x - s.x, s.t.y - s.t.r - s.y) || 1; s.dx = (s.t.x - s.x) / d; s.dy = (s.t.y - s.t.r - s.y) / d; if (d < s.t.r + 14) { s.life = 0; Sound.fx('bonk'); s.t.kx += s.dx * 380 * (s.t.boss ? .2 : 1); s.t.ky += s.dy * 380 * (s.t.boss ? .2 : 1); stun(s.t, 4); puff(s.x, s.y, 14, '#ffe03d', 320); text(s.x, s.y - 40, 'POW!', '#ffe03d', 48); if (!s.t.boss && !s.t.grudge) for (let i = 0; i < 3; i++) addPart(s.t.x, s.t.y, 2); } }
    if (G.humans.some(h => Math.hypot(h.x - s.x, h.y - 40 - s.y) < 60)) { s.life = 0; puff(s.x, s.y, 8, '#fff'); }
    s.x += s.dx * 620 * dt; s.y += s.dy * 620 * dt; G.fx.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: .3, col: '#ff9a2e', s: 10 });
  }

  // humans
  const hum = Math.min(8, save.items.length);
  for (const h of G.humans) {
    h.t += dt; h.cool -= dt; h.laugh = Math.max(0, (h.laugh || 0) - dt); h.shield = Math.max(0, (h.shield || 0) - dt); h.joy = Math.max(0, (h.joy || 0) - dt);
    const d = dist(h, m) - m.r, watch = d < 175 + hum * 9; h.lx = clamp((m.x - h.x) / 200, -1, 1);
    if (watch && !m.mimic && !m.sleep && !h.friend && !h.laugh && h.cool <= 0) h.worry += dt * L.rate * (.75 + hum * .1) * (m.giant ? 1.7 : 1) * (d < 70 ? 1.6 : 1); else h.worry = Math.max(0, h.worry - dt * .16);
    h.mood = h.joy || h.laugh || h.friend ? 'happy' : h.worry > .4 ? (hum > 3 ? 'jealous' : 'worried') : 'calm';
    if (h.worry > .4) hint(hum > 3 ? 'That human is jealous! Move away!' : 'That human is worried! Move away!', 'worry' + (hum > 3));
    if (h.worry >= 1) {
      h.worry = 0; h.zapT = .7; for (const o of G.humans) { o.cool = 8; o.worry = 0; } G.bolts.push({ a: { x: h.x + 25, y: h.y - 52 }, b: { x: m.x, y: m.y - m.r }, life: .6, col: RED });
      m.sleep = 2.8; m.giant = m.fly = m.boost = m.air = m.disco = m.magnet = m.bubble = 0; m.slam = false; m.work = null; lose(.15, 6); Sound.fx('off'); hint('Click! The human switched you off!');
    }
    h.zapT = Math.max(0, (h.zapT || 0) - dt);
    if ((h.tw -= dt) < 0) { h.tw = rnd(1.5, 4); const a = rnd(TAU); h.vx = Math.cos(a) * 38; h.vy = Math.sin(a) * 38; if (rnd() < .4) h.vx = h.vy = 0; }
    if (d < 62 && m.moving && !m.mimic && m.carry?.human !== h) { // step out of the robot's way, to whichever side is quicker
      const q = dist(h, m) || 1, nx = (h.x - m.x) / q, ny = (h.y - m.y) / q, side = (h.sideT = (h.sideT || 0) - dt) > 0 ? h.side : (h.sideT = 1.5, h.side = Math.sign(m.dx * ny - m.dy * nx) || 1), wall = h.y < 130 || h.y > L.h - 90 || h.x < 90 || h.x > L.w - 90;
      if (wall && h.sideT > 1.4) h.side = Math.sign((L.w / 2 - h.x) * -m.dy + (L.h / 2 - h.y) * m.dx) || side; h.x += (nx * .5 - m.dy * h.side) * 95 * dt; h.y += (ny * .5 + m.dx * h.side) * 95 * dt;
    }
    h.move = !watch && (h.vx || h.vy); if (h.move) { h.x += h.vx * dt; h.y += h.vy * dt; } bump(h, G.props); bump(h, G.terms); const e = inWorld(h); if (e) { h.vx *= -1; h.vy *= -1; }
    if (h.want && m.carry?.human === h && d < 60) {
      h.want = null; h.friend = true; h.joy = 3; h.worry = 0; m.carry = null; Sound.fx('human'); text(h.x, h.y - 110, 'Thank you!', '#fff', 38); heartPuff(h); for (let i = 0; i < 8; i++) addPart(h.x, h.y, 2); hint('You helped a human! Good robot!');
    }
  }
  for (const l of G.lost) if (!m.carry && !m.sleep && dist(l, m) < m.r + 50) { l.gone = true; m.carry = l; Sound.fx('human'); hint('You found it! Take it to the human!'); }

  // anthropizers
  for (const t of G.terms) {
    if (!t.on) continue; const d = dist(t, m); if (d < 330) hint('An anthropizer! Stand on it to be more human!', 'term');
    if (d < t.r + m.r * .6 + 22 && !up(m) && !m.sleep) {
      if (t.k === 0) Sound.fx('mimic'); t.k += dt / .8;
      if (t.k >= 1) {
        t.on = false; const fresh = !save.items.includes(t.item); if (fresh) { save.items.push(t.item); store(); } m.joy = 2; Sound.fx('human'); heartPuff(m); for (let i = 0; i < 5; i++) addPart(t.x, t.y, 2);
        text(m.x, m.y - m.r * 3.2, 'More human!', '#ffd1e6', 42); hint('You got ' + ITEM_NAMES[t.item] + '!'); for (const h of G.humans) if (!h.friend && dist(h, m) < 420) { h.worry = Math.min(.6, h.worry + .2); }
      }
    } else t.k = Math.max(0, t.k - dt);
  }

  // finishing
  if (G.goal.done() >= .999) openDoor();
  if (G.door.open && !m.sleep && dist({ x: G.door.x, y: G.door.y }, m) < 62 + m.r) return win();

  for (const f of G.fx) { f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; }
  for (const a of [G.texts, G.rings, G.bolts]) for (const o of a) o.life -= dt;
  for (const k of ['texts', 'rings', 'bolts', 'fx', 'shots']) G[k] = G[k].filter(o => o.life > 0);
  for (const k of ['bots', 'parts', 'food', 'lost', 'props']) G[k] = G[k].filter(o => !o.gone);
  if (G.fx.length > 220) G.fx.splice(0, G.fx.length - 220);

  // gentle teaching
  if (G.i === 0) {
    if (G.idle > 1.2 && !G.seen.tap) hint('Tap where you want to go!', 'tap');
    if (G.t > 9 && !G.seen.boosted && !G.hintT) hint('Tap tap! Quick! That makes you zoom!', 'zoom');
    if (G.t > 17 && !G.seen.did && !G.hintT) hint('Bump little robots to unscrew them!', 'scr');
  }
  const sp0 = G.bots.find(b => b.special); if (sp0 && G.t > 5) hint('Follow the arrow! Unscrew that robot to get its power!', 'spec');
  if (L.boss && !L.kind && G.t > 6) hint('Use your powers to make the king dizzy!', 'king');
  hud(danger);
}
const heartPuff = o => puff(o.x, o.y - 50, 7, null, 170, 'heart');
function hud(danger) {
  const m = G.me, f = clamp(G.goal.done(), 0, 1);
  $('fill').style.width = f * 100 + '%'; $('bar').classList.toggle('full', G.door.open);
  for (const p in btns) { const q = btns[p], c = m.cds[p] || 0; q.i.style.height = Math.min(1, c / cooldown(p)) * 100 + '%'; q.b.classList.toggle('want', danger && !c); }
}

/* ---------- drawing ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
function floor(c, L, x0, y0, x1, y1) {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(L.w, x1); y1 = Math.min(L.h, y1);
  c.fillStyle = L.a; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.save(); c.beginPath(); c.rect(0, 0, L.w, L.h); c.clip();
  const each = (s, f) => { for (let i = Math.floor(x0 / s); i <= x1 / s; i++) for (let j = Math.floor(y0 / s); j <= y1 / s; j++) f(i, j, i * s, j * s, hash(i, j)); };
  c.fillStyle = L.b; if (FLOORS[L.floor]) { FLOORS[L.floor](c, L, each, { x0, y0, x1, y1 }); c.restore(); return; }
  if (L.floor === 'planks') {
    for (let j = Math.floor(y0 / 80); j <= y1 / 80; j++) { if (j % 2) c.fillRect(x0, j * 80, x1 - x0, 80); c.fillStyle = '#d9902e'; c.fillRect(x0, j * 80, x1 - x0, 4); for (let i = Math.floor(x0 / 360); i <= x1 / 360 + 1; i++) c.fillRect(i * 360 + j % 3 * 120, j * 80, 4, 80); c.fillStyle = L.b; }
    const x = L.w / 2, y = L.h / 2 + 60; for (const [r, f] of [[330, '#2f7fd1'], [290, '#fff6dc'], [250, '#f2503b'], [120, '#ffe08a']]) circ(c, x, y, r, f, 0, r * .8); c.save(); c.translate(x, y); starPath(c, 5, 80, 38); c.fillStyle = '#fff6dc'; c.fill(); c.restore();
  } else if (L.floor === 'tiles') each(95, (i, j, x, y) => { if ((i + j) & 1) c.fillRect(x, y, 95, 95); });
  else if (L.floor === 'grass') {
    for (let j = Math.floor(y0 / 120); j <= y1 / 120; j++) if (j & 1) c.fillRect(x0, j * 120, x1 - x0, 120);
    c.strokeStyle = L.dark ? '#a8a47a' : '#f0dca0'; c.lineWidth = 110; c.beginPath(); c.moveTo(-50, L.h * .75); c.bezierCurveTo(L.w * .4, L.h * .95, L.w * .4, L.h * .25, L.w + 60, L.h * .4); c.stroke();
    each(130, (i, j, x, y, h) => { const px = x + h * 90, py = y + hash(j, i) * 90; if (h < .4) { for (let k = 0; k < 5; k++) circ(c, px + Math.cos(k * 1.257) * 8, py + Math.sin(k * 1.257) * 8, 6, h < .2 ? '#fff' : '#ffb3d9', 0); circ(c, px, py, 5, '#ffc83d', 0); } else line(c, [px - 8, py - 10, px, py, px + 3, py - 14, px + 6, py, px + 14, py - 9], '#4f9e35', 4); });
  } else if (L.floor === 'plates') each(150, (i, j, x, y, h) => { rr(c, x + 5, y + 5, 140, 140, 14, h < .5 ? L.a : L.b, 0); for (const a of [20, 130]) for (const b of [20, 130]) circ(c, x + a, y + b, 5, '#42347a', 0); if (h > .86) { rr(c, x + 40, y + 40, 70, 70, 10, '#42347a', 0); icon(c, 'zap', x + 75, y + 75, 24); } if (j % 4 === 1) { c.fillStyle = Math.floor(now * 6 - i) % 5 ? '#3f8fb8' : '#aef4ff'; c.fillRect(x, y + 70, 150, 10); } });
  else if (L.floor === 'road') {
    const s = 640; each(80, (i, j, x, y) => { if ((i + j) & 1) { c.fillStyle = '#0000000d'; c.fillRect(x, y, 80, 80); } });
    const hs = [], vs = []; for (let y = 430; y < L.h; y += s) hs.push(y); for (let x = 330; x < L.w; x += s) vs.push(x);
    c.fillStyle = L.dark ? '#a99ac4' : '#ffe0cc'; for (const y of hs) c.fillRect(0, y - 14, L.w, 188); for (const x of vs) c.fillRect(x - 14, 0, 188, L.h);
    c.fillStyle = L.b; for (const y of hs) c.fillRect(0, y, L.w, 160); for (const x of vs) c.fillRect(x, 0, 160, L.h);
    c.fillStyle = '#ffe08a'; for (const y of hs) for (let x = 0; x < L.w; x += 80) if (!vs.some(v => x > v - 110 && x < v + 180)) c.fillRect(x, y + 75, 45, 9); for (const x of vs) for (let y = 0; y < L.h; y += 80) if (!hs.some(v => y > v - 110 && y < v + 180)) c.fillRect(x + 75, y, 9, 45);
    c.fillStyle = '#fff'; for (const y of hs) for (const x of vs) for (let k = 0; k < 5; k++) { c.fillRect(x - 62, y + 10 + k * 31, 46, 17); c.fillRect(x + 176, y + 10 + k * 31, 46, 17); }
  } else if (L.floor === 'belts') {
    each(100, (i, j, x, y) => { if ((i + j) & 1) c.fillRect(x, y, 100, 100); });
    for (let y = 260; y < L.h; y += 480) { c.fillStyle = '#5a4470'; c.fillRect(0, y, L.w, 120); c.strokeStyle = '#7d649a'; c.lineWidth = 12; for (let x = Math.floor(x0 / 80) * 80 - 80 + (calm ? 0 : now * 75 % 80); x < x1 + 80; x += 80) { c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x + 32, y + 60); c.lineTo(x, y + 98); c.stroke(); } c.fillStyle = '#ffe03d'; c.fillRect(0, y - 10, L.w, 10); c.fillRect(0, y + 120, L.w, 10); }
  } else each(210, (i, j, x, y, h) => { const r = 24 + h * 55, px = x + 90 + hash(j, i) * 40, py = y + 90; circ(c, px, py + 5, r, '#e4d8fb', 0, r * .7); circ(c, px, py, r, L.b, 0, r * .66); circ(c, px, py + 5, r * .8, '#a692d6', 0, r * .48); });
  c.restore();
}
function botLook(b) {
  const T = b.grudge ? 0 : b.r < 21 ? 0 : b.r < 31 ? 1 : b.r < 46 ? 2 : b.r < 66 ? 3 : 4, m = G.me, d = dist(b, m) || 1;
  return { col: b.col, shape: b.shape, tier: T, t: b.t, move: b.v > 5 && !b.stun, mood: b.mood, lx: (m.x - b.x) / d, ly: (m.y - b.y) / d, crown: b.crown, party: b.dance > 0, powers: b.special ? [b.special] : [], glow: b.mood === 'angry' ? '#ffd23d' : '#fff', tint: b.frozen ? '#c8f0ff' : 0, lamp: b.mood === 'angry' ? RED : 0 };
}
function meLook(m, t) {
  return { col: RED, shape: 'box', tier: tierOf(m.p), t, move: m.moving, mood: m.sleep ? 'sleep' : m.inv > 1.6 && m.kx ? 'dizzy' : m.joy || m.work ? 'joy' : m.giant ? 'happy' : 'happy', lx: m.fx, ly: m.fy, items: save.items, powers: load, strong: m.strong, tool: true, flying: m.fly > 0, glow: '#8ff4ff', fat: m.giant ? .4 + .2 * (m.treats || 3) : 0, food: m.kind, tint: m.giant ? (m.treats > 4 && now * 6 % 2 < 1 ? '#fff' : m.kind === 'ice' ? '#8fd8f5' : '#ff8a3d') : 0 };
}
function at(c, o, z, fn, sx = 1, sy = 1) { c.save(); c.translate(o.x, o.y - z); c.scale(o.r * sx, o.r * sy); fn(); c.restore(); }
function drawGame() {
  const c = cx, L = G.L, m = G.me, min = Math.min(W, H * 1.15), wantZ = min / (400 + m.r * 5.6);
  cam.z += (wantZ - cam.z) * (cam.z === 1 ? 1 : .05); const z = cam.z, vw = W / z, vh = H / z;
  const lim = (v, s, w, top, bot) => s > w + top + bot ? (w + bot - top) / 2 : clamp(v, s / 2 - top, w - s / 2 + bot);
  const tx = lim(m.x + m.fx * 50, vw, L.w, 70, 70), ty = lim(m.y - 30 + m.fy * 40, vh, L.h, 90 + 80 / z, 60 + 100 / z); cam.x += (tx - cam.x) * .09; cam.y += (ty - cam.y) * .09;
  cam.shake *= .88; const q = calm ? 0 : cam.shake, ox = rnd(-q, q), oy = rnd(-q, q);
  c.fillStyle = L.wall; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2 + ox, H / 2 + oy); c.scale(z, z); c.translate(-cam.x, -cam.y);
  const x0 = cam.x - vw / 2, y0 = cam.y - vh / 2; rr(c, -26, -26, L.w + 52, L.h + 52, 40, '#fff6dc', 9); floor(c, L, x0, y0, x0 + vw, y0 + vh); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(0, 0, L.w, L.h);
  const see = o => o.x > x0 - 160 && o.x < x0 + vw + 160 && o.y > y0 - 100 && o.y < y0 + vh + 300;
  G.goal.under?.(c, { x0, y0, x1: x0 + vw, y1: y0 + vh });
  for (const p of G.pads) if (see(p)) { c.save(); c.translate(p.x, p.y); c.scale(p.r, p.r); PADS[p.kind](c, now + p.x, p.k, p.v); c.restore(); }
  if (m.disco) for (let i = 0; i < 9; i++) { const a = now * 1.3 + i * .7, q = 120 + i * 62; circ(c, m.x + Math.cos(a) * q, m.y + Math.sin(a) * q * .7, 58, BOTCOLS[(i + (now * 3 | 0)) % 7] + '77', 0, 36); }
  for (const b of G.bots) if (b.ph === 'aim' && see(b)) { c.setLineDash([26, 18]); line(c, [b.x, b.y, b.x + b.vx * 1400, b.y + b.vy * 1400], '#ff3d2eaa', 26); c.setLineDash([]); }
  // rings under robots: green means go, spiky red means run
  for (const b of G.bots) if (see(b)) {
    if (b.grudge) { shadow(c, b); continue; }
    c.save(); c.translate(b.x, b.y - 4); c.scale(1, .55);
    if (smaller(b)) { circ(c, 0, 0, b.r * 1.35, '#4dea8f99', 0); c.setLineDash([12, 9]); c.lineDashOffset = -now * 25; circ(c, 0, 0, b.r * 1.35, null, 5); c.setLineDash([]); }
    else { c.rotate(now * .7); starPath(c, 12, b.r * 1.65, b.r * 1.3); c.fillStyle = '#ff3d2ecc'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
    c.restore();
  }
  for (const o of [...G.props, ...G.terms, ...G.humans]) if (see(o)) shadow(c, o);
  shadow(c, m, up(m) ? .7 : 1);
  for (const p of G.parts) if (see(p)) { circ(c, p.x, p.y + 12, 12, '#0003', 0, 5); c.save(); c.translate(p.x, p.y - Math.abs(Math.sin(p.a * 1.5)) * 6); c.rotate(Math.sin(p.a) * .35); c.scale(15, 15); ICONS[p.kind](c); c.restore(); }
  for (const f of G.food) if (see(f)) { circ(c, f.x, f.y + 20, 18, '#0003', 0, 7); icon(c, f.kind, f.x, f.y - 6 + Math.sin(now * 3 + f.x) * 4, 25); }
  for (const v of G.veg) if (see(v)) { circ(c, v.x, v.y + 20, 17, '#0003', 0, 7); circ(c, v.x, v.y - 4, 31 + Math.sin(now * 4 + v.x) * 2, '#d8ffb088', 0); icon(c, v.kind, v.x, v.y - 5 + Math.sin(now * 3 + v.x) * 4, 23); }
  if (G.box && see(G.box)) { const b = G.box; c.save(); c.translate(b.x, b.y); c.rotate(now * .6); starPath(c, 10, 62 + Math.sin(now * 4) * 5, 38); c.fillStyle = '#e6ff9e99'; c.fill(); c.restore(); icon(c, 'lunchbox', b.x, b.y - 6 + Math.sin(now * 3) * 5, 32); }
  for (const l of G.lost) if (see(l)) { circ(c, l.x, l.y, 36 + Math.sin(now * 4) * 4, '#fff9', 0); icon(c, l.kind, l.x, l.y - 6, 26); }
  const all = [{ y: G.door.y, f: () => at(c, G.door, 0, () => drawDoor(c, G.door.open, now)) }];
  G.goal.items?.(all); for (const h of G.minis) all.push({ y: h.y, f: () => { shadow(c, h); at(c, h, 0, () => drawBot(c, { col: RED, shape: 'box', tier: 1, t: h.t, move: true, mood: 'joy', lx: h.lx, glow: '#8ff4ff', tool: true })); } });
  for (const o of G.props) if (see(o)) all.push({ y: o.y, f: () => at(c, o.hide ? { ...o, x: o.x + Math.sin(now * 22) * 3 * Math.max(0, Math.sin(now * 1.7 + o.x)) } : o, 0, () => PROPS[o.kind](c, o.v, now)) });
  for (const o of G.terms) if (see(o)) all.push({ y: o.y, f: () => at(c, o, 0, () => drawTerminal(c, { ...o, t: now })) });
  for (const b of G.bots) if (see(b)) all.push({ y: b.y, f: () => {
    const s = m.work?.b === b ? 1 - m.work.k * .25 : 1; c.save(); if (b.inv > 0 && now * 10 % 2 < 1) c.globalAlpha = .5; if (m.work?.b === b) c.translate(rnd(-3, 3), 0); at(c, b, 0, () => drawBot(c, botLook(b)), s, s); c.restore();
    if (b.frozen) { c.globalAlpha = .45; rr(c, b.x - b.r * 1.1, b.y - b.r * 2.7, b.r * 2.2, b.r * 2.8, b.r * .3, '#9fe8ff', 4); c.globalAlpha = 1; }
    const top = b.y - b.r * (b.r < 21 ? 2.1 : 3.1);
    if (b.special) { circ(c, b.x, top - 34 + Math.sin(now * 4) * 5, 30, '#fff', 5); icon(c, b.special, b.x, top - 34 + Math.sin(now * 4) * 5, 20); }
    else if (b.stun && !b.frozen) for (let i = 0; i < 3; i++) { const a = now * 4 + i * 2.1; c.save(); c.translate(b.x + Math.cos(a) * b.r * .8, top + b.r * .3 + Math.sin(a) * b.r * .2); starPath(c, 5, 11, 5); c.fillStyle = '#ffe03d'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore(); }
    else if (b.king && b.split === undefined) for (let i = 0; i < G.L.boss; i++) icon(c, 'nut', b.x + (i - (G.L.boss - 1) / 2) * 36, top - 40, i < b.hp ? 15 : 6);
  } });
  for (const h of G.humans) if (see(h)) all.push({ y: h.y, f: () => {
    at(c, h, 0, () => drawHuman(c, { ...h, legs: 0, remote: h.worry > .4 || h.zapT > 0 }), 1.05, 1.05); const y = h.y - 122;
    if (h.shield) { c.globalAlpha = h.shield; circ(c, h.x, h.y - 45, 78, '#ff7ab855', 6); heart(c, h.x, h.y - 135, 18, RED, 4); c.globalAlpha = 1; }
    else if (h.worry > .04) { circ(c, h.x, y, 27, '#fff', 4); c.beginPath(); c.moveTo(h.x, y); c.arc(h.x, y, 24, -Math.PI / 2, -Math.PI / 2 + TAU * h.worry); c.fillStyle = h.worry > .6 ? RED : '#ffc83d'; c.fill(); icon(c, 'off', h.x, y, h.worry > .6 ? 16 + Math.sin(now * 14) * 3 : 14); }
    else if (h.want) { circ(c, h.x, y - 6, 34, '#fff', 5); icon(c, h.want, h.x, y - 6, 21); }
    else if (h.friend) heart(c, h.x, y + Math.sin(now * 4) * 4, 13, RED, 4);
  } });
  all.push({ y: up(m) ? 1e5 : m.y, f: () => {
    const z = m.fly ? Math.min(1, m.fly * 2, ((m.fly0 || 4.2) - m.fly) * 3) * 70 : m.air ? Math.sin(m.air / m.air0 * Math.PI) * 130 : 0; c.save(); if (m.inv > 0 && !m.sleep && !m.bubble && !m.air && G.t > 2 && now * 9 % 2 < .9) c.globalAlpha = .45;
    const wob = m.giant ? 1 + Math.sin(now * (m.treats > 4 ? 26 : 8)) * (m.treats > 4 ? .07 : .04) : 1 + (m.joy ? Math.sin(now * 20) * .05 : 0);
    at(c, m, z, () => { if (m.sleep) c.rotate(.12); if (m.boost) c.rotate(m.dx * .16); m.mimic ? drawHuman(c, { t: now, move: m.moving, skin: '#c9d2e0', hair: '#c9d2e0', shirt: RED, legs: '#4a3a63', lx: m.fx, mood: 'calm', robotic: true }) : drawBot(c, meLook(m, now)); }, wob, 2 - wob); c.restore();
    if (m.bubble) { c.globalAlpha = m.bubble < 1.5 && now * 8 % 2 < 1 ? .25 : .6; circ(c, m.x, m.y - z - m.r * 1.25, m.r * 1.95, '#b8f0ff88', 5, m.r * 2 + Math.sin(now * 5) * 4); circ(c, m.x - m.r * .8, m.y - z - m.r * 2.2, m.r * .3, '#fff', 0, m.r * .2); c.globalAlpha = 1; }
    if (m.disco) icon(c, 'disco', m.x, m.y - z - m.r * 4 - 20, 34, now); if (m.magnet) icon(c, 'magnet', m.x + m.r * 1.3, m.y - z - m.r * 2, 28 + Math.sin(now * 14) * 3);
    const top = m.y - z - m.r * (tierOf(m.p) ? 3.1 : 2.2);
    if (m.carry) { circ(c, m.x, top - 30, 32, '#fff', 5); icon(c, m.carry.kind, m.x, top - 30, 21); }
    else if (m.flex) for (let i = 0; i < VEG.most; i++) { c.globalAlpha = i < m.strong ? 1 : .3; icon(c, VEG.kinds[i % 3], m.x + (i - 2) * 32, top - 24, 15); c.globalAlpha = 1; }
    else if (m.tick && !m.giant) { const k = m.juice >= m.ice ? 'juice' : 'ice'; for (let i = 0; i < 3; i++) { c.globalAlpha = i < m[k] ? 1 : .3; icon(c, k, m.x + (i - 1) * 38, top - 24, 17); } c.globalAlpha = 1; }
    if (m.sleep) for (let i = 0; i < 3; i++) label(c, 'z', m.x + 24 + i * 18, top + 10 - i * 20 - now * 20 % 12, 24 + i * 8, '#fff');
    if (m.work) { const b = m.work.b; c.save(); c.translate((b.x + m.x) / 2, (b.y + m.y) / 2 - m.r * .9); c.rotate(Math.atan2(b.y - m.y, b.x - m.x) - Math.PI / 2); c.scale(28 * (Math.cos(now * 25) > 0 ? 1 : .8), 34); ICONS.driver(c); c.restore(); c.beginPath(); c.arc(b.x, b.y - b.r, b.r * 1.5 + 8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, m.work.k)); c.lineCap = 'round'; c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = '#4dea8f'; c.stroke(); }
  } });
  all.sort((a, b) => a.y - b.y).forEach(o => o.f(c));
  if (L.dark) { c.restore(); drawDark(c, z); c.save(); c.translate(W / 2 + ox, H / 2 + oy); c.scale(z, z); c.translate(-cam.x, -cam.y); }
  for (const s of G.shots) { c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.dy, s.dx)); c.scale(28, 28); ICONS.punch(c); c.restore(); }
  for (const r of G.rings) { const k = 1 - r.life / .6; c.globalAlpha = 1 - k; circ(c, r.x, r.y, r.r + (r.R - r.r) * k, r.col + '66', 0); c.lineWidth = 12; c.strokeStyle = r.col; c.stroke(); c.globalAlpha = 1; }
  for (const b of G.bolts) { const p = []; for (let i = 0; i <= 7; i++) { const k = i / 7, j = i && i < 7 ? 20 : 0; p.push(b.a.x + (b.b.x - b.a.x) * k + rnd(-j, j), b.a.y + (b.b.y - b.a.y) * k + rnd(-j, j)); } line(c, p, INK, 18); line(c, p, b.col || '#ffe03d', 11); line(c, p, '#fff', 4); }
  for (const f of G.fx) { c.globalAlpha = Math.min(1, f.life * 3); if (f.ic) icon(c, f.ic, f.x, f.y, f.s * 1.2); else circ(c, f.x, f.y, f.s, f.col, 0); } c.globalAlpha = 1;
  for (const t of G.texts) { c.globalAlpha = Math.min(1, t.life * 2); label(c, t.s, t.x, t.y - (1.3 - t.life) * 45, t.size, t.col); } c.globalAlpha = 1;
  c.restore(); if (mode === 'play') guideArrow(c, z); 
}
const shadow = (c, o, k = 1) => circ(c, o.x, o.y, o.r * 1.05 * k, '#2b1b3d38', 0, o.r * .42 * k);
function label(c, s, x, y, size, col) { c.font = `400 ${size}px "Lilita One","Arial Rounded MT Bold",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * .28; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function guideArrow(c, z) {
  const m = G.me; let t = null, ic = '';
  const sp = G.bots.find(b => b.special), goal = G.door.open ? null : G.goal.target();
  if (G.door.open) { t = G.door; ic = 'door'; } else if (m.carry) { t = m.carry.human; ic = m.carry.kind; } else if (sp) { t = sp; ic = sp.special; } else if (goal) { t = goal.o; ic = goal.ic; }
  else if (G.L.type !== 'paint') { t = near(G.bots.filter(b => !b.grudge && smaller(b)), m); ic = 'driver'; }
  if (t) {
    const x = (t.x - cam.x) * z + W / 2, y = (t.y - 40 - cam.y) * z + H / 2, a0 = 56, top = 130, bot = H - (load.length ? 170 : 80);
    if (x < 10 || x > W - 10 || y < 60 || y > H - 50) {
      const px = clamp(x, a0, W - a0), py = clamp(y, top, Math.max(top, bot)), a = Math.atan2(y - py, x - px), k = 1 + Math.sin(now * 6) * .07; c.save(); c.translate(px, py); c.scale(k, k); c.save(); c.rotate(a); poly(c, [20, -26, 50, 0, 20, 26], '#fff', 6); c.restore(); circ(c, 0, 0, 30, '#fff', 6); icon(c, ic, 0, 0, 19); c.restore();
    }
  }
  if (G.i === 0 && !m.dx && !m.dy) { const k = now % 1.2, d = Math.min(1, k * 2); c.save(); c.translate(W / 2 + Math.min(120, W * .3), H / 2 - 40); circ(c, 0, -30, 14 + k * 38, null, 5); c.translate(0, (1 - d) * 26); c.scale(42, 42); ICONS.hand(c); c.restore(); }
}
// Dance floor behind the menus
function drawStage() {
  const c = cx, L = levelAt(mode === 'title' ? 0 : card?.level ?? G.i), party = mode === 'party', bg = mode === 'title' ? ['#ffb627', '#ff9d1f'] : party ? ['#ff7ab8', '#ff5aa3'] : [L.a, L.b];
  c.fillStyle = bg[0]; c.fillRect(0, 0, W, H);
  const top = ($('words').textContent ? $('words') : $('title')).getBoundingClientRect().bottom + 12, low = ($('levels').children.length ? $('levels') : $('row')).getBoundingClientRect().top - 14, fy = low - 6, hgt = Math.max(60, fy - top), mid = fy - hgt * .45;
  c.save(); c.translate(W / 2, mid); c.rotate(calm ? 0 : now * .12); c.fillStyle = bg[1]; const R = Math.hypot(W, H); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, i * TAU / 12, (i + .5) * TAU / 12); c.fill(); } c.restore();
  c.fillStyle = '#2b1b3d'; c.beginPath(); c.ellipse(W / 2, H + 40, W * .9, H + 40 - fy + 22, 0, 0, TAU); c.fill(); c.fillStyle = mode === 'title' ? RED : L.wall; c.beginPath(); c.ellipse(W / 2, H + 46, W * .9, H + 40 - fy + 18, 0, 0, TAU); c.fill();
  const r = Math.min(W * .19, hgt / 3.75), far = Math.min(3.1 * r, W * .39), pal = mode === 'title' || party, look = { col: RED, shape: 'box', tier: 4, t: now, move: true, mood: 'joy', items: save.items, powers: load.length ? load : save.powers, tool: true, party: true, glow: '#8ff4ff', lx: Math.sin(now * 2) };
  const put = (x, y, s, f) => { circ(c, x, y, s * 1.1, '#2b1b3d55', 0, s * .3); c.save(); c.translate(x, y - Math.abs(Math.sin(now * 7)) * s * .16); c.scale(s, s); f(); c.restore(); };
  if (hgt < 90) return; // no room for a picture on a sideways phone
  if (pal) {
    [[-1, .5, 3, 'dome', '#3b9ae8'], [-.6, .38, 0, 'wide', '#ffe08a'], [.62, .36, 0, 'dome', '#a77bea'], ...(party && G.i ? [] : [[1, .55, 1, 'can', '#35c26b']])].forEach(([x, s, T, shape, col], i) => put(W / 2 + x * far, fy + (T ? 0 : r * .25), r * s, () => drawBot(c, { col, shape, tier: T, t: now + i * .3, move: true, mood: 'joy', party: true })));
    if (party && G.i > 0) put(W / 2 + far * .95, fy, r * .55, () => drawHuman(c, { skin: '#c98a5a', hair: '#1f1a2b', shirt: '#ffc83d', style: 2, mood: 'happy', t: now, move: true }));
    put(W / 2, fy, r, () => drawBot(c, look));
    if (party) for (let i = 0; i < 46; i++) { const x = hash(i, 1) * W, y = (hash(i, 2) * H + now * (60 + hash(i, 3) * 90)) % (H + 20) - 10; c.save(); c.translate(x, y); c.rotate(now * 3 + i); c.fillStyle = BOTCOLS[i % 7]; c.fillRect(-6, -4, 13, 8); c.restore(); }
  } else {
    const s = r * 1.05, tight = Math.min(W * .24, r * 2.2); put(W / 2 - tight, fy, s, () => drawBot(c, { ...look, tier: card.power ? 3 : 1 }));
    const x = W / 2 + tight, y = fy - s * 1.6 + Math.sin(now * 3) * 5; circ(c, x, y, s * 1.35, '#fff', 6); icon(c, card.pic, x, y, s * .88, 0);
  }
}

/* ---------- screens ---------- */
let goFn = null, altFn = null;
function screen(m, title, words, go, fn, alt, afn) {
  mode = m; held = null; $('screen').hidden = false; $('hud').hidden = true; $('title').textContent = title; $('words').textContent = words; $('go').textContent = go; goFn = fn; $('alt').hidden = !alt; $('alt').textContent = alt || ''; altFn = afn; $('levels').replaceChildren(); $('hint').classList.remove('on'); $('levels').className = m; Sound.playing = m !== 'pause'; Sound.propeller(false); if (m === 'title' || m === 'party') Sound.song = 6;
}
function title() {
  card = null; sel = save.level; screen('title', 'Robo Boogie', '', 'Play', () => intro(sel));
  if (save.level > 0) for (let i = 0; i <= LEVELS.length; i++) { // the last button is the never-ending game
    const b = document.createElement('button'), n = i === LEVELS.length ? Math.max(i, save.level) : i; b.textContent = i === LEVELS.length ? '\u221e' : i + 1; b.setAttribute('aria-label', i === LEVELS.length ? 'Endless levels' : 'Level ' + (i + 1) + ', ' + LEVELS[i].name); b.disabled = i > save.level; b.classList.toggle('on', n === sel); b.style.setProperty('--c', i < LEVELS.length ? (LEVELS[i].type === 'boss' ? '#ff7ab8' : LEVELS[i].a) : '#ffc83d');
    b.onclick = () => { sel = n; for (const k of $('levels').children) k.classList.toggle('on', k === b); Sound.start(); Sound.fx('part'); }; $('levels').append(b);
  }
}
function intro(i) { const L = levelAt(i); Sound.song = L.song; pickLoad(L); card = { level: i, pic: L.pic }; screen('intro', L.name, L.say, 'Go!', () => { newLevel(i); play(); }); if (save.powers.length > 4) picker(); say(L.name + '! ' + L.say, true); }
// Choose which four powers to bring. Tapping a fifth swaps out the oldest.
function picker() {
  $('levels').replaceChildren(); for (const p of save.powers) {
    const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 180; drawPower(c, p); b.append(c); b.setAttribute('aria-label', POWERS[p].name); b.setAttribute('aria-pressed', load.includes(p)); b.classList.toggle('on', load.includes(p));
    b.onclick = () => { load = load.includes(p) ? load.filter(q => q !== p) : [...load, p].slice(-4); Sound.start(); Sound.fx('part'); picker(); }; $('levels').append(b);
  }
}
function barIcon(ic) { const c = $('barB').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 96, 96); if (ic) { circ(c, 48, 48, 41, '#fff', 6); icon(c, ic, 48, 48, 27); } else { c.translate(48, 90); c.scale(27, 27); drawBot(c, { col: '#35c26b', shape: 'box', tier: 4, mood: 'joy', glow: '#8ff4ff' }); } }
function play() { if (G.me.fly) Sound.propeller(true); mode = 'play'; $('screen').hidden = true; $('hud').hidden = false; Sound.playing = true; hud(false); }
function pause() { screen('pause', 'Nap time', '', 'Play', play, 'Home', title); }
function winPower(p) {
  const fresh = !has(p); if (fresh) save.powers.push(p); else save.up[p] = Math.min(3, stars(p) + 1); if (G.L.up === p && !fresh) save.got.push(G.i);
  if (!load.includes(p)) load = [...load, p].slice(-4); store(); drawPowers(); showCard(p, fresh);
}
function showCard(p, fresh = true) { const words = fresh ? POWERS[p].say : POWER_UP; card = { level: G.i, pic: p, power: p }; screen('card', POWERS[p].name + '!', words, 'Yes!', () => { G.me.inv = 2; play(); }); Sound.fx('win'); say(words, true); }
function win() {
  const next = G.i + 1; if (next > save.level) { save.level = next; store(); }
  const last = G.i === LEVELS.length - 1, w = last ? 'You beat Mega Clank! Everybody boogie!' : G.L.boss ? 'You beat the boss! Everybody boogie!' : pick(['You did it! Boogie time!', 'Super robot! Dance, dance!', 'Hooray! Do the robo boogie!']);
  screen('party', last ? 'Champion!' : 'Hooray!', w, 'Next', () => intro(next), 'Home', title); Sound.fx('win'); Sound.fx('cheer'); say(w, true);
}
$('go').onclick = () => { Sound.start(); $('go').blur(); const f = goFn; if (f) f(); };
$('alt').onclick = () => { $('alt').blur(); altFn?.(); };
$('pause').onclick = () => { $('pause').blur(); if (mode === 'play') pause(); };
function muteIcon() { $('mute').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z" fill="currentColor"/>' + (save.muted ? '<path d="M16 9l5 6M21 9l-5 6"/>' : '<path d="M16 9q2 3 0 6M19 6.500q4 5.500 0 11"/>') + '</svg>'; Sound.setMuted(save.muted); }
$('mute').onclick = () => { save.muted = !save.muted; store(); $('mute').blur(); muteIcon(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); Sound.hush(); Sound.ctx?.suspend(); } else Sound.ctx?.resume(); });

function resize() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cam.z = 1; }
addEventListener('resize', resize); resize(); muteIcon();
{ const c = $('barA').getContext('2d'); c.translate(48, 90); c.scale(32, 32); drawBot(c, { col: RED, shape: 'box', tier: 0, mood: 'joy', glow: '#8ff4ff' }); }
title();
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (mode === 'play') update(dt); else if (mode !== 'pause') now += dt;
  if (mode === 'play' || mode === 'pause') { drawGame(); if (mode === 'pause') { cx.fillStyle = '#2b1b3daa'; cx.fillRect(0, 0, W, H); } } else drawStage();
}
requestAnimationFrame(frame);
