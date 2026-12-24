// All drawing. Everything is made from shapes, so there are no image files.
// Characters are drawn with their feet at 0,0 and 1 unit = their radius.
const INK = '#2b1b3d', TAU = Math.PI * 2;

function rr(c, x, y, w, h, r, fill, lw = .1) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function circ(c, x, y, r, fill, lw = .1, ry = r) {
  c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function poly(c, pts, fill, lw = .1) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.lineJoin = 'round';
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function line(c, pts, col = INK, lw = .1) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = col; c.stroke();
}
function arc(c, x, y, r, a, b, col = INK, lw = .1) {
  c.beginPath(); c.arc(x, y, r, a, b); c.lineCap = 'round'; c.lineWidth = lw; c.strokeStyle = col; c.stroke();
}
function starPath(c, n, r1, r2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? r2 : r1;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function heart(c, x, y, s, fill, lw = .1) {
  c.beginPath(); c.moveTo(x, y + s * .8);
  c.bezierCurveTo(x - s * 1.5, y - s * .2, x - s * .7, y - s * 1.2, x, y - s * .4);
  c.bezierCurveTo(x + s * .7, y - s * 1.2, x + s * 1.5, y - s * .2, x, y + s * .8);
  c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
}

// Icons fit in a circle of radius 1 around 0,0.
const ICONS = {
  bolt(c) { rr(c, -.24, -.2, .48, .95, .08, '#c9d2e0', .13); line(c, [-.2, .15, .2, .3], INK, .08); line(c, [-.2, .4, .2, .55], INK, .08); rr(c, -.58, -.75, 1.16, .58, .16, '#e9eef7', .13); },
  gear(c) { starPath(c, 8, .95, .68); c.fillStyle = '#ffc83d'; c.fill(); c.lineWidth = .13; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); circ(c, 0, 0, .28, '#fff6dc', .12); },
  spring(c) { line(c, [-.4, .75, .4, .5, -.4, .25, .4, 0, -.4, -.25, .4, -.5, -.4, -.75], INK, .36); line(c, [-.4, .75, .4, .5, -.4, .25, .4, 0, -.4, -.25, .4, -.5, -.4, -.75], '#ff7ab8', .16); },
  nut(c) { poly(c, [0, -.85, .75, -.42, .75, .42, 0, .85, -.75, .42, -.75, -.42], '#5cc8e8', .13); circ(c, 0, 0, .33, '#fff6dc', .12); },
  juice(c) {
    line(c, [.1, -.5, .3, -1, .6, -1], INK, .24); line(c, [.1, -.5, .3, -1, .6, -1], '#fff', .1);
    poly(c, [-.6, -.55, .6, -.55, .44, .9, -.44, .9], '#ff9a2e', .12); rr(c, -.7, -.68, 1.4, .24, .1, '#fff6dc', .1); circ(c, 0, .2, .26, '#ffd76a', .08);
  },
  ice(c) {
    poly(c, [-.45, .05, .45, .05, 0, 1], '#e8a55c', .12); circ(c, -.3, -.12, .4, '#ff9ecb', .11); circ(c, .3, -.12, .4, '#a8f0dc', .11);
    circ(c, 0, -.52, .4, '#fff6dc', .11); circ(c, 0, -.94, .13, '#f2503b', .08);
  },
  burp(c) {
    for (const [x, y, r] of [[.15, -.35, .5], [.5, .1, .42], [-.05, .3, .45], [-.35, -.05, .35]]) circ(c, x, y, r, '#a4dd3c', .12);
    for (const [x, y, r] of [[.15, -.35, .44], [.5, .1, .36], [-.05, .3, .39], [-.35, -.05, .3]]) circ(c, x, y, r, '#a4dd3c', 0);
    circ(c, .05, -.15, .08, INK, 0); circ(c, .4, -.15, .08, INK, 0); circ(c, .22, .15, .13, INK, 0); circ(c, -.7, .55, .13, '#a4dd3c', .08);
  },
  fly(c, t = 0) {
    rr(c, -.12, -.3, .24, .6, .05, '#c9d2e0', .1); const k = Math.cos(t * 18) || 1;
    circ(c, -.48 * k, -.35, .48 * Math.abs(k) + .02, '#5cc8e8', .11, .17); circ(c, .48 * k, -.35, .48 * Math.abs(k) + .02, '#5cc8e8', .11, .17); circ(c, 0, -.35, .15, '#f2503b', .1);
    line(c, [-.5, .5, -.5, .8], INK, .13); line(c, [0, .55, 0, .95], INK, .13); line(c, [.5, .5, .5, .8], INK, .13);
  },
  zap(c) { poly(c, [.2, -.95, -.6, .15, -.08, .15, -.25, .95, .6, -.2, .08, -.2], '#ffe03d', .13); },
  mimic(c) {
    circ(c, 0, .05, .72, '#f3b98a', .12); circ(c, -.26, -.12, .09, INK, 0); circ(c, .26, -.12, .09, INK, 0);
    poly(c, [0, .12, .35, .05, .6, .22, .3, .36, 0, .26, -.3, .36, -.6, .22, -.35, .05], '#6b3d2a', .06);
    rr(c, -.75, -.72, 1.5, .22, .08, '#3b4cca', .1); rr(c, -.42, -1, .84, .36, .1, '#3b4cca', .1);
  },
  punch(c) {
    rr(c, -.95, -.22, .5, .44, .1, '#c9d2e0', .12); rr(c, -.52, -.55, 1.3, 1.1, .5, '#f2503b', .13); rr(c, -.25, -.68, .72, .42, .2, '#ff7a66', .11);
  },
  teddy(c) {
    circ(c, -.5, -.6, .25, '#b9763f', .1); circ(c, .5, -.6, .25, '#b9763f', .1); circ(c, 0, .5, .5, '#b9763f', .11); circ(c, 0, -.2, .62, '#c98a50', .11);
    circ(c, 0, 0, .27, '#f3d3a4', .06); circ(c, 0, -.08, .1, INK, 0); circ(c, -.26, -.3, .08, INK, 0); circ(c, .26, -.3, .08, INK, 0);
  },
  ball(c) { circ(c, 0, 0, .8, '#fff6dc', .13); c.save(); c.beginPath(); c.arc(0, 0, .74, 0, TAU); c.clip(); circ(c, -.8, 0, .62, '#f2503b', .1); circ(c, .8, 0, .62, '#3b9ae8', .1); c.restore(); },
  flower(c) { line(c, [0, .1, 0, .95], '#2f8f4a', .14); for (let i = 0; i < 6; i++) circ(c, Math.cos(i * TAU / 6) * .42, -.3 + Math.sin(i * TAU / 6) * .42, .27, '#ff7ab8', .08); circ(c, 0, -.3, .27, '#ffc83d', .08); },
  heart(c) { heart(c, 0, .1, .85, '#f2503b', .12); },
  off(c) { circ(c, 0, 0, .85, '#f2503b', .12); arc(c, 0, .05, .42, -.9, Math.PI + .9, '#fff', .17); line(c, [0, -.5, 0, -.05], '#fff', .17); },
  driver(c) { rr(c, -.08, -.1, .16, .95, .03, '#e9eef7', .09); rr(c, -.24, -.95, .48, .9, .2, '#ffc83d', .11); line(c, [0, -.75, 0, -.3], INK, .07); },
  hand(c) {
    c.beginPath(); c.roundRect(-.2, -.9, .4, 1.2, .2); c.roundRect(-.5, -.1, 1.1, .95, .35);
    c.lineWidth = .24; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill();
    line(c, [.18, .05, .18, .3], INK, .07); line(c, [.4, .1, .4, .32], INK, .07);
  },
  door(c) { rr(c, -.7, -.95, 1.4, 1.9, .3, '#35c26b', .14); starPath(c, 5, .5, .22); c.fillStyle = '#ffe03d'; c.fill(); c.lineWidth = .1; c.strokeStyle = INK; c.stroke(); },
  hat(c) { rr(c, -1, .25, 2, .28, .12, '#3b4cca', .1); rr(c, -.6, -.65, 1.2, 1, .15, '#3b4cca', .1); rr(c, -.6, .02, 1.2, .24, 0, '#ffc83d', .08); },
  glasses(c) { circ(c, -.5, 0, .42, '#ffffff55', .15); circ(c, .5, 0, .42, '#ffffff55', .15); line(c, [-.1, -.05, .1, -.05], INK, .14); },
  tash(c) { poly(c, [0, -.12, .4, -.25, .75, 0, 1, -.15, .85, .25, .4, .3, 0, .12, -.4, .3, -.85, .25, -1, -.15, -.75, 0, -.4, -.25], '#6b3d2a', .08); },
  tie(c) { poly(c, [0, 0, -.8, -.45, -.8, .45], '#ff7ab8', .12); poly(c, [0, 0, .8, -.45, .8, .45], '#ff7ab8', .12); circ(c, 0, 0, .24, '#ffd1e6', .1); },
  hair(c) { for (const [x, y] of [[-.85, .45], [-.75, 0], [-.4, -.35], [0, -.45], [.4, -.35], [.75, 0], [.85, .45]]) circ(c, x, y, .34, '#e8752a', .1); for (const [x, y] of [[-.7, 0], [-.35, -.3], [0, -.38], [.35, -.3], [.7, 0]]) circ(c, x, y, .3, '#e8752a', 0); },
  shoes(c) { for (const s of [-.5, .5]) { rr(c, s - .42, -.05, .9, .5, .2, '#f2503b', .1); rr(c, s - .42, -.4, .45, .6, .12, '#f2503b', .1); rr(c, s - .45, .32, .95, .18, .08, '#fff', .08); } },
  bag(c) { rr(c, -.7, -.7, 1.4, 1.5, .4, '#8a5cd6', .12); rr(c, -.42, .05, .84, .5, .15, '#b08af0', .1); arc(c, 0, -.7, .22, Math.PI, TAU, INK, .12); },
};
function icon(c, name, x, y, s, t) { c.save(); c.translate(x, y); c.scale(s, s); ICONS[name](c, t); c.restore(); }

