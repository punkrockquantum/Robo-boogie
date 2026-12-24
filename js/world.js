// What fills the bar in each kind of level, plus things on the floor, bosses and the newer powers.
const near = (list, o) => list.reduce((a, b) => !a || dist(b, o) < dist(a, o) ? b : a, null);
const up = m => m.fly > 0 || m.air > 0;
const stars = p => save.up[p] || 1; // 1 to 3
const more = p => 1 + .35 * (stars(p) - 1);
const cooldown = p => POWERS[p].cd * [1, .85, .7][stars(p) - 1];
const praise = () => hint(pick(['Well done!', 'You got one!', 'Super!', 'Yes! Keep going!']));

/* Each goal: icon at the end of the bar, init, step(dt), done() from 0 to 1, target() for the arrow, under(c) and items(all) for drawing. */
const GOALS = {
  grow: { done: () => G.me.p / G.L.goal, target: () => null },
  boss: { icon: 'crown', done: () => 1 - G.bossLeft / G.L.boss, target() {
    const m = G.me, b = near(G.bots.filter(b => b.boss), m); if (!b) return null;
    if (smaller(b) || G.L.kind === 'charge') return { o: b, ic: 'driver' };
    return { o: b, ic: load.find(p => ['zap', 'punch', 'burp', 'freeze', 'stomp', 'disco', 'shrink'].includes(p)) || 'crown' }; // make it dizzy first
  } },
  help: { icon: 'heart', done: () => G.humans.filter(h => h.friend).length / G.L.count, target() { const l = near(G.lost, G.me); return l && { o: l, ic: l.kind }; } },
  football: {
    icon: 'ball', init() { G.score = 0; G.balls = []; for (let i = 0; i < G.L.balls; i++) this.ball(i); }, done: () => G.score / G.L.count,
    ball(i) { G.balls.push({ x: G.L.w / 2 + (G.L.balls > 1 ? (i % 2 ? 130 : -130) : 0), y: G.L.h / 2 - 110, vx: 0, vy: 0, r: 34, a: 0 }); },
    target() { const b = near(G.balls, G.me); return b && { o: b, ic: 'ball' }; },
    step(dt) {
      const L = G.L, m = G.me;
      for (const b of G.balls) {
        const drag = 1 - dt * (L.slip ? .35 : .75); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt / b.r;
        const d = dist(b, m) || 1, R = m.r * .8 + b.r;
        if (d < R && !up(m)) { // kicks bend a little towards the nearest goal
          let nx = (b.x - m.x) / d, ny = (b.y - m.y) / d; const gx = b.x < L.w / 2 ? 0 : L.w, q = Math.hypot(gx - b.x, L.h / 2 - b.y) || 1; if (nx * (gx - b.x) + ny * (L.h / 2 - b.y) > 0 || Math.abs(b.x - gx) > 500) { nx = nx * .5 + (gx - b.x) / q * .5; ny = ny * .5 + (L.h / 2 - b.y) / q * .5; }
          b.x = m.x + (b.x - m.x) / d * R; b.y = m.y + (b.y - m.y) / d * R; const s = m.boost ? 640 : 400; b.vx = nx * s; b.vy = ny * s; if (!(b.t > G.t)) { Sound.fx('kick'); b.t = G.t + .3; puff(b.x, b.y, 4, '#fff'); }
        }
        for (const o of [...G.bots, ...G.humans]) { const d = dist(b, o) || 1; if (d < o.r * .8 + b.r) { b.x = o.x + (b.x - o.x) / d * (o.r * .8 + b.r); b.y = o.y + (b.y - o.y) / d * (o.r * .8 + b.r); b.vx += (b.x - o.x) / d * 60; b.vy += (b.y - o.y) / d * 60; } }
        const h = bump({ r: 0, get x() { return b.x; }, set x(v) { b.x = v; }, get y() { return b.y; }, set y(v) { b.y = v; } }, G.props, b.r); if (h) { const k = b.vx * h.nx + b.vy * h.ny; if (k < 0) { b.vx -= 1.8 * k * h.nx; b.vy -= 1.8 * k * h.ny; } }
        if ((b.x < 74 || b.x > L.w - 74) && Math.abs(b.y - L.h / 2) < 185) {
          G.score++; b.gone = true; Sound.fx('whistle'); Sound.fx('cheer'); text(b.x < 99 ? 170 : L.w - 170, L.h / 2 - 60, 'GOAL!', '#ffe03d', 74); puff(b.x, b.y, 30, '#ffe03d', 420, 'star'); m.joy = 2; cam.shake = 8; for (const o of G.humans) { o.joy = 2.5; o.worry = 0; } for (let i = 0; i < 4; i++) addPart(b.x, b.y, 2); hint('Goal! What a kick!'); continue;
        }
        if (b.x < 60) { b.x = 60; b.vx = Math.abs(b.vx) + 60; } if (b.x > L.w - 60) { b.x = L.w - 60; b.vx = -Math.abs(b.vx) - 60; } if (b.y < 100) { b.y = 100; b.vy = Math.abs(b.vy) + 60; } if (b.y > L.h - 60) { b.y = L.h - 60; b.vy = -Math.abs(b.vy) - 60; }
      }
      const n = G.balls.length; G.balls = G.balls.filter(b => !b.gone); for (let i = G.balls.length; i < n; i++) this.ball(i);
    },
    under(c) { for (const s of [0, 1]) { const x = s ? G.L.w - 74 : 0, y = G.L.h / 2 - 185; c.fillStyle = '#ffffff66'; c.fillRect(x, y, 74, 370); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 74; i += 18) { c.moveTo(x + i, y); c.lineTo(x + i, y + 370); } for (let i = 0; i <= 370; i += 18) { c.moveTo(x, y + i); c.lineTo(x + 74, y + i); } c.stroke(); const px = s ? G.L.w - 74 : 74; line(c, [px, y, px, y + 370], INK, 20); line(c, [px, y, px, y + 370], RED, 10); } },
    items(all) { for (const b of G.balls) all.push({ y: b.y, f(c) { circ(c, b.x, b.y, b.r, '#0003', 0, b.r * .4); c.save(); c.translate(b.x, b.y - b.r * .8); c.rotate(b.a); c.scale(b.r * 1.2, b.r * 1.2); ICONS.ball(c); c.restore(); } }); },
  },
  flags: {
    icon: 'flag', init() { G.got = 0; G.flag = freeSpot(30, 420); G.rival = { ...freeSpot(24, 250), r: 26, t: 0, lx: 1, ly: 0 }; }, done: () => G.got / G.L.count, target: () => ({ o: G.flag, ic: 'flag' }),
    next(c) { puff(G.flag.x, G.flag.y - 30, 16, c, 280); G.flag = freeSpot(30, 480); },
    step(dt) {
      const m = G.me, r = G.rival, f = G.flag, d = dist(r, f) || 1; r.wait = Math.max(0, (r.wait || 0) - dt); r.t += dt; r.lx = (f.x - r.x) / d; r.ly = (f.y - r.y) / d;
      if (!r.wait) { const v = 92 + Math.min(30, G.i); r.x += r.lx * v * dt; r.y += r.ly * v * dt; const h = bump(r, G.props); if (h) { r.x -= h.ny * v * .8 * dt; r.y += h.nx * v * .8 * dt; } }
      if (dist(f, m) < m.r + 34 && !m.sleep) { G.got++; Sound.fx('win'); text(f.x, f.y - 90, G.got + '!', '#ffe03d', 70); m.joy = 1; for (let i = 0; i < 4; i++) addPart(f.x, f.y, 2); r.wait = 1.6; this.next(RED); if (G.got < G.L.count) praise(); }
      else if (d < 34) { Sound.fx('no'); text(r.x, r.y - 90, 'Mine!', '#8fd0ff', 40); r.wait = 3; this.next('#3b9ae8'); hint('Quick! Get the next flag!', 'slow'); }
    },
    under(c) { const f = G.flag; circ(c, f.x, f.y, 46 + Math.sin(now * 5) * 6, '#fff8', 0, 26); },
    items(all) { const f = G.flag, r = G.rival; all.push({ y: f.y, f: c => icon(c, 'flag', f.x + 14, f.y - 48 + Math.sin(now * 4) * 3, 50) }, { y: r.y, f: c => { shadow(c, r); at(c, r, 0, () => drawBot(c, { col: '#3b6fe8', shape: 'dome', tier: 2, t: r.t, move: !r.wait, mood: r.wait ? 'scared' : 'happy', lx: r.lx, ly: r.ly, items: ['phones'] })); } }); },
  },
  lamps: {
    icon: 'lamp', init() { G.lamps = []; for (let i = 0; i < G.L.count; i++) { const p = freeSpot(24, 230, 60) || freeSpot(24, 200); G.lamps.push({ ...p, r: 24, on: 0 }); } }, done: () => G.lamps.filter(l => l.on).length / G.lamps.length,
    target() { const l = near(G.lamps.filter(l => !l.on), G.me); return l && { o: l, ic: 'lamp' }; },
    step() { const m = G.me; for (const l of G.lamps) if (!l.on && !m.sleep && dist(l, m) < m.r + 40) { l.on = G.t; Sound.fx('on'); Sound.fx('human'); m.joy = 1; puff(l.x, l.y - 90, 18, '#ffe03d', 300); for (let i = 0; i < 3; i++) addPart(l.x, l.y, 2); if (this.done() < 1) praise(); } },
    items(all) { for (const l of G.lamps) all.push({ y: l.y, f(c) { if (l.on) { const g = c.createRadialGradient(l.x, l.y - 100, 8, l.x, l.y - 100, 110); g.addColorStop(0, '#fff3a8cc'); g.addColorStop(1, '#fff3a800'); c.fillStyle = g; c.fillRect(l.x - 110, l.y - 210, 220, 220); } circ(c, l.x, l.y, 26, '#0003', 0, 10); line(c, [l.x, l.y, l.x, l.y - 80], INK, 15); line(c, [l.x, l.y, l.x, l.y - 80], '#c9d2e0', 7); circ(c, l.x, l.y - 98, 25, l.on ? '#ffe03d' : '#6b6488', 5); if (!l.on && now * 2 % 2 < 1) circ(c, l.x, l.y - 98, 10, '#fff8', 0); } }); },
    lights: () => G.lamps.filter(l => l.on).map(l => [l.x, l.y - 60, 250]),
  },
  paint: {
    icon: 'brush', init() { const s = this.s = 60, L = G.L; G.cols = Math.ceil(L.w / s); G.grid = new Float32Array(G.cols * Math.ceil(L.h / s)); G.done = 0; }, done: () => G.done / G.grid.length / G.L.count, target: () => null,
    step() { const m = G.me, s = this.s, R = m.r + 42; if (m.sleep || !m.moving) return; for (let i = Math.max(0, (m.x - R) / s | 0); i <= Math.min(G.cols - 1, (m.x + R) / s | 0); i++) for (let j = Math.max(0, (m.y - R) / s | 0); j <= Math.min(G.grid.length / G.cols - 1, (m.y + R) / s | 0); j++) { const k = j * G.cols + i; if (!G.grid[k] && Math.hypot((i + .5) * s - m.x, (j + .5) * s - m.y) < R) { G.grid[k] = 1 + (G.t * 40) % 360; G.done++; if (G.done % 6 === 0) { Sound.fx('splat'); puff(m.x, m.y, 2, `hsl(${G.grid[k]},90%,65%)`); } if (G.done % 60 === 0) { praise(); m.joy = .8; } } } },
    under(c, b) { const s = this.s; for (let j = Math.max(0, b.y0 / s | 0); j < Math.min(G.grid.length / G.cols, b.y1 / s + 1); j++) for (let i = Math.max(0, b.x0 / s | 0); i < Math.min(G.cols, b.x1 / s + 1); i++) { const v = G.grid[j * G.cols + i]; if (v) { c.fillStyle = `hsl(${v},88%,${64 + Math.sin(now * 3 + i + j) * 4}%)`; c.beginPath(); c.roundRect(i * s - 3, j * s - 3, s + 6, s + 6, 16); c.fill(); } } },
  },
  seek: {
    icon: 'seek', init() { G.found = 0; const p = [...G.props].sort(() => Math.random() - .5).slice(0, G.L.count); G.total = p.length; for (const o of p) o.hide = { col: pick(BOTCOLS), shape: pick(SHAPES) }; G.friends = []; }, done: () => G.found / G.total,
    target() { const o = near(G.props.filter(o => o.hide), G.me); return o && { o, ic: 'seek' }; },
    find(o) { if (!o.hide) return; const m = G.me; G.found++; G.friends.push({ x: o.x, y: o.y + o.r, r: 24, t: 0, ...o.hide }); o.hide = null; Sound.fx('giggle'); Sound.fx('win'); text(o.x, o.y - o.r * 2.6, 'Peekaboo!', '#ffe03d', 46); puff(o.x, o.y - o.r, 20, '#ffe03d', 320, 'star'); m.joy = 1; for (let i = 0; i < 4; i++) addPart(o.x, o.y, 2); if (this.done() < 1) hint('Peekaboo! You found me!'); },
    step(dt) { const m = G.me; for (const o of G.props) if (o.hide && dist(o, m) < m.r * .8 + o.r + 8 && !up(m)) this.find(o); for (const f of G.friends) f.t += dt; G.friends = G.friends.filter(f => f.t < 5); },
    items(all) { for (const f of G.friends) all.push({ y: f.y, f: c => at(c, f, Math.abs(Math.sin(f.t * 7)) * 22, () => drawBot(c, { ...f, tier: 1, mood: 'joy', party: true, move: true })) }); for (const o of G.props) if (o.hide && Math.sin(now * 1.7 + o.x) > .2) all.push({ y: o.y - 1, f: c => at(c, { x: o.x + o.r * .75, y: o.y - o.r * .5, r: o.r * .6 }, 0, () => drawBot(c, { ...o.hide, tier: 0, t: now, mood: 'joy' })) }); },
  },
  rescue: {
    icon: 'baby', init() { G.babies = []; G.trail = []; for (let i = 0; i < G.L.count; i++) G.babies.push({ ...freeSpot(20, 330), r: 17, col: BOTCOLS[i % 7], shape: pick(SHAPES), t: rnd(9), k: 0 }); }, done: () => G.babies.filter(b => b.k).length / G.babies.length,
    target() { const b = near(G.babies.filter(b => !b.k), G.me); return b && { o: b, ic: 'baby' }; },
    step(dt) {
      const m = G.me, tr = G.trail; if (!tr.length || dist(tr[0], m) > 6) { tr.unshift({ x: m.x, y: m.y }); if (tr.length > 400) tr.pop(); }
      let n = 0; for (const b of G.babies) {
        b.t += dt; if (b.k) { const p = tr[Math.min(tr.length - 1, Math.round((m.r + 22 + n++ * 38) / 6))]; b.x += (p.x - b.x) * Math.min(1, dt * 8); b.y += (p.y - b.y) * Math.min(1, dt * 8); continue; }
        if (G.L.belts && onBelt(b)) { b.x += G.L.belts * .5 * dt; if (b.x > G.L.w - 30) b.x = 40; }
        if (dist(b, m) < m.r + 48 && !m.sleep && !(b.wait > G.t)) { b.k = 1; Sound.fx('giggle'); text(b.x, b.y - 50, 'Yay!', '#ffe03d', 40); puff(b.x, b.y - 20, 8, null, 170, 'heart'); m.joy = 1; for (let i = 0; i < 3; i++) addPart(b.x, b.y, 2); if (this.done() < 1) praise(); }
        else if (dist(b, m) < 420 && (b.cry = (b.cry || 0) - dt) < 0) { b.cry = 5; Sound.fx('cry'); }
      }
    },
    bonk() { const b = G.babies.filter(b => b.k).pop(); if (b && !G.door.open) { b.k = 0; b.wait = G.t + 1.5; b.cry = 1; } },
    items(all) { for (const b of G.babies) all.push({ y: b.y, f(c) { shadow(c, b); at(c, b, 0, () => drawBot(c, { col: b.col, shape: b.shape, tier: 0, t: b.t, move: b.k && G.me.moving, mood: b.k ? 'joy' : 'scared', party: !!b.k })); if (!b.k) { const y = b.y - 62 + Math.sin(now * 4) * 4; circ(c, b.x, y, 21, '#fff', 4); icon(c, 'heart', b.x, y, 13); } } }); },
    lights: () => G.babies.map(b => [b.x, b.y, 90]),
  },
};

