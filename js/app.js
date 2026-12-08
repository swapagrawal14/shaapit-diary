/* Shaapit Diary — live scene engine. Dr. Swapnil Agrawal.
   No libraries. Sections: geometry, scene, writing, queue/names, chat (YouTube Data API v3), demo, audio, phone helpers, settings. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var TEST = params.get('test') === '1';
  var log = function () { if (TEST) console.log.apply(console, ['[SD]'].concat([].slice.call(arguments))); };

  /* ---------------- storage (never throws) ---------------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('shaapit.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('shaapit.' + k, JSON.stringify(v)); } catch (e) { } }
  };

  /* ---------------- geometry: quad homography -> CSS matrix3d ---------------- */
  // Plate corners measured on the 1920x1080 plate.
  var S = 1.40625, O = 7.5; // plate_raw (1376x768) -> stage
  function P(x, y) { return [x * S - O, y * S]; }
  var QUADS = {
    right: { w: 900, h: 1200, q: [P(527, 412), P(802, 344), P(1125, 540), P(777, 647)] },
    left: { w: 900, h: 1200, q: [P(197, 490), P(520, 418), P(772, 645), P(330, 770)] },
    card: { w: 400, h: 260, q: [P(54, 43), P(233, 25), P(246, 131), P(70, 158)] }
  };
  function solve(A, b) { // gaussian elimination
    var n = b.length, i, j, k;
    for (i = 0; i < n; i++) {
      var max = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[max][i])) max = j;
      var t = A[i]; A[i] = A[max]; A[max] = t; t = b[i]; b[i] = b[max]; b[max] = t;
      for (j = i + 1; j < n; j++) { var f = A[j][i] / A[i][i]; b[j] -= f * b[i]; for (k = i; k < n; k++) A[j][k] -= f * A[i][k]; }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) { var s = b[i]; for (j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
    return x;
  }
  function homography(w, h, q) {
    var src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = q[i][0], v = q[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var hh = solve(A, b); hh.push(1); return hh; // a b c d e f g h 1
  }
  function toCss(H) {
    return 'matrix3d(' + [H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].join(',') + ')';
  }
  function mapPt(H, x, y) { var z = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / z, (H[3] * x + H[4] * y + H[5]) / z]; }
  var HM = {};
  Object.keys(QUADS).forEach(function (k) { var Q = QUADS[k]; HM[k] = homography(Q.w, Q.h, Q.q); });
  $('rightPlane').style.transform = toCss(HM.right);
  $('leftPlane').style.transform = toCss(HM.left);
  $('cardPlane').style.transform = toCss(HM.card);

  /* ---------------- stage fit ---------------- */
  // Landscape: whole 1920x1080 scene. Portrait (vertical live): scene cropped to the diary,
  // with big readable name / prophecy / queue panels above and below (#pTop, #pBottom).
  var cover = store.get('cover', false);
  var CROP = { x: 660, y: 290, w: 1020, h: 680 };
  var portrait = false;
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight, st = $('stage');
    portrait = vh > vw * 1.05;
    document.body.classList.toggle('portrait', portrait);
    if (portrait) {
      var s = vw / CROP.w, sceneH = CROP.h * s, rest = Math.max(0, vh - sceneH);
      var topH = Math.round(rest * 0.36), botH = Math.max(0, vh - topH - Math.round(sceneH));
      $('pTop').style.height = topH + 'px'; $('pBottom').style.height = botH + 'px';
      st.style.transform = 'translate(' + (-CROP.x * s) + 'px,' + (topH - CROP.y * s) + 'px) scale(' + s + ')';
      return;
    }
    var k = cover ? Math.max(vw / 1920, vh / 1080) : Math.min(vw / 1920, vh / 1080);
    st.style.transform = 'translate(' + ((vw - 1920 * k) / 2) + 'px,' + ((vh - 1080 * k) / 2) + 'px) scale(' + k + ')';
  }
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  fit();

  /* portrait mirror: big text for small screens */
  var pName = $('pName'), pProph = $('pProphecy');
  var pv = {
    write: function (name, dur, gold) {
      pName.classList.remove('writing', 'fade'); pName.classList.toggle('deva', /[\u0900-\u097F]/.test(name)); pName.classList.toggle('gold', !!gold);
      pName.textContent = name; pName.style.setProperty('--wdur', dur + 'ms'); void pName.offsetWidth; pName.classList.add('writing');
    },
    prophecy: function (t, gold) { pProph.classList.remove('fade'); pProph.classList.toggle('gold', !!gold); pProph.textContent = t; void pProph.offsetWidth; pProph.classList.add('on'); },
    fade: function () { pName.classList.add('fade'); pProph.classList.add('fade'); },
    clear: function () { pName.classList.remove('writing', 'fade'); pName.innerHTML = '&nbsp;'; pProph.classList.remove('on', 'fade'); pProph.textContent = ''; }
  };

  /* ---------------- helpers ---------------- */
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var ease = { inOut: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }, out: function (t) { return 1 - Math.pow(1 - t, 3); } };
  function tween(ms, fn, e) {
    e = e || ease.inOut;
    return new Promise(function (res) {
      var t0 = performance.now();
      (function step(now) { var t = Math.min(1, (now - t0) / ms); fn(e(t), t); if (t < 1) requestAnimationFrame(step); else res(); })(t0);
    });
  }
  var isDeva = function (s) { return /[\u0900-\u097F]/.test(s); };
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------------- hand ---------------- */
  var hand = $('hand');
  var TIP = [34, 653], HS = 0.97, BASE_ROT = 7.5;
  var REST = { x: 1452, y: 706, rot: 10, lift: 0 };
  var hs = { x: REST.x, y: REST.y, rot: REST.rot, lift: 0 };
  var idleOn = true, tIdle = 0;
  function applyHand(extraX, extraY, extraR) {
    var s = HS * (1 + hs.lift * 0.05);
    hand.style.transform = 'translate(' + (hs.x + (extraX || 0) + hs.lift * 30) + 'px,' + (hs.y + (extraY || 0) - hs.lift * 46) + 'px) rotate(' +
      (BASE_ROT + hs.rot + (extraR || 0)) + 'deg) scale(' + s + ') translate(' + (-TIP[0]) + 'px,' + (-TIP[1]) + 'px)';
  }
  function idleLoop(now) {
    if (idleOn) {
      tIdle = now / 1000;
      applyHand(Math.sin(tIdle * 0.9) * 5, Math.sin(tIdle * 1.3) * 4 + Math.sin(tIdle * 0.37) * 3, Math.sin(tIdle * 0.7) * 1.2);
    }
    requestAnimationFrame(idleLoop);
  }
  applyHand(); requestAnimationFrame(idleLoop);
  function moveHand(to, ms) {
    var from = { x: hs.x, y: hs.y, rot: hs.rot, lift: hs.lift };
    return tween(ms, function (k) {
      hs.x = from.x + (to.x - from.x) * k; hs.y = from.y + (to.y - from.y) * k;
      hs.rot = from.rot + ((to.rot == null ? from.rot : to.rot) - from.rot) * k;
      hs.lift = from.lift + ((to.lift == null ? from.lift : to.lift) - from.lift) * k;
      // arc: lift in the middle of a travel
      var arc = Math.sin(Math.PI * k) * (to.arc || 0);
      applyHand(0, -arc, 0);
    });
  }

  /* ---------------- writing ---------------- */
  var cv = $('ink'), ctx = cv.getContext('2d');
  var CW = cv.width, CH = cv.height, CANVAS_TOP = 230; // canvas sits at local y 300 in the right page plane
  var off = document.createElement('canvas'); off.width = CW; off.height = CH;
  var octx = off.getContext('2d', { willReadFrequently: true });
  function fontFor(name, size) { return isDeva(name) ? '400 ' + Math.round(size * 0.82) + "px 'SD Deva'" : size + "px 'SD Script'"; }
  function renderName(name, gold) {
    var size = 290, x0 = 45, maxW = 800, baseY = 285;
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, CW, CH);
    octx.font = fontFor(name, size);
    while (octx.measureText(name).width > maxW && size > 110) { size -= 6; octx.font = fontFor(name, size); }
    var w = octx.measureText(name).width;
    var x = x0 + Math.max(0, (maxW - w) * 0.35);
    octx.textBaseline = 'alphabetic';
    // ink bleed
    octx.shadowColor = gold ? 'rgba(255,190,60,.85)' : 'rgba(30,8,6,.45)'; octx.shadowBlur = gold ? 14 : 2.5;
    var g = octx.createLinearGradient(0, baseY - size * .8, 0, baseY + size * .3);
    if (gold) { g.addColorStop(0, '#fff1b8'); g.addColorStop(.45, '#e0a52a'); g.addColorStop(.75, '#a8660f'); g.addColorStop(1, '#f7cf63'); }
    else { g.addColorStop(0, '#2a1512'); g.addColorStop(.55, '#0e0907'); g.addColorStop(1, '#1d0d0a'); }
    octx.fillStyle = g; octx.fillText(name, x, baseY);
    octx.shadowBlur = 0;
    // glossy highlight on top half of strokes
    octx.globalCompositeOperation = 'source-atop';
    var hg = octx.createLinearGradient(0, baseY - size * .7, 0, baseY);
    hg.addColorStop(0, 'rgba(255,240,230,.0)'); hg.addColorStop(.35, 'rgba(255,240,230,.16)'); hg.addColorStop(.5, 'rgba(255,240,230,0)');
    octx.fillStyle = hg; octx.fillRect(0, 0, CW, CH);
    octx.globalCompositeOperation = 'source-over';
    // column profile for the pen path
    var data = octx.getImageData(0, 0, CW, CH).data, cols = [], xs = -1, xe = -1;
    for (var cx = 0; cx < CW; cx++) {
      var top = -1, bot = -1;
      for (var cy = 0; cy < CH; cy += 2) { if (data[(cy * CW + cx) * 4 + 3] > 60) { if (top < 0) top = cy; bot = cy; } }
      cols.push(top < 0 ? null : [top, bot]);
      if (top >= 0) { if (xs < 0) xs = cx; xe = cx; }
    }
    return { cols: cols, xs: xs, xe: xe, size: size, baseY: baseY };
  }
  function penPath(R) {
    // time weight per column: ink columns slow, gaps fast; head y bobs between stroke top and bottom
    var pts = [], period = R.size * 0.34, lastY = R.baseY - R.size * .25, cum = 0;
    for (var x = R.xs; x <= R.xe; x++) {
      var c = R.cols[x], y;
      if (c) { var mid = (c[0] + c[1]) / 2, half = Math.min(R.size * .42, (c[1] - c[0]) / 2); y = mid + half * Math.sin((x - R.xs) / period * Math.PI * 2); }
      else y = R.baseY - R.size * .18;
      lastY = lastY + (y - lastY) * 0.35; // smooth
      cum += c ? 1 : 0.3;
      pts.push({ x: x, y: lastY, t: cum });
    }
    pts.forEach(function (p) { p.t /= cum; });
    return pts;
  }
  function headAt(pts, k) { // binary search by time
    var lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (pts[m].t < k) lo = m; else hi = m; }
    return pts[hi];
  }
  function toStage(lx, ly) { return mapPt(HM.right, lx, ly + CANVAS_TOP); }
  var SLANT = Math.tan(17 * Math.PI / 180);
  function drawReveal(hx, hy) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH);
    ctx.save(); ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(hx + hy * SLANT + 2, 0); ctx.lineTo(hx - (CH - hy) * SLANT + 2, CH); ctx.lineTo(0, CH); ctx.closePath();
    ctx.clip(); ctx.drawImage(off, 0, 0); ctx.restore();
  }

  var prophecyEl = $('prophecy'), sealEl = $('seal'), beadEl = $('bead');
  function pick(L, key) { return L[hash(key) % L.length]; }
  function prophecyFor(name) {
    var L = window.SD_PROPHECIES || ['Diary ne tumhara naam yaad rakh liya.'];
    return pick(L, name.toLowerCase()).replace(/\{name\}/g, name);
  }
  function lineFor(item) {
    if (item.kind === 'jodi') return pick(window.SD_JODI || ['{a} aur {b}: {p}%'], item.a.toLowerCase() + '|' + item.b.toLowerCase())
      .replace(/\{a\}/g, item.a).replace(/\{b\}/g, item.b).replace(/\{p\}/g, item.pct);
    if (item.kind === 'raaz') return pick(window.SD_RAAZ || ['{n} naam! Diary ka raaz khul gaya.'], String(item.n)).replace(/\{n\}/g, item.n);
    if (item.gold) return pick(window.SD_LEGENDARY || ['{name}, sone ki syahi tumhare naam.'], item.name.toLowerCase() + todayKey()).replace(/\{name\}/g, item.name);
    return prophecyFor(item.name);
  }

  async function writeName(name, gold) {
    await ensureFont(name);
    var R = renderName(name, gold);
    if (R.xs < 0) return;
    var pts = penPath(R), dur = Math.min(3400, Math.max(2100, 1600 + name.length * 150));
    setTimeout(function () { pv.write(name, dur, gold); }, 650);
    // approach the first stroke
    var p0 = pts[0], s0 = toStage(p0.x, p0.y);
    idleOn = false;
    await moveHand({ x: s0[0], y: s0[1], rot: 0, lift: 0, arc: 40 }, 650);
    audio.scratch(true);
    var lastS = s0;
    await tween(dur, function (k) {
      var p = headAt(pts, k), s = toStage(p.x, p.y);
      drawReveal(p.x, p.y);
      var t = performance.now() / 1000;
      hs.x = s[0]; hs.y = s[1];
      var speed = Math.hypot(s[0] - lastS[0], s[1] - lastS[1]); lastS = s;
      audio.scratchLevel(Math.min(1, speed / 9) * (R.cols[p.x] ? 1 : 0.15));
      applyHand(0, 0, Math.sin(t * 9) * 1.4 + (p.y - R.baseY) * 0.02);
    }, function (t) { return t < .06 ? t * t / .12 : (t > .94 ? 1 - (1 - t) * (1 - t) / .12 : t); });
    drawReveal(CW + 400, CH / 2);
    audio.scratch(false);
    // red ink bead at the end of the last stroke
    var lastCol = R.cols[R.xe];
    beadEl.style.left = (R.xe + 10) + 'px';
    beadEl.style.top = (CANVAS_TOP + (lastCol ? lastCol[1] : R.baseY) - 14) + 'px';
    beadEl.classList.add('on');
    audio.drip();
    // lift away to rest
    await moveHand({ x: REST.x, y: REST.y, rot: REST.rot, lift: 1, arc: 60 }, 750);
    moveHand({ x: REST.x, y: REST.y, rot: REST.rot, lift: 0 }, 500).then(function () { idleOn = true; });
  }

  var fontReady = {};
  function ensureFont(name) {
    var f = fontFor(name, 100), key = f;
    if (fontReady[key]) return Promise.resolve();
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return document.fonts.load(f, name).then(function () { fontReady[key] = 1; }).catch(function () { });
  }

  async function prophesy(item) {
    prophecyEl.textContent = lineFor(item);
    prophecyEl.classList.toggle('gold', !!item.gold); sealEl.classList.toggle('gold', !!item.gold);
    pv.prophecy(prophecyEl.textContent, item.gold);
    prophecyEl.classList.remove('on', 'fadeout'); void prophecyEl.offsetWidth; prophecyEl.classList.add('on');
    await sleep(1700);
    sealEl.classList.remove('stamp', 'fadeout'); void sealEl.offsetWidth; sealEl.classList.add('stamp');
    await sleep(340);
    audio.thump(); if (item.gold) audio.chime();
    var w = $('world'); w.classList.remove('thump'); void w.offsetWidth; w.classList.add('thump');
    await sleep(420);
  }

  async function clearPage(name) {
    audio.swish();
    [cv, prophecyEl, sealEl, beadEl].forEach(function (el) { el.classList.add('fadeout'); });
    pv.fade();
    pushHistory(name);
    await sleep(900);
    ctx.clearRect(0, 0, CW, CH);
    pv.clear();
    prophecyEl.classList.remove('on'); prophecyEl.textContent = '';
    sealEl.classList.remove('stamp'); beadEl.classList.remove('on');
    [cv, prophecyEl, sealEl, beadEl].forEach(function (el) { el.classList.remove('fadeout'); });
  }

  /* ---------------- left page history ---------------- */
  var hist = store.get('history', []);
  var AGE_OP = [1, .78, .58, .42, .28];
  function renderHistory(animateFirst) {
    var ol = $('history'); ol.innerHTML = '';
    hist.slice(0, 5).forEach(function (n, i) {
      var li = document.createElement('li'); li.textContent = n; if (isDeva(n)) li.className = 'deva';
      li.style.opacity = AGE_OP[i];
      if (i === 0 && animateFirst) { li.classList.add('enter'); requestAnimationFrame(function () { requestAnimationFrame(function () { li.classList.remove('enter'); }); }); }
      ol.appendChild(li);
    });
  }
  function pushHistory(n) { hist.unshift(n); hist = hist.slice(0, 5); store.set('history', hist); renderHistory(true); }
  renderHistory(false);

  /* ---------------- counter ---------------- */
  function setCount(n) { $('countNum').textContent = n; $('pCount').textContent = n; }
  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var counter = store.get('counter', { day: todayKey(), n: 0 });
  function bumpCount() {
    if (counter.day !== todayKey()) counter = { day: todayKey(), n: 0 };
    counter.n++; store.set('counter', counter); setCount(counter.n); renderGoal();
  }
  if (counter.day !== todayKey()) counter = { day: todayKey(), n: 0 };
  setCount(counter.n);

  /* ---------------- names: filter + queue ---------------- */
  var LISTS = window.SD_LISTS || { EXACT: [], CONTAINS: [], NOT_NAMES: [] };
  var collapse = function (s) { return s.toLowerCase().replace(/(.)\1+/g, '$1'); };
  var EXACT = {}, NOTN = {};
  LISTS.EXACT.forEach(function (w) { EXACT[collapse(w)] = 1; });
  var NOTC = {};
  LISTS.NOT_NAMES.forEach(function (w) { NOTN[w.toLowerCase()] = 1; NOTC[collapse(w)] = 1; });
  // a word is 'not a name' if it is listed, or is a stretched listed word ("hiiii", "brooo"); plain collapse would turn Meera into mera
  var notName = function (w) { var l = w.toLowerCase(); return !!(NOTN[l] || (/(.)\1\1/.test(l) && NOTC[collapse(l)])); };
  var CONTAINS = LISTS.CONTAINS.map(collapse);
  function isAbusive(name) {
    var words = name.split(/\s+/), joined = collapse(words.join(''));
    if (EXACT[joined]) return true;
    for (var i = 0; i < words.length; i++) if (EXACT[collapse(words[i])]) return true;
    for (var j = 0; j < CONTAINS.length; j++) if (joined.indexOf(CONTAINS[j]) >= 0) return true;
    return false;
  }
  var PREFIX = /^(?:(?:hi|hii|hello|hey|namaste|hlo)\s+)?(?:(?:my\s+name\s+is|my\s+name|name\s+is|naam\s+hai|mera\s+naam|mera\s+name|meri\s+naam|naam|name|i\s+am|i'm|im|main|mai|me|मेरा\s+नाम|नाम)(?:\s*[:\-–]\s*|\s+))?/i;
  var SUFFIX = /\s+(?:hai|he|h|hu|hoon|hun|here|ji|है|हूँ|हूं)$/i;
  function extractName(text) {
    if (!text) return null;
    var t = String(text).normalize('NFC');
    if (/(https?:|www\.|\.(com|in|net|org|ly|gg|io|me|xyz|co)\b|@\w)/i.test(t)) return null;
    t = t.replace(/:[a-z0-9_\-]+:/gi, ' ');                 // YouTube :emoji: codes
    t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, ' '); // emoji
    t = t.replace(/[.!?,~*'"“”‘’()\[\]{}|_\-–—:;।]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || /\d/.test(t)) return null;
    t = t.replace(PREFIX, '').replace(SUFFIX, '').trim();
    var words = t.split(' ').filter(Boolean);
    if (words.length < 1 || words.length > 2) return null;
    var latin = /^[A-Za-z]+$/, deva = /^[\u0900-\u097F]+$/;
    var allLatin = words.every(function (w) { return latin.test(w); }), allDeva = words.every(function (w) { return deva.test(w) && /[\u0904-\u0939\u0958-\u0961\u0972-\u097F]/.test(w); });
    if (!allLatin && !allDeva) return null;
    var letters = words.join('').length; // UTF-16 length is fine for Latin + Devanagari (BMP)
    if (letters < 2 || letters > 20) return null;
    if (words.some(notName)) return null;
    if (allLatin && words.some(function (w) { return /^(.)\1+$/i.test(w) || !/[aeiouy]/i.test(w); })) return null; // "aaaa", "xyz"
    if (allLatin) words = words.map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); });
    var name = words.join(' ');
    if (isAbusive(name)) return null;
    return name;
  }
  var queue = [], recent = {}, authors = {}, QMAX = 60, DEDUPE_MS = 20 * 60 * 1000, AUTHOR_MS = 3 * 60 * 1000;
  var stats = { seen: 0, accepted: 0, rejected: 0, jodi: 0, superchat: 0, lastRejected: [] };
  // "!jodi Rahul Priya", "jodi Rahul Priya", "Rahul + Priya", "Rahul & Priya", "Rahul ❤ Priya"
  var JODI_RE = /^\s*!?\s*(?:jodi|jodee|जोड़ी|जोडी)\s*[:\-]?\s+(\S+)\s+(?:(?:aur|and|&|\+|और)\s+)?(\S+)\s*$/i;
  var PAIR_RE = /^\s*(\S+)\s*(?:\+|&|❤️?|♥️?|💕|💖|x)\s*(\S+)\s*$/i;
  function parseJodi(text) {
    var t = String(text || '').normalize('NFC'), m = t.match(JODI_RE) || t.match(PAIR_RE);
    if (!m) return null;
    var a = extractName(m[1]), b = extractName(m[2]);
    if (!a || !b || a.indexOf(' ') >= 0 || b.indexOf(' ') >= 0 || a.toLowerCase() === b.toLowerCase()) return null;
    if (isDeva(a) !== isDeva(b)) return null;              // one font per page
    var key = [a.toLowerCase(), b.toLowerCase()].sort().join('|');
    return { a: a, b: b, key: key, pct: 41 + (hash(key) % 59), name: a + (isDeva(a) ? ' और ' : ' & ') + b };
  }
  function reject(why, text) { stats.rejected++; stats.lastRejected.unshift(why + ': ' + String(text).slice(0, 40)); stats.lastRejected.length = Math.min(stats.lastRejected.length, 6); log('reject', why, text); return null; }
  // meta: { who: display name, img: avatar url, superchat: '₹100' }
  function offer(text, author, source, meta) {
    stats.seen++; meta = meta || {};
    var now = Date.now(), item = null, j = parseJodi(text);
    if (j) item = { name: j.name, a: j.a, b: j.b, pct: j.pct, kind: 'jodi', dkey: 'jodi:' + j.key };
    else {
      var name = extractName(text);
      if (!name && meta.superchat && meta.who) name = extractName(meta.who.replace(/^@/, '').split(/[\s_\-.]/)[0]);
      if (!name) return reject('filtered', text);
      item = { name: name, kind: 'name', dkey: name.toLowerCase() };
    }
    var vip = !!meta.superchat;
    if (!vip) {
      if (recent[item.dkey] && now - recent[item.dkey] < DEDUPE_MS) return reject('duplicate', text);
      if (author && authors[author] && now - authors[author] < AUTHOR_MS) return reject('author-cooldown', text);
      if (queue.length >= QMAX) return reject('queue-full', text);
    }
    recent[item.dkey] = now; if (author) authors[author] = now;
    item.src = source || 'chat'; item.who = meta.who || ''; item.img = meta.img || ''; item.superchat = meta.superchat || '';
    if (vip) { item.gold = true; stats.superchat++; }
    if (item.kind === 'jodi') stats.jodi++;
    // Super Chat jumps the line (behind other Super Chats); real names always go ahead of demo names
    var at = queue.length;
    if (vip) { at = 0; while (at < queue.length && queue[at].superchat) at++; }
    else { while (at > 0 && queue[at - 1].src === 'demo') at--; }
    queue.splice(at, 0, item); stats.accepted++;
    if (item.src !== 'demo') lastChatName = now;
    log('accept', item.name, source); renderQueue(); kick();
    if (item.src === 'chat' || item.src === 'test') toast(item, at + 1 + (busy ? 1 : 0));
    return item.name;
  }
  var lastChatName = 0;
  function renderQueue() {
    var ol = $('queueList'); ol.innerHTML = '';
    var real = queue.slice(0, 4);
    var pq = $('pQueue');
    if (!real.length) pq.innerHTML = '<span class="empty">Diary intezaar kar rahi hai...</span>';
    else pq.textContent = real.map(function (q, i) { return (i + 1) + '. ' + q.name; }).join(' \u00b7 ') + (queue.length > 4 ? '  +' + (queue.length - 4) : '');
    if (!real.length) { var e = document.createElement('li'); e.className = 'empty'; e.textContent = 'Diary intezaar kar rahi hai... chat mein naam likho'; ol.appendChild(e); return; }
    real.forEach(function (q) {
      var li = document.createElement('li'); li.textContent = q.name;
      li.className = (isDeva(q.name) ? 'deva ' : '') + (q.gold ? 'gold' : '');
      ol.appendChild(li);
    });
    if (queue.length > 4) { var m = document.createElement('li'); m.className = 'more'; m.textContent = '+' + (queue.length - 4) + ' aur intezaar mein'; ol.appendChild(m); }
  }
  renderQueue();

  /* ---------------- toast: "Rahul, tum line mein #3 ho" ---------------- */
  var toastQ = [], toastBusy = false;
  function toast(item, pos) { toastQ.push({ t: (item.kind === 'jodi' ? item.a + ' + ' + item.b : item.name) + (pos <= 1 ? ', agla number tumhara!' : ', tum line mein #' + pos + ' ho'), img: item.img, gold: item.gold }); if (toastQ.length > 3) toastQ.shift(); if (!toastBusy) nextToast(); }
  async function nextToast() {
    var x = toastQ.shift(); if (!x) { toastBusy = false; return; } toastBusy = true;
    var el = $('toast'), pel = $('pToast');
    el.innerHTML = ''; if (x.img) { var im = new Image(); im.src = x.img; im.alt = ''; im.referrerPolicy = 'no-referrer'; el.appendChild(im); }
    var sp = document.createElement('span'); sp.textContent = x.t; el.appendChild(sp);
    el.classList.toggle('gold', !!x.gold); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    pel.textContent = x.t; pel.classList.remove('on'); void pel.offsetWidth; pel.classList.add('on');
    await sleep(toastQ.length ? 2400 : 3600);
    el.classList.remove('on'); pel.classList.remove('on'); await sleep(450); nextToast();
  }

  /* ---------------- banner over the scene (whose kismat, legendary, jodi, super chat, ritual) ---------------- */
  function banner(item) {
    var el = $('banner'), lab = $('pLabel');
    if (!item) { el.classList.remove('on'); lab.textContent = 'Diary likh rahi hai'; lab.classList.remove('gold'); return; }
    var top = '', sub = '';
    if (item.kind === 'raaz') { top = 'Diary ka raaz khula'; sub = item.n + ' naam pure!'; }
    else if (item.kind === 'jodi') { top = 'Jodi ki kismat'; sub = item.pct + '% match?'; }
    else if (item.superchat) { top = 'Super Chat ' + item.superchat; sub = 'sone ka panna'; }
    else if (item.gold) { top = '\u2726 Legendary kismat \u2726'; sub = 'sone ki syahi'; }
    if (item.who && item.kind !== 'raaz') sub = (sub ? sub + ' \u00b7 ' : '') + item.who.replace(/^@?/, '@');
    if (!top && !sub) { banner(null); return; }
    el.innerHTML = '';
    if (item.img) { var im = new Image(); im.src = item.img; im.alt = ''; im.referrerPolicy = 'no-referrer'; el.appendChild(im); }
    var box = document.createElement('div');
    if (top) { var a = document.createElement('b'); a.textContent = top; box.appendChild(a); }
    if (sub) { var s = document.createElement('small'); s.textContent = sub; box.appendChild(s); }
    el.appendChild(box);
    el.classList.toggle('gold', !!(item.gold || item.kind === 'raaz'));
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    lab.textContent = top || ('Diary likh rahi hai ' + sub); lab.classList.toggle('gold', !!item.gold);
  }

  /* ---------------- main loop ---------------- */
  var waiter = null, busy = false, lastRealName = Date.now();
  function kick() { if (waiter) { var w = waiter; waiter = null; w(); } }
  function waitForWork(ms) { return new Promise(function (r) { waiter = r; setTimeout(function () { if (waiter === r) { waiter = null; r(); } }, ms); }); }
  async function loop() {
    await sleep(TEST && params.get('firstdelay') ? +params.get('firstdelay') : 1600);
    for (;;) {
      if (!queue.length) {
        if (demo.shouldFeed()) { demo.feed(); }
        else { await waitForWork(1500); continue; }
      }
      var item = queue.shift(); renderQueue();
      if (item.src !== 'demo') lastRealName = Date.now();
      if (item.kind !== 'raaz' && !item.gold) item.gold = rollLegendary(item);
      busy = true; state.current = item.name;
      try {
        banner(item);
        await writeName(item.name, item.gold);
        await prophesy(item);
        if (item.kind !== 'raaz') bumpCount();
        var realWaiting = queue.some(function (q) { return q.src !== 'demo'; });
        await sleep(item.gold || item.kind === 'raaz' ? 5600 : realWaiting ? (queue.length > 3 ? 2200 : 3200) : 4600);
        banner(null);
        await clearPage(item.kind === 'jodi' ? item.a + ' + ' + item.b : item.kind === 'raaz' ? 'Raaz \u2726 ' + item.n : item.name);
        if (item.kind !== 'raaz' && counter.n === nextGoal(counter.n - 1)) queue.unshift({ name: 'Diary ka Raaz', kind: 'raaz', n: counter.n, gold: true, src: 'event' });
        renderGoal();
      } catch (e) { report('scene error: ' + e.message); banner(null); }
      busy = false; state.current = null;
      await sleep(queue.length ? 400 : 1800);
    }
  }

  /* ---------------- legendary roll, milestones, Shraap ki Ghadi ---------------- */
  var sinceGold = store.get('sinceGold', 0);
  function rollLegendary(item) {
    var chance = ritual.active() ? 0.25 : 0.04;
    if (item.src === 'demo') chance /= 2;
    var g = Math.random() < chance || (item.src !== 'demo' && sinceGold >= 30);
    sinceGold = g ? 0 : sinceGold + 1; store.set('sinceGold', sinceGold);
    return g;
  }
  var GOALS = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000];
  function nextGoal(n) { for (var i = 0; i < GOALS.length; i++) if (GOALS[i] > n) return GOALS[i]; return (Math.floor(n / 500) + 1) * 500; }
  function renderGoal() {
    var n = counter.n, g = nextGoal(n), prev = 0;
    for (var i = 0; i < GOALS.length; i++) if (GOALS[i] <= n) prev = GOALS[i];
    $('goalText').textContent = 'Agla raaz: ' + n + ' / ' + g + ' naam';
    $('goalBar').style.width = Math.max(4, Math.min(100, (n - prev) / Math.max(1, g - prev) * 100)) + '%';
    $('pGoal').textContent = 'Agla raaz ' + n + '/' + g;
  }
  var ritual = {
    was: false,
    active: function () { return new Date().getMinutes() < 5; },
    tick: function () {
      var now = new Date(), m = now.getMinutes(), on = m < 5, el = $('ritualText'), pel = $('pRitual');
      if (on) { el.textContent = 'Shraap ki Ghadi chal rahi hai! Golden kismat 6 guna'; }
      else { var left = 60 - m; el.textContent = 'Shraap ki Ghadi: ' + left + ' min mein'; }
      pel.textContent = el.textContent;
      el.classList.toggle('hot', on || m >= 55); pel.classList.toggle('hot', on || m >= 55);
      document.body.classList.toggle('ritual', on);
      if (on && !ritual.was) { audio.bell(); flash('Shraap ki Ghadi shuru', 'agle 5 minute golden syahi zyada girti hai'); }
      ritual.was = on;
    }
  };
  function flash(top, sub) {
    var el = $('banner'); if (busy && el.classList.contains('on')) return;
    el.innerHTML = '<div><b></b><small></small></div>'; el.querySelector('b').textContent = top; el.querySelector('small').textContent = sub;
    el.classList.add('gold'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    setTimeout(function () { if (!busy) el.classList.remove('on'); }, 6000);
  }

  /* ---------------- demo ---------------- */
  // A shuffled deck of 300+ names (js/names.js). No name repeats until the whole deck is used; the deck survives reloads.
  var DEMO = (window.SD_DEMO_NAMES && window.SD_DEMO_NAMES.length > 10) ? window.SD_DEMO_NAMES :
    ['Meera', 'Aarav', 'Ananya', 'Kabir', 'Ishita', 'Rohan', 'Zoya', 'मीरा', 'Vihaan', 'Arjun', 'Tanvi', 'आरव', 'Riya', 'Kunal'];
  var deck = store.get('deck', null);
  function shuffleDeck() {
    var a = DEMO.slice(), last = deck && deck.cards && deck.cards[deck.cards.length - 1];
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    if (a[0] === last) a.push(a.shift());
    deck = { size: DEMO.length, cards: a, i: 0 }; store.set('deck', deck);
  }
  if (!deck || deck.size !== DEMO.length || !deck.cards || deck.i >= deck.cards.length) shuffleDeck();
  function nextDemo() {
    if (deck.i >= deck.cards.length) shuffleDeck();
    for (var tries = 0; tries < 5; tries++) {
      var n = deck.cards[deck.i++]; if (deck.i >= deck.cards.length) shuffleDeck();
      var r = recent[n.toLowerCase()];
      if (!r || Date.now() - r > DEDUPE_MS) { store.set('deck', deck); return n; } // skip a name a real viewer just had
    }
    store.set('deck', deck); return deck.cards[deck.i] || 'Meera';
  }
  var demo = {
    shouldFeed: function () {
      if (cfg.mode !== 'live') return true;           // demo mode
      if (!chat.healthy) return true;                 // API failing -> never an empty stream
      return cfg.demoQuiet && Date.now() - lastRealName > 60000;
    },
    feed: function () {
      var n = nextDemo();
      queue.push({ name: n, src: 'demo', kind: 'name' }); renderQueue();
    }
  };

  /* ---------------- settings ---------------- */
  function parseVideoId(s) {
    s = (s || '').trim(); if (!s) return '';
    var m = s.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/); if (m) return m[1];
    return /^[A-Za-z0-9_-]{11}$/.test(s) ? s : s;
  }
  var cfg = Object.assign({ key: '', vid: '', chan: '', demoQuiet: true, mode: 'demo', sound: false }, store.get('cfg', {}));
  if (params.get('key')) cfg.key = params.get('key');
  if (params.get('v')) cfg.vid = parseVideoId(params.get('v'));
  if (params.get('channel')) cfg.chan = params.get('channel');
  if (params.get('demo') === '1') cfg.mode = 'demo'; else if (cfg.key && (cfg.vid || cfg.chan)) cfg.mode = 'live';
  if (params.get('key') || params.get('v')) {
    store.set('cfg', cfg);
    // keep the key out of the address bar (it would be visible on stream)
    try { if (!TEST) history.replaceState(null, '', location.pathname); } catch (e) { }
  }
  function saveCfg() { store.set('cfg', cfg); }

  var state = { current: null };
  var lastError = '';
  function report(msg) { lastError = new Date().toLocaleTimeString() + ' ' + msg; log('error', msg); }

  /* ---------------- chat: YouTube Data API v3 ---------------- */
  var API = 'https://www.googleapis.com/youtube/v3/', STREAM = 'https://youtube.googleapis.com/youtube/v3/liveChat/messages/stream';
  var BUDGET = 9500; // of 10,000 free units/day; liveChatMessages.list = 5 units, videos.list = 1, search.list uses its own bucket
  function ptParts() {
    try {
      var f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      var o = {}; f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      return { day: o.year + '-' + o.month + '-' + o.day, secsLeft: 86400 - ((+o.hour % 24) * 3600 + (+o.minute) * 60 + (+o.second)) };
    } catch (e) { return { day: new Date().toISOString().slice(0, 10), secsLeft: 43200 }; }
  }
  var quota = store.get('quota', { day: '', used: 0 });
  function spend(u) { var p = ptParts(); if (quota.day !== p.day) quota = { day: p.day, used: 0 }; quota.used += u; store.set('quota', quota); }
  function unitsLeft() { var p = ptParts(); if (quota.day !== p.day) return BUDGET; return BUDGET - quota.used; }

  /* Chat reading, v2.
     - liveChatMessages.streamList: YouTube pushes new messages the moment they are posted (each call ~10 s, 5 units).
     - Fast mode (back-to-back streams, names in 1-2 s) whenever people are watching or chatting and today's quota has room.
     - Slow mode (one check every ~4 min) when nobody is watching, so the free 10,000 units last the whole day.
     - Viewer count via videos.list (1 unit, every 2 min). Falls back to liveChatMessages.list if streaming fails. */
  var chat = {
    healthy: false, chatId: null, vid: '', pageToken: null, first: true, timer: null, vtimer: null, backoff: 15000, lastPoll: null, nextMs: 0, polls: 0,
    viewers: null, lastMsgAt: 0, mode: '-', useList: false, streamFails: 0, run: 0, wake: null, seen: {}, seenQ: [],
    stop: function () { clearTimeout(chat.timer); clearTimeout(chat.vtimer); chat.timer = null; chat.healthy = false; chat.run++; if (chat.abort) try { chat.abort.abort(); } catch (e) { } chat.mode = '-'; },
    start: function () {
      chat.stop(); chat.chatId = null; chat.pageToken = null; chat.first = true; chat.backoff = 15000; chat.viewers = null;
      if (cfg.mode !== 'live' || !cfg.key) return;
      chat.resolve();
    },
    call: function (path, units) {
      spend(units);
      return fetch(API + path + '&key=' + encodeURIComponent(cfg.key), { cache: 'no-store' }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var reason = (j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || (j.error && j.error.status) || ('http ' + r.status); var err = new Error(reason); err.status = r.status; throw err; }
          return j;
        });
      });
    },
    resolve: async function () {
      var run = ++chat.run;
      try {
        var vid = cfg.vid;
        if (!vid && cfg.chan) vid = await chat.findLive();
        if (!vid) throw new Error('video ID nahi mila (live abhi shuru hua ho toh 1-2 min ruko)');
        var j = await chat.call('videos?part=liveStreamingDetails&id=' + encodeURIComponent(vid), 1);
        var it = j.items && j.items[0], d = it && it.liveStreamingDetails, id = d && d.activeLiveChatId;
        if (!id) {
          if (cfg.chan) { var v2 = await chat.findLive(); if (v2 && v2 !== vid) { cfg.vid = v2; saveCfg(); return chat.resolve(); } }
          throw new Error('is video pe active live chat nahi hai');
        }
        if (run !== chat.run) return;
        chat.vid = vid; chat.chatId = id; chat.first = true; chat.pageToken = null; chat.backoff = 15000;
        chat.setViewers(d);
        chat.vtimer = setTimeout(chat.checkViewers, 120000);
        chat.loop(run);
      } catch (e) { chat.fail(e, 60000, true); }
    },
    findLive: async function () {
      var j = await chat.call('search?part=id&type=video&eventType=live&channelId=' + encodeURIComponent(cfg.chan), 0);
      return j.items && j.items[0] && j.items[0].id && j.items[0].id.videoId;
    },
    setViewers: function (d) {
      var v = d && d.concurrentViewers; chat.viewers = v == null ? null : +v;
      $('viewers').textContent = chat.viewers >= 2 ? chat.viewers + ' log diary dekh rahe hain' : '';
      $('pViewers').textContent = $('viewers').textContent;
    },
    checkViewers: async function () {
      if (cfg.mode !== 'live' || !chat.vid) return;
      try {
        if (unitsLeft() > 50) {
          var j = await chat.call('videos?part=liveStreamingDetails&id=' + encodeURIComponent(chat.vid), 1);
          var d = j.items && j.items[0] && j.items[0].liveStreamingDetails;
          if (d && d.actualEndTime && !d.activeLiveChatId) { report('live khatam; naya live dhoondh rahi hoon'); cfg.vid = ''; saveCfg(); return chat.start(); }
          var was = chat.viewers; chat.setViewers(d);
          if (!was && chat.viewers > 0 && chat.wake) chat.wake();   // someone arrived -> switch to fast now
        }
      } catch (e) { log('viewers', e.message); }
      chat.vtimer = setTimeout(chat.checkViewers, 120000);
    },
    // ---- budget: keep enough for slow mode until the Pacific-midnight reset, spend the rest on fast mode
    gap: function () {
      var p = ptParts(), left = unitsLeft(), now = Date.now();
      var reserve = p.secsLeft / 240 * 5 + p.secsLeft / 120;            // slow mode + viewer checks till reset
      var active = chat.viewers == null || chat.viewers > 0 || now - chat.lastMsgAt < 5 * 60000 || queue.some(function (q) { return q.src === 'chat'; });
      var paced = p.secsLeft * 1000 / Math.max(1, left / 5);              // even spread of what is left
      var callMs = chat.useList ? 0 : 10000;                              // a stream call itself stays open ~10 s
      if (active && left - reserve > 25) { chat.mode = 'FAST'; return chat.useList ? 8000 : 300; }
      if (active) { chat.mode = 'paced'; return Math.max(chat.useList ? 8000 : 1500, paced - callMs); }
      chat.mode = 'slow (koi viewer nahi)'; return Math.max(240000 - callMs, paced - callMs);
    },
    loop: async function (run) {
      while (run === chat.run && cfg.mode === 'live') {
        if (unitsLeft() < 5) {
          report('aaj ka free quota khatam; reset Pacific midnight pe (IST dopahar ~12:30-1:30). Tab tak demo naam.');
          chat.healthy = false; chat.mode = 'quota khatam';
          await chat.wait(Math.min(ptParts().secsLeft * 1000 + 60000, 3600000), run); continue;
        }
        try {
          if (chat.useList) await chat.listOnce(); else await chat.streamOnce(run);
          chat.healthy = true; chat.backoff = 15000; chat.streamFails = 0;
        } catch (e) {
          if (run !== chat.run) return;
          if (e.message === 'quotaExceeded' || e.message === 'dailyLimitExceeded' || e.message === 'RESOURCE_EXHAUSTED') { quota.used = BUDGET; store.set('quota', quota); continue; }
          if (/liveChatEnded|liveChatNotFound|liveChatDisabled|forbidden|NOT_FOUND|FAILED_PRECONDITION/i.test(e.message)) return chat.fail(e, 120000, true);
          if (!chat.useList && ++chat.streamFails >= 3) { chat.useList = true; report('stream nahi chala (' + e.message + '); normal polling pe aa gayi'); continue; }
          chat.healthy = false; report('chat: ' + e.message);
          await chat.wait(chat.backoff, run); chat.backoff = Math.min(chat.backoff * 2, 300000); continue;
        }
        var g = chat.gap(); chat.nextMs = g;
        if (g > 400) await chat.wait(g, run);
      }
    },
    wait: function (ms, run) {
      return new Promise(function (res) {
        var done = function () { clearTimeout(chat.timer); chat.wake = null; res(); };
        chat.wake = done; chat.timer = setTimeout(done, ms);
      });
    },
    handle: function (items) {
      var fresh = chat.first, cutoff = Date.now() - 120000;
      (items || []).forEach(function (m) {
        if (m.id) { if (chat.seen[m.id]) return; chat.seen[m.id] = 1; chat.seenQ.push(m.id); if (chat.seenQ.length > 600) delete chat.seen[chat.seenQ.shift()]; }
        var sn = m.snippet || {}, au = m.authorDetails || {};
        // first batch after connecting = recent history: keep only the last 2 minutes
        if (fresh && sn.publishedAt && Date.parse(sn.publishedAt) < cutoff) return;
        var meta = { who: au.displayName || '', img: au.profileImageUrl || '' }, txt = '';
        if (!sn.type || sn.type === 'textMessageEvent') txt = sn.displayMessage || (sn.textMessageDetails && sn.textMessageDetails.messageText) || '';
        else if (sn.type === 'superChatEvent') { var sc = sn.superChatDetails || {}; meta.superchat = sc.amountDisplayString || 'Super Chat'; txt = sc.userComment || ''; }
        else if (sn.type === 'superStickerEvent') { var ss = sn.superStickerDetails || {}; meta.superchat = ss.amountDisplayString || 'Super Sticker'; txt = ''; }
        else return;
        chat.lastMsgAt = Date.now();
        offer(txt, au.channelId || sn.authorChannelId || '', 'chat', meta);
      });
      chat.first = false;
    },
    streamOnce: async function (run) {
      var url = STREAM + '?liveChatId=' + encodeURIComponent(chat.chatId) + '&part=snippet&part=authorDetails&maxResults=200&profileImageSize=88' +
        (chat.pageToken ? '&pageToken=' + encodeURIComponent(chat.pageToken) : '') + '&key=' + encodeURIComponent(cfg.key);
      spend(5);
      var ac = new AbortController(); chat.abort = ac;
      var kill = setTimeout(function () { try { ac.abort(); } catch (e) { } }, 35000);
      try {
        var r = await fetch(url, { cache: 'no-store', signal: ac.signal });
        if (!r.ok) {
          var j = await r.json().catch(function () { return {}; });
          var e0 = Array.isArray(j) ? j[0] : j, er = e0 && e0.error;
          var err = new Error((er && er.errors && er.errors[0] && er.errors[0].reason) || (er && er.status) || ('http ' + r.status)); err.status = r.status; throw err;
        }
        chat.lastPoll = new Date(); chat.polls++; chat.healthy = true;
        var onObj = function (o) {
          if (run !== chat.run) return;
          if (o.error) { var e2 = new Error((o.error.errors && o.error.errors[0] && o.error.errors[0].reason) || o.error.status || 'stream error'); throw e2; }
          if (o.nextPageToken) chat.pageToken = o.nextPageToken;
          chat.handle(o.items);
        };
        if (r.body && r.body.getReader) {
          var reader = r.body.getReader(), dec = new TextDecoder(), buf = '', depth = 0, inStr = false, esc = false, start = -1;
          for (;;) {
            var c = await reader.read(); if (c.done) break;
            var chunk = dec.decode(c.value, { stream: true }), base = buf.length; buf += chunk;
            for (var i = base; i < buf.length; i++) {
              var ch = buf[i];
              if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
              if (ch === '"') inStr = true;
              else if (ch === '{') { if (depth === 0) start = i; depth++; }
              else if (ch === '}') { depth--; if (depth === 0 && start >= 0) { onObj(JSON.parse(buf.slice(start, i + 1))); buf = buf.slice(i + 1); i = -1; start = -1; } }
            }
          }
        } else {
          var all = await r.json(); (Array.isArray(all) ? all : [all]).forEach(onObj);
        }
      } catch (e) {
        if (e.name === 'AbortError' && run !== chat.run) return;
        if (e.name === 'AbortError') return;     // our own 35 s safety cut, just reconnect
        throw e;
      } finally { clearTimeout(kill); }
    },
    listOnce: async function () {
      var q = 'liveChat/messages?liveChatId=' + encodeURIComponent(chat.chatId) + '&part=snippet,authorDetails&maxResults=200' + (chat.pageToken ? '&pageToken=' + encodeURIComponent(chat.pageToken) : '');
      var j = await chat.call(q, 5);
      chat.pageToken = j.nextPageToken || chat.pageToken; chat.lastPoll = new Date(); chat.polls++;
      chat.handle(j.items);
    },
    fail: function (e, retryMs, reresolve) {
      chat.healthy = false; report('chat: ' + (e && e.message || e));
      clearTimeout(chat.timer); clearTimeout(chat.vtimer); var run = ++chat.run;
      chat.timer = setTimeout(function () { if (run === chat.run) chat.resolve(); }, retryMs);
    }
  };

  /* ---------------- audio (procedural, after first tap) ---------------- */
  var audio = (function () {
    var ac = null, master, noise, scratchGain, enabled = store.get('sound', false);
    function init() {
      if (ac) return; var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); master = ac.createGain(); master.gain.value = enabled ? 0.9 : 0; master.connect(ac.destination);
      var len = ac.sampleRate * 2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; noise = b;
      // room tone
      var room = ac.createBufferSource(); room.buffer = noise; room.loop = true;
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
      var rg = ac.createGain(); rg.gain.value = 0.05; room.connect(lp); lp.connect(rg); rg.connect(master); room.start();
      // scratch bed
      var sc = ac.createBufferSource(); sc.buffer = noise; sc.loop = true;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 0.8;
      var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
      scratchGain = ac.createGain(); scratchGain.gain.value = 0; sc.connect(bp); bp.connect(hp); hp.connect(scratchGain); scratchGain.connect(master); sc.start();
      crackle();
    }
    function burst(freq, type, dur, gain, q) {
      if (!ac) return; var s = ac.createBufferSource(); s.buffer = noise;
      var f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
      var g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
    }
    function crackle() { if (!ac) return; if (Math.random() < .6) burst(2500 + Math.random() * 2500, 'highpass', .03, .05); setTimeout(crackle, 500 + Math.random() * 2600); }
    return {
      init: init,
      get enabled() { return enabled; },
      toggle: function () { enabled = !enabled; store.set('sound', enabled); init(); if (ac) { ac.resume(); master.gain.setTargetAtTime(enabled ? 0.9 : 0, ac.currentTime, .05); } return enabled; },
      resume: function () { if (ac && ac.state === 'suspended') ac.resume(); },
      scratch: function (on) { if (ac && !on) scratchGain.gain.setTargetAtTime(0, ac.currentTime, .04); },
      scratchLevel: function (v) { if (!ac) return; scratchGain.gain.setTargetAtTime((0.04 + 0.32 * v) * (0.75 + Math.random() * .5), ac.currentTime, .025); },
      drip: function () { if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(500, t + .09); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(g); g.connect(master); o.start(t); o.stop(t + .15); },
      thump: function () {
        if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
        o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .2);
        g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g); g.connect(master); o.start(t); o.stop(t + .35);
        burst(700, 'lowpass', .09, .5);
      },
      swish: function () { burst(1400, 'bandpass', .45, .12, .7); },
      tone: function (f, dur, gain, type, at) {
        if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0);
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
      },
      chime: function () { var me = this; [1568, 1976, 2349, 3136].forEach(function (f, i) { me.tone(f, 1.4, .09, 'sine', i * .09); me.tone(f * 2.01, .7, .03, 'sine', i * .09); }); },
      bell: function () { var me = this; [0, 1.6].forEach(function (at) { me.tone(98, 3.2, .35, 'sine', at); me.tone(196.5, 2.4, .12, 'triangle', at); me.tone(293, 1.8, .06, 'sine', at); }); }
    };
  })();

  /* ---------------- phone helpers ---------------- */
  var wake = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', function () { wake = null; }); } }
    catch (e) { report('wake lock: ' + e.message); }
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { keepAwake(); audio.resume(); } });
  keepAwake();

  var controls = $('controls'), hideT = null;
  function showControls() { controls.classList.add('show'); clearTimeout(hideT); hideT = setTimeout(function () { controls.classList.remove('show'); }, 4000); }
  function fsUpdate() { $('btnFs').hidden = !!document.fullscreenElement || !document.documentElement.requestFullscreen; }
  document.addEventListener('fullscreenchange', function () { fsUpdate(); setTimeout(fit, 120); });
  fsUpdate();
  $('btnFs').addEventListener('click', function () {
    var el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(function () {
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock(portrait ? 'portrait' : 'landscape').catch(function () { }); } catch (e) { }
    }).catch(function (e) { report('fullscreen: ' + e.message); });
  });
  function soundLabel() { $('btnSound').textContent = 'Sound: ' + (audio.enabled ? 'on' : 'off'); }
  soundLabel();
  $('btnSound').addEventListener('click', function () { audio.toggle(); soundLabel(); });
  $('btnGear').addEventListener('click', openSheet);

  var pressT = null, firstTap = true;
  var vp = $('viewport');
  vp.addEventListener('pointerdown', function (e) {
    if (e.target.closest('#sheet') || e.target.closest('#controls')) return;
    if (firstTap) { firstTap = false; audio.init(); audio.resume(); keepAwake(); }
    showControls();
    clearTimeout(pressT); pressT = setTimeout(openSheet, 1000);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { vp.addEventListener(ev, function () { clearTimeout(pressT); }); });
  vp.addEventListener('pointermove', function () { if (!pressT) return; });
  vp.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------------- settings sheet ---------------- */
  var sheet = $('sheet');
  function openSheet() {
    clearTimeout(pressT);
    $('fKey').value = cfg.key || ''; $('fVid').value = cfg.vid || ''; $('fChan').value = cfg.chan || '';
    $('fDemoQuiet').checked = !!cfg.demoQuiet; $('fCover').checked = !!cover;
    sheet.hidden = false; updateStatus();
  }
  function closeSheet() { sheet.hidden = true; }
  sheet.addEventListener('pointerdown', function (e) { if (e.target === sheet) closeSheet(); });
  $('btnClose').addEventListener('click', closeSheet);
  $('btnShowKey').addEventListener('click', function () { var k = $('fKey'); k.type = k.type === 'password' ? 'text' : 'password'; });
  function readForm() {
    cfg.key = $('fKey').value.trim(); cfg.vid = parseVideoId($('fVid').value); cfg.chan = $('fChan').value.trim();
    cfg.demoQuiet = $('fDemoQuiet').checked; cover = $('fCover').checked; store.set('cover', cover); fit();
  }
  $('btnSave').addEventListener('click', function () {
    readForm();
    if (!cfg.key || (!cfg.vid && !cfg.chan)) { report('API key aur video ID (ya channel ID) dono chahiye'); updateStatus(); return; }
    cfg.mode = 'live'; saveCfg(); lastRealName = Date.now(); chat.start(); updateStatus();
  });
  $('btnDemo').addEventListener('click', function () { readForm(); cfg.mode = 'demo'; saveCfg(); chat.stop(); updateStatus(); kick(); });
  $('btnTest').addEventListener('click', function () {
    var v = $('fTest').value; var n = offer(v, '', 'test');
    if (!n) report('test naam filter ho gaya: "' + v + '"'); else $('fTest').value = '';
    updateStatus();
  });
  $('btnReset').addEventListener('click', function () {
    hist = []; store.set('history', hist); renderHistory(false);
    counter = { day: todayKey(), n: 0 }; store.set('counter', counter); setCount(0); renderGoal(); updateStatus();
  });
  function updateStatus() {
    var lines = [
      'Mode: ' + (cfg.mode === 'live' ? 'LIVE chat' : 'DEMO'),
      'Chat: ' + (cfg.mode !== 'live' ? '-' : chat.healthy ? 'connected' : 'connecting / error'),
      'Chat ID mila: ' + (chat.chatId ? 'haan' : 'nahi'),
      'Speed: ' + (cfg.mode !== 'live' ? '-' : chat.mode) + (chat.useList ? ' (polling)' : ' (stream)') + '   Viewers: ' + (chat.viewers == null ? '?' : chat.viewers),
      'Last check: ' + (chat.lastPoll ? chat.lastPoll.toLocaleTimeString() : '-') + (chat.nextMs > 1000 ? '  (agla ~' + Math.round(chat.nextMs / 1000) + 's)' : ''),
      'Aaj ka quota (est.): ' + Math.max(0, BUDGET - unitsLeft()) + ' / ' + BUDGET + ' units',
      'Queue: ' + queue.length + '   Likh rahi: ' + (state.current || '-'),
      'Naam mile: ' + stats.accepted + '   Filter hue: ' + stats.rejected + '   Jodi: ' + stats.jodi + '   Super Chat: ' + stats.superchat,
      'Wake lock: ' + (wake ? 'on' : 'off'),
      'Last error: ' + (lastError || '-')
    ];
    if (stats.lastRejected.length) lines.push('Filter list (latest):\n  ' + stats.lastRejected.join('\n  '));
    $('status').textContent = lines.join('\n');
  }
  setInterval(function () { if (!sheet.hidden) updateStatus(); }, 1000);

  /* ---------------- debug / test hooks ---------------- */
  window.SD = { offer: offer, parseJodi: parseJodi, banner: banner, flash: flash, ritual: ritual, extractName: extractName, queue: queue, stats: stats, chat: chat, cfg: cfg, state: state, prophecyFor: prophecyFor,
    get error() { return lastError; }, homography: HM, toStage: toStage };

  /* ---------------- go ---------------- */
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  renderGoal(); ritual.tick(); setInterval(ritual.tick, 15000);
  Promise.all([ready, ensureFont('Meera'), ensureFont('मीरा')]).then(function () {
    if (cfg.mode === 'live') chat.start();
    loop();
  });
})();