function eyes(c, y, mood, lx, ly, glow, t) {
  for (const s of [-1, 1]) {
    const x = s * .3 + lx * .09, yy = y + ly * .06;
    if (mood === 'sleep') { line(c, [x - .13, yy, x + .13, yy], glow, .09); continue; }
    if (mood === 'dizzy') { line(c, [x - .12, yy - .12, x + .12, yy + .12], glow, .08); line(c, [x + .12, yy - .12, x - .12, yy + .12], glow, .08); continue; }
    if (mood === 'joy') { arc(c, x, yy + .08, .15, Math.PI, TAU, glow, .1); continue; }
    const blink = (t * .4 + s * 0) % 1 < .04 ? .15 : 1, r = mood === 'scared' ? .2 : .17;
    circ(c, x, yy, r, glow, 0, r * blink); circ(c, x + lx * .06, yy + ly * .05, r * .45, INK, 0, r * .45 * blink);
    if (mood === 'angry') line(c, [x - s * .2, yy - .1, x + s * .2, yy - .3], '#ff5a45', .1);
  }
}
function mouth(c, y, mood, lx, glow, t) {
  const x = lx * .09;
  if (mood === 'angry') line(c, [x - .22, y + .05, x - .11, y - .04, x, y + .05, x + .11, y - .04, x + .22, y + .05], glow, .06);
  else if (mood === 'scared' || mood === 'dizzy') circ(c, x, y, .09, glow, 0);
  else if (mood === 'sleep') line(c, [x - .08, y, x + .08, y], glow, .06);
  else arc(c, x, y - .08, .16, .3, Math.PI - .3, glow, .08);
}