/* ---------- the floor ---------- */
const onBelt = o => o.y > 260 && (o.y - 260) % 480 < 120;
function addPads() {
  G.pads = []; const place = r => freeSpot(r, 170, 60) || freeSpot(r, 120);
  for (const k in G.L.pads || {}) for (let i = 0; i < G.L.pads[k]; i++) { const r = { jump: 46, zoom: 48, portal: 46, goo: rnd(60, 85), hot: rnd(48, 74) }[k], p = { ...place(r), r, kind: k, k: 0, v: i >> 1 & 1 }; if (k === 'portal' && i % 2) { const q = G.pads[G.pads.length - 1]; p.to = q; q.to = p; } G.pads.push(p); }
}
function stepWorld(dt) {
  const m = G.me, L = G.L; m.slow = 1;
  for (const p of G.pads) {
    p.k = Math.max(0, p.k - dt * 2); p.cool = Math.max(0, (p.cool || 0) - dt); if (up(m) || m.sleep || p.cool || Math.hypot(p.x - m.x, (p.y - m.y) * 1.4) > p.r * .85 + m.r * .25) continue;
    if (p.kind === 'jump') { m.air = m.air0 = 1.15; p.k = 1; m.work = null; Sound.fx('boing'); text(p.x, p.y - 80, 'Boing!', '#fff', 40); hint('Boing! You can jump over things!', 'jump'); if (!m.dx && !m.dy) m.dx = 1; }
    if (p.kind === 'zoom') { if (!m.boost) Sound.fx('boost'); m.boost = 1.1; p.cool = 1; if (!m.dx && !m.dy) m.dx = 1; }
    if (p.kind === 'portal') { puff(m.x, m.y, 16, '#c9b0ff', 300); m.x = p.to.x; m.y = p.to.y; p.cool = p.to.cool = 2; m.work = null; cam.x += (m.x - cam.x) * .85; cam.y += (m.y - cam.y) * .85; Sound.fx('shrink'); puff(m.x, m.y, 16, '#ff9ecb', 300); hint('Whee! A magic hole!', 'hole'); if (G.trail) G.trail = [{ x: m.x, y: m.y }]; }
    if (p.kind === 'goo') { m.slow = .45; hint('Sticky honey! That slows you down!', 'goo'); }
    if (p.kind === 'hot') { const d = dist(m, p) || 1, k = m.dx || m.dy ? [m.dx, m.dy] : [(m.x - p.x) / d, (m.y - p.y) / d]; m.air = m.air0 = .6; m.kx = k[0] * 220; m.ky = k[1] * 220; Sound.fx('boing'); text(m.x, m.y - m.r * 3, 'Hot! Hot!', '#ffd23d', 42); puff(p.x, p.y, 12, '#ff9a2e', 300); m.joy = .5; }
  }
  if (L.belts && !up(m)) for (const o of [m, ...G.bots, ...G.food, ...G.parts]) if (onBelt(o)) { o.x += L.belts * dt; if ((o.kind || o.special) && o.x > L.w - 26) o.x = 30; }
  if (L.drift) { m.x += Math.sin(G.t * .7) * L.drift * dt; m.y += Math.cos(G.t * .5) * L.drift * dt; }
  if (L.wind) { // a gust every few seconds, from a new side
    const k = G.t % 8; if (k > 5) { if (!G.gust) { const a = pick([0, Math.PI, Math.PI / 2, -Math.PI / 2]); G.gust = { x: Math.cos(a), y: Math.sin(a) }; Sound.fx('punch'); hint('Whoosh! Here comes the wind!', 'wind'); } const f = L.wind * Math.sin((k - 5) / 3 * Math.PI); for (const o of [m, ...G.bots]) if (!o.boss) { o.x += G.gust.x * f * dt; o.y += G.gust.y * f * dt; } if (rnd() < .5) { const p = { x: m.x + rnd(-500, 500), y: m.y + rnd(-400, 400) }; G.fx.push({ ...p, vx: G.gust.x * 700, vy: G.gust.y * 700, life: .4, col: '#fff', s: 5 }); } } else G.gust = null;
  }
}

/* ---------- healthy food ---------- */
function addVeg(o) { const p = o ? { x: clamp(o.x + rnd(-150, 150), 40, G.L.w - 40), y: clamp(o.y + rnd(-130, 130), 90, G.L.h - 40) } : freeSpot(18, 150); G.veg.push({ ...p, kind: VEG.kinds[G.vegN++ % 3] }); }
function stepVeg(dt) {
  const m = G.me, b = G.box; if (m.sleep) return;
  if (b && dist(b, m) < 340) hint('A lunchbox! Go and get it!', 'box');
  if (b && dist(b, m) < m.r + 50) { G.box = null; G.lunch = true; Sound.fx('human'); m.joy = 1.5; text(b.x, b.y - 70, 'Lunchbox!', '#c8f56a', 46); puff(b.x, b.y, 20, '#8fdc7c', 320); for (let i = 0; i < VEG.count; i++) addVeg(b); for (const v of G.veg) v.wait = G.t + .7; hint('Carrots, cucumbers and strawberries make you strong!'); }
  for (const v of G.veg) if (!(v.wait > G.t) && dist(v, m) < m.r + 24) {
    v.gone = true; Sound.fx('veg'); gain(1); puff(v.x, v.y, 7, { carrot: '#ff8a1f', cucumber: '#8fdc7c', strawberry: '#f0334b' }[v.kind]); m.joy = .8; m.flex = 2.5;
    if (m.strong < VEG.most) { m.strong++; text(m.x, m.y - m.r * 3.2, m.strong === VEG.most ? 'SUPER STRONG!' : 'Stronger!', '#c8f56a', 34 + m.strong * 4); if (m.strong === VEG.most) { Sound.fx('win'); hint('Super strong! Now you can beat bigger robots!'); } else hint('Crunch! You are stronger!', 'veg'); }
  }
  G.veg = G.veg.filter(v => !v.gone); if (G.lunch && G.veg.length < VEG.count && (G.vegT = (G.vegT ?? 5) - dt) < 0) { G.vegT = 5; addVeg(); }
}