/* Robot. o: col, tier 0-4, shape, mood, lx/ly look, t, move, items[], powers[], fat, tint, tool, spin */
let drawBot = function (c, o) {
  const T = o.tier | 0, t = o.t || 0, mv = o.move ? 1 : 0, bob = Math.abs(Math.sin(t * 9)) * .07 * mv + Math.sin(t * 2.5) * .02;
  const col = o.tint || o.col, dark = o.dark || '#00000026', it = o.items || [], pw = o.powers || [], lx = o.lx || 0, ly = o.ly || 0;
  const hy = T ? -1.93 - (T > 3 ? .12 : 0) : -.95, fat = o.fat || 0;
  c.save();
  // wheels, tracks, shoes
  if (it.includes('shoes')) { c.save(); c.scale(lx < 0 ? -1 : 1, 1); c.translate(0, -.32 - Math.abs(Math.sin(t * 9)) * .08 * mv); c.scale(.75, .75); ICONS.shoes(c); c.restore(); }
  else if (T < 2) { for (const x of T ? [-.45, .45] : [0]) { circ(c, x, -.28, .28, '#4a3a63'); c.save(); c.translate(x, -.28); c.rotate(t * 9 * mv * (lx < 0 ? -1 : 1)); line(c, [-.14, 0, .14, 0], '#fff6dc', .08); c.restore(); } }
  else { rr(c, -.85, -.5, 1.7, .5, .25, '#4a3a63'); for (let i = -1; i < 2; i++) circ(c, i * .5, -.25, .14, '#c9d2e0', .06); }
  c.translate(0, -bob);
  if (it.includes('bag')) icon(c, 'bag', -.75 * (lx < 0 ? -1 : 1), T ? -1.05 : -.8, .6);
  // tall back pipes for the biggest
  if (T > 3) for (const s of [-1, 1]) { rr(c, s * .72 - .13, -2.15, .26, 1, .08, '#c9d2e0', .08); rr(c, s * .72 - .18, -2.25, .36, .2, .06, '#ffc83d', .08); }
  if (T) {
    const w = 1.45 + (T > 2 ? .2 : 0) + fat * .9;
    if (T > 1) for (const s of [-1, 1]) { // arms
      const sw = Math.sin(t * 9 + s) * .15 * mv + (o.party ? Math.sin(t * 7 + s * 1.5) * .7 - .5 : 0), ax = s * w / 2, hx = ax + s * .42, hyy = -.75 + sw;
      line(c, [ax, -1.15, hx, hyy], INK, .32); line(c, [ax, -1.15, hx, hyy], '#c9d2e0', .15);
      if (o.strong) circ(c, ax + s * .2, -1, .14 + o.strong * .045, col, .09); // muscles
      if (s > 0 && pw.includes('punch')) { c.save(); c.translate(hx + .1, hyy); c.rotate(-.7); c.scale(.42, .42); ICONS.punch(c); c.restore(); }
      else circ(c, hx, hyy, it.includes('mitts') ? .27 : .2, it.includes('mitts') ? '#ff7ab8' : col);
      if (s < 0 && o.tool) { c.save(); c.translate(hx, hyy); c.rotate(.5 + Math.PI); c.scale(.55, .55); ICONS.driver(c); c.restore(); }
    }
    rr(c, -w / 2, -1.5 - fat * .15, w, 1.1 + fat * .2, fat ? .55 : .28, col);
    rr(c, -w / 2 + .05, -.72, w - .1, .26, .1, dark, 0);
    if (it.includes('heart')) { const k = 1 + Math.max(0, Math.sin(t * 6)) * .15; heart(c, 0, -.95, .26 * k, '#ff4f7b', .07); }
    else if (T > 2 || fat) circ(c, 0, -.98, .22 + fat * .12, fat ? (o.food === 'ice' ? '#fff' : '#ff9a2e') : '#ffe03d', .08);
    else { line(c, [-.3, -1.02, .3, -1.02], INK, .07); line(c, [-.3, -.85, .15, -.85], INK, .07); }
    if (T > 2) for (const s of [-1, 1]) rr(c, s * (w / 2) - .24, -1.58, .48, .38, .16, '#ffc83d', .09);
    if (it.includes('tie')) icon(c, 'tie', 0, -1.4, .32);
  }
  // head
  c.save(); c.translate(0, hy); if (o.party) c.rotate(Math.sin(t * 7) * .16);
  if (pw.includes('zap')) for (const s of [-1, 1]) { line(c, [s * .6, -.2, s * .98, -.55], INK, .2); line(c, [s * .6, -.2, s * .98, -.55], '#ffe03d', .09); circ(c, s * .98, -.55, .13, '#ffe03d', .07); }
  if (!it.includes('hat') && !pw.includes('fly')) { line(c, [0, -.5, Math.sin(t * 5) * .08, -.85], INK, .1); circ(c, Math.sin(t * 5) * .08, -.9, .13, o.lamp || '#ffe03d', .08); }
  if (o.shape === 'dome') { c.beginPath(); c.moveTo(-.72, .5); c.lineTo(-.72, 0); c.bezierCurveTo(-.72, -.8, .72, -.8, .72, 0); c.lineTo(.72, .5); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = .1; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
  else if (o.shape === 'can') rr(c, -.58, -.6, 1.16, 1.12, .12, col);
  else if (o.shape === 'wide') rr(c, -.88, -.45, 1.76, .96, .45, col);
  else rr(c, -.72, -.55, 1.44, 1.06, .28, col);
  rr(c, -.54, -.32, 1.08, .68, .2, '#2b1b3d', 0);
  eyes(c, -.06, o.mood, lx, ly, o.glow || '#fff', t); mouth(c, .22, o.mood, lx, o.glow || '#fff', t);
  if (it.includes('hair')) icon(c, 'hair', 0, -.42, .85);
  if (it.includes('tash')) icon(c, 'tash', lx * .09, .2, .42);
  if (it.includes('glasses')) icon(c, 'glasses', lx * .09, -.06, .58);
  if (it.includes('hat')) icon(c, 'hat', 0, -.72, .62);
  if (pw.includes('fly')) icon(c, 'fly', 0, it.includes('hat') ? -1.3 : -.78, o.flying ? 1.05 : .55, o.flying ? t : 0);
  if (o.crown) { poly(c, [-.6, -.5, -.7, -1.1, -.3, -.8, 0, -1.2, .3, -.8, .7, -1.1, .6, -.5], '#ffc83d'); }
  c.restore(); c.restore();
};

/* Person. o: skin, hair, shirt, style, mood, t, move, lx, remote, robotic */
function drawHuman(c, o) {
  const t = o.t || 0, mv = o.move ? 1 : 0, sw = Math.sin(t * 8) * .25 * mv, lx = o.lx || 0;
  for (const s of [-1, 1]) { line(c, [s * .2, -.75, s * .22 + s * sw * .6, -.1], INK, .34); line(c, [s * .2, -.75, s * .22 + s * sw * .6, -.14], o.legs || '#3b4c9a', .2); rr(c, s * .22 + s * sw * .6 - .17, -.17, .36, .2, .1, '#fff', .07); }
  for (const s of [-1, 1]) {
    const up = o.mood === 'happy' && s > 0 ? -.7 + Math.sin(t * 9) * .12 : o.remote && s > 0 ? -.35 : .35 + s * sw * .6;
    line(c, [s * .38, -1.3, s * .72, -1.2 + up], INK, .28); line(c, [s * .38, -1.3, s * .72, -1.2 + up], o.skin, .16);
    if (o.remote && s > 0) { rr(c, .6, -1.85, .32, .5, .08, '#444', .07); circ(c, .76, -1.7, .08, '#f2503b', 0); }
  }
  rr(c, -.45, -1.5, .9, .9, .28, o.shirt); 
  if (o.style === 1) { circ(c, 0, -2.0, .74, o.hair); rr(c, -.72, -2.05, 1.44, .75, .25, o.hair); }
  circ(c, 0, -1.98, .6, o.skin);
  c.beginPath(); c.arc(0, -2.02, .62, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(.1, -2.1, -.6, -2.05); c.fillStyle = o.hair; c.fill(); c.lineWidth = .08; c.strokeStyle = INK; c.stroke();
  if (o.style === 2) for (const s of [-1, 1]) circ(c, s * .55, -2.5, .26, o.hair, .08);
  if (o.style === 3) { circ(c, 0, -2.62, .28, o.hair, .08); }
  const ey = -1.92, big = o.mood === 'worried' ? .12 : .085;
  for (const s of [-1, 1]) {
    circ(c, s * .22 + lx * .1, ey, big, INK, 0); circ(c, s * .22 + lx * .1 + .03, ey - .03, .03, '#fff', 0);
    if (o.mood === 'jealous') line(c, [s * .1 + lx * .1, ey - .13, s * .36 + lx * .1, ey - .24], INK, .07);
    if (o.mood === 'worried') line(c, [s * .1 + lx * .1, ey - .28, s * .36 + lx * .1, ey - .18], INK, .06);
  }
  if (o.mood === 'worried') circ(c, lx * .1, -1.62, .1, INK, 0, .08);
  else if (o.mood === 'jealous') arc(c, lx * .1, -1.56, .14, Math.PI + .4, TAU - .4, INK, .07);
  else arc(c, lx * .1, -1.75, .17, .3, Math.PI - .3, INK, .07);
  if (o.robotic) { icon(c, 'tash', 0, -1.7, .4); icon(c, 'hat', 0, -2.6, .6); line(c, [.3, -2.95, .42, -3.35], INK, .08); circ(c, .42, -3.4, .11, '#ffe03d', .07); }
}

// Things to steer round. Drawn like characters: base at 0,0, 1 unit = radius.
const PROPS = {
  block(c, v) { const f = ['#f2503b', '#3b9ae8', '#35c26b'][v]; rr(c, -.95, -1.5, 1.9, 1.75, .15, f); rr(c, -.65, -1.2, 1.3, 1.15, .1, '#fff6dc', .08); if (v === 0) icon(c, 'gear', 0, -.62, .45); else if (v === 1) { starPath2(c, 0, -.62, .45); } else heart(c, 0, -.6, .36, '#f2503b', .08); },
  bigball(c) { icon(c, 'ball', 0, -.7, 1.2); },
  books(c) { rr(c, -1, -.35, 2, .6, .08, '#3b9ae8'); rr(c, -.85, -.9, 1.8, .55, .08, '#ffc83d'); rr(c, -.95, -1.4, 1.6, .5, .08, '#ff7ab8'); },
  table(c) { rr(c, -.75, -.7, .25, .95, .05, '#9a5b34'); rr(c, .5, -.7, .25, .95, .05, '#9a5b34'); circ(c, 0, -.95, 1.1, '#e8a55c', .08, .6); circ(c, 0, -1, .4, '#fff', .06, .2); circ(c, .02, -1.08, .22, '#f2503b', .06, .16); },
  stool(c) { line(c, [-.5, .2, -.35, -.9], INK, .22); line(c, [.5, .2, .35, -.9], INK, .22); circ(c, 0, -1, .85, '#f2503b', .1, .42); },
  fridge(c) { rr(c, -.85, -2.6, 1.7, 2.8, .25, '#fff'); line(c, [-.85, -1.75, .85, -1.75]); line(c, [.55, -2.3, .55, -2], INK, .14); line(c, [.55, -1.5, .55, -.9], INK, .14); heart(c, -.2, -1.1, .2, '#ff7ab8', .05); },
  tree(c) { rr(c, -.25, -.9, .5, 1.1, .1, '#8a5230'); circ(c, -.6, -1.5, .75, '#2f9e4f'); circ(c, .6, -1.5, .75, '#2f9e4f'); circ(c, 0, -2.1, .85, '#3dbb60'); circ(c, -.55, -1.5, .62, '#3dbb60', 0); circ(c, .55, -1.5, .62, '#3dbb60', 0); for (const [x, y] of [[-.5, -1.5], [.3, -2.2], [.7, -1.3]]) circ(c, x, y, .13, '#f2503b', .05); },
  bush(c) { circ(c, -.55, -.35, .55, '#2f9e4f'); circ(c, .55, -.35, .55, '#2f9e4f'); circ(c, 0, -.65, .7, '#3dbb60'); for (const [x, y] of [[-.4, -.4], [.2, -.8], [.5, -.3]]) circ(c, x, y, .12, '#ff7ab8', .05); },
  bench(c) { rr(c, -1.1, -.95, 2.2, .3, .08, '#e8752a'); rr(c, -1.1, -.5, 2.2, .3, .08, '#e8752a'); line(c, [-.8, -.2, -.8, .2], INK, .16); line(c, [.8, -.2, .8, .2], INK, .16); },
  coil(c, v, t) { rr(c, -.7, -.5, 1.4, .75, .15, '#7a6a9a'); for (let i = 0; i < 4; i++) rr(c, -.42, -.75 - i * .28, .84, .26, .12, '#e8752a', .08); circ(c, 0, -2.05, .45, '#e9eef7'); if ((t * 2 + v * .4) % 1 < .3) { line(c, [.3, -2.3, .6, -2.5, .55, -2.8, 1, -3], '#ffe03d', .1); line(c, [-.3, -2.3, -.7, -2.4, -.6, -2.8], '#ffe03d', .1); } },
  barrel(c) { rr(c, -.7, -1.5, 1.4, 1.7, .25, '#3b9ae8'); line(c, [-.7, -1, .7, -1]); line(c, [-.7, -.3, .7, -.3]); icon(c, 'zap', 0, -.65, .3); },
  car(c, v) { const f = ['#ffc83d', '#3b9ae8', '#ff7ab8'][v]; rr(c, -.75, -1.5, 1.5, .9, .3, f); rr(c, -.58, -1.35, .5, .55, .1, '#c8f0ff', .07); rr(c, .08, -1.35, .5, .55, .1, '#c8f0ff', .07); rr(c, -1.25, -.85, 2.5, .75, .25, f); circ(c, -.7, -.05, .3, '#4a3a63'); circ(c, .7, -.05, .3, '#4a3a63'); circ(c, 1.1, -.55, .11, '#fff', .05); },
  hydrant(c) { rr(c, -.45, -1.2, .9, 1.4, .15, '#f2503b'); circ(c, 0, -1.25, .45, '#f2503b', .1, .3); circ(c, -.5, -.65, .2, '#ffc83d', .08); circ(c, .5, -.65, .2, '#ffc83d', .08); rr(c, -.65, 0, 1.3, .25, .08, '#f2503b'); },
  crate(c) { rr(c, -.95, -1.45, 1.9, 1.65, .08, '#e8a55c'); line(c, [-.8, -1.3, .8, .05], '#9a5b34', .16); line(c, [.8, -1.3, -.8, .05], '#9a5b34', .16); rr(c, -.95, -1.45, 1.9, 1.65, .08, null); },
  cog(c, v, t) { c.save(); c.translate(0, -.8); c.rotate(t * (v ? .8 : -.8)); c.scale(1.15, 1.15); ICONS.gear(c); c.restore(); rr(c, -.5, -.05, 1, .3, .08, '#7a6a9a'); },
  rock(c) { poly(c, [-1, .15, -.85, -.6, -.3, -1.1, .4, -1, .95, -.4, 1, .15], '#b9a6e0'); circ(c, -.2, -.5, .2, '#9c87cc', 0); circ(c, .4, -.3, .14, '#9c87cc', 0); },
  rocket(c) { poly(c, [-.5, -.5, -.95, .2, -.4, 0], '#f2503b'); poly(c, [.5, -.5, .95, .2, .4, 0], '#f2503b'); c.beginPath(); c.moveTo(-.5, 0); c.quadraticCurveTo(-.75, -1.8, 0, -2.6); c.quadraticCurveTo(.75, -1.8, .5, 0); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = .1; c.strokeStyle = INK; c.stroke(); circ(c, 0, -1.35, .28, '#5cc8e8'); },
};
function starPath2(c, x, y, s) { c.save(); c.translate(x, y); starPath(c, 5, s, s * .45); c.fillStyle = '#ffc83d'; c.fill(); c.lineWidth = .08; c.strokeStyle = INK; c.stroke(); c.restore(); }

// Terminal that turns robots a bit more human.
function drawTerminal(c, o) {
  rr(c, -1.05, -.35, 2.1, .6, .2, '#7a4fc4'); rr(c, -.95, -2.7, .3, 2.5, .1, '#ff7ab8'); rr(c, .65, -2.7, .3, 2.5, .1, '#ff7ab8');
  if (o.on) { c.fillStyle = `rgba(255,224,120,${.35 + Math.sin(o.t * 4) * .12})`; c.fillRect(-.65, -2.5, 1.3, 2.3); icon(c, o.item, 0, -1.3 + Math.sin(o.t * 3) * .1, .48); }
  rr(c, -1.15, -3.15, 2.3, .65, .25, '#ff7ab8'); heart(c, 0, -2.83, .2, '#fff', .06);
  for (const s of [-1, 1]) circ(c, s * .7, -2.83, .12, o.on && (o.t * 3 + s) % 2 < 1 ? '#ffe03d' : '#c44f8b', .05);
  if (o.k) { c.fillStyle = '#fff'; c.fillRect(-.65, -.2 - 2.3 * o.k, 1.3, .1); }
}
function drawDoor(c, open, t) {
  if (open) { c.save(); c.translate(0, -1.2); c.rotate(t * .5); c.globalAlpha = .5; starPath(c, 12, 2.6, 1.4); c.fillStyle = '#ffe03d'; c.fill(); c.restore(); }
  rr(c, -1.2, -2.7, 2.4, 2.9, .6, open ? '#35c26b' : '#7a6a9a', .12); rr(c, -.85, -2.35, 1.7, 2.5, .4, open ? '#fff7b8' : '#4a3a63', .1);
  if (open) { c.save(); c.translate(0, -1.2); c.rotate(Math.sin(t * 3) * .2); starPath2(c, 0, 0, .6); c.restore(); }
  else { line(c, [0, -2.3, 0, .1], INK, .08); circ(c, 0, -1.1, .3, '#f2503b'); }
}