/* ---------- newer powers ---------- */
const MORE_POWERS = {
  stomp(m) { m.air = m.air0 = .55; m.slam = true; m.work = null; Sound.fx('boing'); },
  freeze(m) { const R = m.r + 215 * more('freeze'); Sound.fx('freeze'); G.rings.push({ x: m.x, y: m.y, r: m.r, R, life: .6, col: '#9fe8ff' }); puff(m.x, m.y - m.r, 26, '#dff9ff', R * 1.4); for (const b of G.bots) if (dist(b, m) < R + b.r && b.inv <= 0) { const t = 4 * more('freeze'); if (!b.grudge) b.frozen = t; stun(b, t); } for (const h of G.humans) if (dist(h, m) < R) text(h.x, h.y - 100, 'Brrr!', '#c8f0ff', 28); },
  magnet(m) { m.magnet = 5 * more('magnet'); Sound.fx('magnet'); },
  disco(m) { m.disco = 5 * more('disco'); Sound.fx('win'); for (const h of G.humans) h.worry = 0; hint('Everybody dance!', 'dance'); },
  bubble(m) { m.bubble = 6 * more('bubble'); Sound.fx('bubble'); m.joy = 1; },
  shrink(m) {
    const list = G.bots.filter(b => !b.grudge && b.inv <= 0 && dist(b, m) < 420 * more('shrink')).sort((a, b) => b.r - a.r).slice(0, 2 + stars('shrink')); Sound.fx('shrink');
    for (const b of list) { G.bolts.push({ a: { x: m.x, y: m.y - m.r }, b: { x: b.x, y: b.y - b.r }, life: .45, col: '#ff7ab8' }); if (b.boss) stun(b, 5); else b.to = Math.max(16, b.r * .45); text(b.x, b.y - b.r * 3, 'Teeny!', '#ffd1e6', 32); } if (!list.length) m.cds.shrink = 1.5;
  },
  helpers(m) { const n = 1 + stars('helpers'); G.minis = []; for (let i = 0; i < n; i++) G.minis.push({ x: m.x + (i - n / 2) * 40, y: m.y + 20, r: 17, t: rnd(3), life: 9 * more('helpers'), k: 0, lx: 1 }); Sound.fx('on'); hint('Go, mini helpers!', 'mini'); },
};
function slam(m) {
  const R = m.r + 210 * more('stomp'); Sound.fx('stomp'); cam.shake = 16; G.rings.push({ x: m.x, y: m.y, r: m.r, R, life: .6, col: '#e8a55c' }); puff(m.x, m.y, 22, '#f3d3a4', R * 1.3);
  for (const b of G.bots) { const d = dist(b, m) || 1; if (d < R + b.r) { const f = b.boss ? 60 : 380; b.kx += (b.x - m.x) / d * f; b.ky += (b.y - m.y) / d * f; stun(b, 3.5 * more('stomp')); } }
}
function stepPowers(dt) {
  const m = G.me;
  if (m.magnet) { for (const p of G.parts) if (dist(p, m) < 520 * more('magnet')) p.home = true; for (const o of [...(m.giant ? [] : G.food), ...G.veg, ...G.bots.filter(b => !b.boss && !b.grudge && smaller(b))]) { const d = dist(o, m); if (d < 430 * more('magnet') && d > m.r) { o.x += (m.x - o.x) / d * 210 * dt; o.y += (m.y - o.y) / d * 210 * dt; } } if (rnd() < dt * 5) G.rings.push({ x: m.x, y: m.y - m.r, r: 260, R: m.r, life: .6, col: '#ff8a7a' }); }
  if (m.disco) { for (const b of G.bots) if (dist(b, m) < 760 && b.inv <= 0) { b.dance = .3; b.stun = Math.max(b.stun, .3); } for (const h of G.humans) { h.joy = Math.max(h.joy || 0, .3); h.worry = 0; } }
  for (const h of G.minis || []) {
    h.t += dt; h.life -= dt; const b = near(G.bots.filter(b => !b.gone && !b.special && b.inv <= 0 && !b.grudge && (b.stun > 0 || (!b.boss && b.r <= Math.max(30, m.base * 1.02)))), h), o = b && dist(b, m) < 700 ? b : m, d = dist(o, h) || 1; h.lx = (o.x - h.x) / d; h.ly = (o.y - h.y) / d;
    if (d > o.r * .8 + 26) { h.x += h.lx * 235 * dt; h.y += h.ly * 235 * dt; h.k = 0; } else if (o === b && (h.k += dt) > (b.boss ? 1.4 : .6)) { h.k = 0; unscrewed(b); if (mode !== 'play') return; }
  }
  if (G.minis) G.minis = G.minis.filter(h => h.life > 0 || (puff(h.x, h.y - 15, 8, '#fff'), 0));
}

/* ---------- bosses ---------- */
const KINGS = { king: { r: 112, col: '#8a5cd6', shape: 'wide' }, charge: { r: 104, col: '#ffc83d', shape: 'box', charge: true }, split: { r: 104, col: '#35c26b', shape: 'dome', split: 0 }, mega: { r: 128, col: '#e0413a', shape: 'wide', charge: true } };
function addBoss() { addBot(true, { boss: true, king: true, hp: G.L.kind === 'split' ? 1 : G.L.boss, crown: true, ...KINGS[G.L.kind || 'king'] }); }
// Bertha: walk, wobble and take aim, then charge in a straight line until something stops her.
function charge(b, dt, d, ux, uy) {
  b.ph ??= 'walk'; b.pt = (b.pt ?? 1.5) - dt; b.mood = 'angry';
  if (b.ph === 'walk') { b.vx = ux; b.vy = uy; if (safe()) return 30; if (b.pt < 0 && d < 750) { b.ph = 'aim'; b.pt = 1.3; Sound.fx('alert'); hint('She is going to charge! Get out of the way!', 'chg'); } return 66; }
  if (b.ph === 'aim') { if (b.pt > .45) { b.vx = ux; b.vy = uy; } if (b.pt < 0) { b.ph = 'dash'; b.pt = 4; Sound.fx('boost'); } return 0; }
  puff(b.x, b.y, 1, '#fff6dc', 120); if (b.pt < 0) b.ph = 'walk'; return 540;
}
function crashed(b) { b.ph = 'walk'; b.pt = 2.5; b.stun = 5; b.vx = b.vy = 0; Sound.fx('clang'); cam.shake = 16; puff(b.x, b.y - b.r, 24, '#ffe03d', 420, 'star'); text(b.x, b.y - b.r * 3, 'Crash!', '#ffe03d', 60); hint('Crash! Dizzy! Unscrew it now!'); }
function bossHit(b) { // one unscrewing done
  const m = G.me; cam.shake = 12; Sound.fx('clang'); G.bossLeft--;
  if (b.split !== undefined) {
    b.gone = true; if (b.split < 2) { for (const s of [-1, 1]) addBot(true, { boss: true, split: b.split + 1, hp: 1, r: b.split ? 34 : 60, col: b.col, shape: b.shape, x: b.x + s * 50, y: b.y, kx: s * 420, ky: -120, inv: 1.5 }); if (!b.split) hint('He split in two!'); }
  } else if (--b.hp > 0) {
    b.r -= 14; b.stun = 0; b.inv = 3; b.ph = 'walk'; b.pt = 3; b.kx = (b.x - m.x) * 5; b.ky = (b.y - m.y) * 5; hint(b.hp === 1 ? 'One more time!' : 'Great! Do it again!');
    if (G.L.kind === 'mega') { const p = freeSpot(20, 380); for (let i = 0; i < 3; i++) addBot(false, { grudge: true, r: 15, x: p.x + i * 30, y: p.y, stunless: 0 }); }
  } else b.gone = true;
  if (G.bossLeft <= 0) { puff(b.x, b.y - 60, 40, '#ffc83d', 500, 'gear'); Sound.fx('cheer'); }
}

/* ---------- darkness ---------- */
const night = document.createElement('canvas');
function drawDark(c, z) {
  const k = .5, n = night.getContext('2d'), w = Math.ceil(W * k), h = Math.ceil(H * k); if (night.width !== w || night.height !== h) { night.width = w; night.height = h; }
  n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, w, h); n.fillStyle = `rgba(16,10,44,${G.L.dark})`; n.fillRect(0, 0, w, h); n.globalCompositeOperation = 'destination-out';
  const m = G.me, L = [[m.x, m.y - m.r, 235 + m.r * 1.5], [G.door.x, G.door.y, G.door.open ? 260 : 70], ...(G.goal.lights?.() || []), ...G.humans.map(h => [h.x, h.y - 40, h.friend ? 200 : 95]), ...G.lost.map(l => [l.x, l.y, 90]), ...G.terms.map(t => [t.x, t.y - 50, 130]), ...G.bots.map(b => [b.x, b.y - b.r, b.r * 1.5 + 30])];
  for (const [x, y, r] of L) { const sx = ((x - cam.x) * z + W / 2) * k, sy = ((y - cam.y) * z + H / 2) * k, R = r * z * k; if (sx < -R || sx > w + R || sy < -R || sy > h + R) continue; const g = n.createRadialGradient(sx, sy, R * .35, sx, sy, R); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); n.fillStyle = g; n.fillRect(sx - R, sy - R, R * 2, R * 2); }
  c.drawImage(night, 0, 0, W, H);
}
