/* Raftaar Type: storage, helpers, on-screen keyboard, the typing box and result cards. */
window.RT = window.RT || {};

/* ---------- helpers ---------- */
RT.esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
RT.$ = (sel, root) => (root || document).querySelector(sel);
RT.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
RT.pick = a => a[Math.floor(Math.random() * a.length)];
RT.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
RT.day = d => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
RT.fmtTime = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m + ":" + String(s % 60).padStart(2, "0"); };
RT.fmtMins = s => { const m = Math.round(s / 60); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };
RT.FCOLORS = ["#ff5d8f", "#ff9a3c", "#ffc93c", "#3ccf7a", "#9aa5b8", "#21c7c7", "#4d96ff", "#9b6bff", "#e85bd3"];

/* ---------- storage (this browser only) ---------- */
RT.store = {
  key: "raftaar-type.v1",
  data: null,
  defaults() {
    return {
      v: 1,
      settings: { sound: true, volume: 0.7, keySound: true, errorSound: true, goal: 10, keyboard: true, hands: true, unlockAll: false },
      sessions: [], days: {}, keys: {}, lessons: {},
      race: { car: "jugnu", track: "pink", bots: "match", length: "medium", wins: 0, races: 0, bestWpm: 0 },
      pbs: {}, prefs: { practice: { kind: "words", mins: 5, punct: false, nums: false }, code: { lang: "javascript", mins: 5 }, exam: { id: "ssc-chsl", mins: 10, live: false }, test: { mins: 1 } }
    };
  },
  load() {
    const d = this.defaults();
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) {
        const s = JSON.parse(raw);
        for (const k in d) if (s[k] !== undefined) d[k] = (typeof d[k] === "object" && !Array.isArray(d[k])) ? Object.assign(d[k], s[k]) : s[k];
      }
    } catch (e) { /* private mode or broken data: start fresh */ }
    this.data = d;
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) {} }
};

/* streaks: a day counts once you type for your daily goal (minutes) */
RT.streak = function () {
  const D = RT.store.data, goal = (D.settings.goal || 10) * 60;
  const done = d => (D.days[d] || 0) >= goal;
  const dt = new Date();
  let cur = 0;
  if (!done(RT.day(dt))) dt.setDate(dt.getDate() - 1);
  while (done(RT.day(dt))) { cur++; dt.setDate(dt.getDate() - 1); }
  const days = Object.keys(D.days).filter(done).sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) {
    const t = new Date(d + "T12:00:00");
    run = prev && (t - prev) / 864e5 < 1.5 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  }
  const today = D.days[RT.day()] || 0;
  return { cur, best: Math.max(best, cur), today, goal, doneToday: today >= goal };
};

RT.record = function (s) {
  const D = RT.store.data;
  const before = RT.streak();
  s.t = Date.now();
  D.sessions.push(s);
  if (D.sessions.length > 1500) D.sessions.splice(0, D.sessions.length - 1500);
  const d = RT.day();
  D.days[d] = (D.days[d] || 0) + Math.round(s.secs);
  const pbKey = s.mode + (s.sub ? ":" + s.sub : "");
  let pb = false;
  if (s.secs >= 20 && s.acc >= 80 && (!D.pbs[pbKey] || s.wpm > D.pbs[pbKey])) { pb = !!D.pbs[pbKey]; D.pbs[pbKey] = s.wpm; }
  RT.store.save();
  const after = RT.streak();
  return { pb, streakUp: after.cur > before.cur, streak: after };
};

/* ---------- text makers ---------- */
RT.EXTRA = "sad dad lad fad add all fall hall ask flask salad alas lass glass gas has had hash shall half flash dash lash gal hag jag lag sag shag gall falls asks dads adds lads glad jail sail fish dish wish lake fake jade shade safe life file side hide slide ride ride lure sure fur jug hug rug dug tug just rust dust trust stir fire tire hire wire wore sore lore our four your tour yet try tray stay they type title tiles quiet quite equal pour poor power queue quote".split(" ");
RT.ALLWORDS = Array.from(new Set(RT.WORDS.concat(RT.EXTRA))).filter(w => /^[a-z]+$/.test(w));

RT.makeWords = function (opts) {
  opts = opts || {};
  const pool = opts.pool || RT.WORDS.slice(0, opts.easy ? 200 : RT.WORDS.length);
  return function more(n) {
    n = n || 40;
    const out = [];
    for (let i = 0; i < n; i++) {
      let w = RT.pick(pool);
      if (opts.nums && Math.random() < 0.12) w = String(Math.floor(Math.random() * (Math.random() < 0.5 ? 100 : 10000)));
      if (opts.punct) {
        const r = Math.random();
        if (r < 0.1) w = w[0].toUpperCase() + w.slice(1);
        if (r > 0.9) w += RT.pick([",", ".", "?", "!", ";", ":"]);
        else if (r > 0.86) w = "\"" + w + "\"";
        else if (r > 0.83) w = "(" + w + ")";
        else if (r > 0.8) w += "'s";
      }
      out.push(w);
    }
    return out.join(" ");
  };
};
RT.makeSentences = function () {
  let bag = [];
  return function more() {
    if (!bag.length) bag = RT.shuffle(RT.SENTENCES);
    return bag.splice(0, 4).join(" ");
  };
};
RT.makeMixed = function () {
  const w = RT.makeWords({ punct: true, nums: true });
  return () => w(40);
};
RT.makeCode = function (lang) {
  let bag = [];
  return function more() {
    if (!bag.length) bag = RT.shuffle(RT.CODE[lang] || RT.CODE.javascript);
    return bag.shift();
  };
};

/* Lesson text */
RT.lessonText = function (idx) {
  const L = RT.LESSONS[idx];
  const letters = new Set();
  for (let i = 0; i <= Math.min(idx, 17); i++) for (const c of RT.LESSONS[i].keys) if (/[a-z;,./]/.test(c)) letters.add(c);
  if (idx >= 17) "abcdefghijklmnopqrstuvwxyz".split("").forEach(c => letters.add(c));
  const focus = L.keys ? L.keys.split("") : [];
  const ok = w => w.split("").every(c => letters.has(c));
  const toks = [];
  const fl = focus.filter(c => letters.has(c));
  if (fl.length && idx < 18) {
    for (const c of fl) toks.push(c + c + c);
    for (let i = 0; i < 6; i++) toks.push(Array.from({ length: 2 + (i % 3) }, () => RT.pick(fl)).join(""));
  }
  if (idx <= 17) {
    let words = RT.ALLWORDS.filter(ok);
    if (fl.length) { const withF = words.filter(w => fl.some(c => w.includes(c))); if (withF.length >= 4) words = withF.concat(withF, words); }
    const L2 = Array.from(letters).filter(c => /[a-z]/.test(c));
    while (toks.length < 34) {
      if (words.length >= 4 && Math.random() < 0.8) toks.push(RT.pick(words));
      else {
        const len = 2 + Math.floor(Math.random() * 3);
        let w = ""; for (let i = 0; i < len; i++) w += RT.pick(i === 0 && fl.length ? fl.concat(L2) : L2);
        toks.push(w.replace(/[;,./]+$/, "") || "ff");
      }
      if (letters.has(";") && Math.random() < 0.05) toks[toks.length - 1] += ";";
      if (letters.has(",") && Math.random() < 0.08) toks[toks.length - 1] += ",";
      if (letters.has(".") && Math.random() < 0.08) toks[toks.length - 1] += ".";
      if (letters.has("/") && Math.random() < 0.04) toks.push("and/or");
    }
    return toks.slice(0, 34).join(" ");
  }
  if (L.id === "l19") return RT.shuffle(RT.ALLWORDS).slice(0, 28).map((w, i) => i % 2 ? w : w[0].toUpperCase() + w.slice(1)).concat(["India", "Jaipur", "Monday", "React", "Node", "GitHub"]).join(" ");
  if (L.id === "l20") return Array.from({ length: 30 }, (_, i) => i % 3 ? Array.from({ length: 2 + i % 3 }, () => RT.pick("12345".split(""))).join("") : RT.pick(RT.WORDS.slice(0, 100))).join(" ");
  if (L.id === "l21") return Array.from({ length: 30 }, (_, i) => i % 3 ? Array.from({ length: 2 + i % 3 }, () => RT.pick("1234567890".split(""))).join("") : RT.pick(RT.WORDS.slice(0, 100))).join(" ");
  if (L.id === "l22") {
    const f = [w => w + ",", w => w + ".", w => "\"" + w + "\"", w => "(" + w + ")", w => w + "?", w => w + "!", w => w + ":", w => w + "-" + RT.pick(RT.WORDS.slice(0, 100)), w => w + "'s", w => w];
    return Array.from({ length: 28 }, () => RT.pick(f)(RT.pick(RT.WORDS.slice(0, 150)))).join(" ");
  }
  if (L.id === "l23") {
    const t = ["{ }", "[i]", "a[0]", "x = 5;", "y += 1;", "a == b", "a != b", "x <= 10", "y >= 0", "a && b", "a || b", "#include", "@app.get", "$total", "50%", "a * b", "user_id", "arr[i] = 0;", "if (x) {", "}", "() => {}", "<div>", "</div>", "{ id: 1 }", "x % 2", "a & b", "items[]"];
    return RT.shuffle(t).concat(RT.shuffle(t).slice(0, 8)).join(" ");
  }
  if (L.id === "l24") return Array.from({ length: 40 }, () => RT.pick(RT.WORDS.slice(0, 100))).join(" ");
  return RT.shuffle(RT.SENTENCES).slice(0, 3).join(" ");
};

/* Smart drill: words heavy in your weakest keys */
RT.weakKeys = function (n) {
  const K = RT.store.data.keys;
  return Object.keys(K).filter(k => /^[a-z]$/.test(k) && K[k].h >= 15)
    .map(k => { const s = K[k]; const er = s.m / s.h, sp = s.n ? s.t / s.n : 300; return { k, er, sp, score: er * 1000 + sp }; })
    .sort((a, b) => b.score - a.score).slice(0, n || 5);
};
RT.drillText = function () {
  const weak = RT.weakKeys(5).map(x => x.k);
  const keys = weak.length ? weak : "qzxjpbvyw".split("").slice(0, 5);
  const words = RT.ALLWORDS.filter(w => keys.some(k => w.includes(k)));
  const toks = [];
  for (let i = 0; i < 36; i++) toks.push(i % 6 === 5 ? RT.pick(keys) + RT.pick(keys) + RT.pick(keys) : RT.pick(words));
  return { text: toks.join(" "), keys };
};

/* ---------- on-screen keyboard and hands ---------- */
RT.Keyboard = function (host) {
  this.host = host; this.keys = {};
  const s = RT.store.data.settings;
  let html = '<div class="kb">';
  for (const row of RT.ROWS) {
    html += '<div class="kb-row">';
    for (const [k, sh, w] of row) {
      const label = k === "ShiftL" || k === "ShiftR" ? "Shift" : k === "Backspace" ? "⌫" : k === "Space" ? "" : k;
      const f = RT.FINGER[k] != null ? RT.FINGER[k] : 0;
      html += `<div class="key${k.length > 1 ? " mod" : ""}" data-k="${RT.esc(k)}" style="--w:${w || 1};--f:${RT.FCOLORS[f]}">${sh && !/[a-z]/.test(k) ? `<small>${RT.esc(sh)}</small>` : ""}<span>${RT.esc(label)}</span></div>`;
    }
    html += "</div>";
  }
  html += "</div>";
  if (s.hands !== false) {
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    html += '<div class="hands" aria-hidden="true"><div class="hand">' +
      order.slice(0, 4).map(f => `<i data-f="${f}" style="--f:${RT.FCOLORS[f]};--h:${[34, 44, 50, 44][f]}px"></i>`).join("") +
      `</div><i class="thumb" data-f="4" style="--f:${RT.FCOLORS[4]}"></i><div class="hand">` +
      order.slice(5).map(f => `<i data-f="${f}" style="--f:${RT.FCOLORS[f]};--h:${[44, 50, 44, 34][f - 5]}px"></i>`).join("") +
      '</div><p class="hand-name"></p></div>';
  }
  host.innerHTML = html;
  RT.$$(".key", host).forEach(el => { this.keys[el.dataset.k] = el; });
  this.name = RT.$(".hand-name", host);
};
RT.Keyboard.prototype.baseOf = function (ch) {
  if (ch === " ") return "Space";
  if (ch === "\n") return "Enter";
  return RT.BASE[ch] || ch;
};
RT.Keyboard.prototype.next = function (ch) {
  RT.$$(".key.next", this.host).forEach(e => e.classList.remove("next"));
  RT.$$(".hands i.on", this.host).forEach(e => e.classList.remove("on"));
  if (ch == null) { if (this.name) this.name.textContent = ""; return; }
  const base = this.baseOf(ch);
  const el = this.keys[base];
  if (el) el.classList.add("next");
  const f = RT.FINGER[base];
  const fingers = [f];
  const shifted = RT.BASE[ch] && ch !== base;
  if (shifted) { const sk = f <= 3 ? "ShiftR" : "ShiftL"; if (this.keys[sk]) this.keys[sk].classList.add("next"); fingers.push(f <= 3 ? 8 : 0); }
  fingers.forEach(x => { const h = RT.$(`.hands i[data-f="${x}"]`, this.host); if (h) h.classList.add("on"); });
  if (this.name) this.name.textContent = f != null ? RT.FINGER_NAMES[f] + (f === 4 ? "" : " finger") + (shifted ? " + " + (f <= 3 ? "right" : "left") + " Shift" : "") : "";
};
RT.Keyboard.prototype.press = function (ch, ok) {
  const el = this.keys[this.baseOf(ch)];
  if (!el) return;
  el.classList.remove("hit", "miss"); void el.offsetWidth;
  el.classList.add(ok ? "hit" : "miss");
};
RT.Keyboard.prototype.heat = function () {
  const K = RT.store.data.keys;
  for (const k in this.keys) {
    const s = K[k];
    const el = this.keys[k];
    if (!s || s.h < 5) { el.style.removeProperty("--heat"); continue; }
    const er = Math.min(1, s.m / s.h * 6);
    el.style.setProperty("--heat", er.toFixed(2));
    el.classList.add("heat");
    el.title = `${k}: ${Math.round((1 - s.m / s.h) * 100)}% right, ${s.n ? Math.round(s.t / s.n) : "?"} ms`;
  }
};

/* ---------- the typing box ---------- */
/* opts: text, more(), duration (sec), stopOnError, code, lines, kbd, live(el), onFinish(res), onKey(ok,ch), beforeStart(e) */
RT.TypingBox = function (host, opts) {
  this.o = Object.assign({ lines: 3 }, opts);
  this.host = host;
  host.innerHTML = `<div class="tb${this.o.code ? " code" : ""}" style="--lines:${this.o.lines}">
    <input class="tb-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Typing area">
    <div class="tb-view"><div class="tb-text"><div class="caret"></div></div></div>
    <button class="tb-cover" type="button">Click here, then start typing</button></div>`;
  this.box = RT.$(".tb", host); this.view = RT.$(".tb-view", host); this.textEl = RT.$(".tb-text", host);
  this.caret = RT.$(".caret", host); this.input = RT.$(".tb-input", host); this.cover = RT.$(".tb-cover", host);
  this.target = ""; this.spans = []; this.state = []; this.wasWrong = [];
  this.pos = 0; this.correct = 0; this.keys = 0; this.okKeys = 0; this.errKeys = 0;
  this.started = false; this.finished = false; this.paused = false; this.elapsedBefore = 0;
  this.samples = []; this.missed = {}; this.lastKeyAt = 0; this.wordStart = 0;
  this.append(this.o.text || "");
  if (this.o.more) while (this.target.length < 600) this.append(this.o.more());
  this.onKeyDown = e => this.key(e);
  this.input.addEventListener("keydown", this.onKeyDown);
  this.input.addEventListener("input", () => {
    const v = this.input.value; this.input.value = "";
    for (const ch of v) this.type(ch);
  });
  this.input.addEventListener("blur", () => { this.box.classList.add("blur"); if (this.started && !this.finished && this.o.duration) this.pause(true); });
  this.input.addEventListener("focus", () => this.box.classList.remove("blur"));
  this.box.addEventListener("pointerdown", e => { e.preventDefault(); this.focus(); });
  this.cover.addEventListener("click", () => this.focus());
  this.docKey = e => {
    if (this.finished || document.activeElement === this.input) return;
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT|BUTTON/.test(a.tagName) && a !== document.body) { if (a.tagName !== "BUTTON" || e.key.length !== 1 || e.key === " ") return; }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { this.focus(); this.key(e); }
  };
  document.addEventListener("keydown", this.docKey);
  this.box.classList.add("blur");
  requestAnimationFrame(() => { this.place(); });
  this.ro = new ResizeObserver(() => this.place());
  this.ro.observe(this.view);
  this.next();
};
const TB = RT.TypingBox.prototype;
TB.focus = function () { try { this.input.focus({ preventScroll: true }); } catch (e) { this.input.focus(); } };
TB.append = function (str) {
  if (!str) return;
  if (this.target.length && !this.o.code && !/\s$/.test(this.target)) str = " " + str;
  if (this.target.length && this.o.code) str = "\n\n" + str;
  const frag = document.createDocumentFragment();
  let word = null;
  const start = this.target.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const sp = document.createElement("span");
    sp.className = "ch" + (ch === " " ? " sp" : ch === "\n" ? " nl" : "");
    sp.textContent = ch === "\n" ? "↵" : ch;
    if (this.o.code) {
      frag.appendChild(sp);
      if (ch === "\n") { const br = document.createElement("br"); frag.appendChild(br); }
    } else {
      if (!word) { word = document.createElement("span"); word.className = "w"; frag.appendChild(word); }
      word.appendChild(sp);
      if (ch === " ") word = null;
    }
    this.spans.push(sp); this.state.push(0);
  }
  this.target += str;
  this.textEl.appendChild(frag);
  return start;
};
TB.key = function (e) {
  if (this.finished) return;
  if (!this.started && this.o.beforeStart && this.o.beforeStart(e)) { e.preventDefault(); return; }
  if (this.o.locked) { e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key !== "Backspace") return;
  const k = e.key;
  if (k === "Escape") { if (this.started && this.o.duration) { e.preventDefault(); this.paused ? this.resume() : this.pause(); } return; }
  if (k === "Backspace") { e.preventDefault(); this.back(e.ctrlKey || e.altKey); return; }
  if (k === "Enter") { e.preventDefault(); if (this.o.code || this.target[this.pos] === "\n") this.type("\n"); return; }
  if (k === "Tab") { e.preventDefault(); if (this.o.code) { let n = 0; while (n < 4 && this.target[this.pos] === " ") { this.type(" "); n++; } } return; }
  if (k.length === 1) { e.preventDefault(); this.type(k); }
};
TB.start = function () {
  this.started = true; this.t0 = performance.now(); this.lastKeyAt = this.t0;
  this.samples = [[0, 0, 0, 0]];
  this.timer = setInterval(() => this.tick(), 250);
  if (this.o.onStart) this.o.onStart();
};
TB.elapsed = function () {
  if (!this.started) return 0;
  return this.elapsedBefore + (this.paused ? 0 : (performance.now() - this.t0) / 1000);
};
TB.pause = function (auto) {
  if (!this.started || this.paused || this.finished) return;
  this.elapsedBefore = this.elapsed(); this.paused = true;
  this.box.classList.add("paused");
  this.cover.textContent = auto ? "Paused. Click here to carry on" : "Paused. Press Esc or click to carry on";
};
TB.resume = function () {
  if (!this.paused) return;
  this.paused = false; this.t0 = performance.now(); this.lastKeyAt = this.t0;
  this.box.classList.remove("paused");
  this.cover.textContent = "Click here, then start typing";
};
TB.type = function (ch) {
  if (this.finished || this.o.locked) return;
  if (this.paused) this.resume();
  if (!this.started) this.start();
  const exp = this.target[this.pos];
  if (exp === undefined) return;
  const ok = ch === exp;
  const now = performance.now();
  this.keys++;
  const base = (RT.BASE[exp] || exp).toLowerCase();
  const K = RT.store.data.keys;
  const ks = K[base] || (K[base] = { h: 0, m: 0, t: 0, n: 0 });
  ks.h++;
  const dt = now - this.lastKeyAt;
  if (ok && dt < 1500 && this.pos > 0) { ks.t += dt; ks.n++; }
  this.lastKeyAt = now;
  if (ok) this.okKeys++; else { this.errKeys++; ks.m++; this.missed[exp] = (this.missed[exp] || 0) + 1; }
  if (this.o.kbd) this.o.kbd.press(ch === " " && !ok ? exp : ch, ok);
  if (ok) RT.Audio.click(); else RT.Audio.error();
  if (!ok && this.o.stopOnError) {
    const sp = this.spans[this.pos];
    sp.classList.remove("shake"); void sp.offsetWidth; sp.classList.add("shake", "was");
    this.wasWrong[this.pos] = true;
    if (this.o.onKey) this.o.onKey(false, ch);
    return;
  }
  const sp = this.spans[this.pos];
  if (ok) { this.state[this.pos] = this.wasWrong[this.pos] ? 3 : 1; this.correct++; sp.className = sp.className.replace(/ (ok|bad|fix|auto)/g, "") + (this.wasWrong[this.pos] ? " fix" : " ok"); }
  else { this.state[this.pos] = 2; this.wasWrong[this.pos] = true; sp.className = sp.className.replace(/ (ok|bad|fix|auto)/g, "") + " bad"; if (exp === " ") sp.dataset.typed = ch; }
  this.pos++;
  if (this.o.code && ok && ch === "\n") {
    while (this.target[this.pos] === " ") { this.state[this.pos] = 1; this.correct++; this.spans[this.pos].className += " ok auto"; this.pos++; }
  }
  if (this.o.more && this.target.length - this.pos < 300) this.append(this.o.more());
  this.place(); this.next();
  if (this.o.onKey) this.o.onKey(ok, ch);
  if (!this.o.more && this.pos >= this.target.length) this.finish();
};
TB.back = function (word) {
  if (!this.started || this.pos === 0 || this.o.stopOnError) return;
  const one = () => {
    this.pos--;
    while (this.o.code && this.pos > 0 && this.spans[this.pos].classList.contains("auto")) { this.unset(this.pos); this.pos--; }
    this.unset(this.pos);
  };
  one();
  if (word) { while (this.pos > 0 && this.target[this.pos - 1] !== " " && this.target[this.pos - 1] !== "\n") one(); }
  this.place(); this.next();
};
TB.unset = function (i) {
  if (this.state[i] === 1 || this.state[i] === 3) this.correct--;
  this.state[i] = 0;
  const sp = this.spans[i];
  sp.className = sp.className.replace(/ (ok|bad|fix|auto)/g, "");
  delete sp.dataset.typed;
};
TB.next = function () { if (this.o.kbd) this.o.kbd.next(this.target[this.pos]); };
TB.place = function () {
  const sp = this.spans[this.pos] || this.spans[this.spans.length - 1];
  if (!sp) return;
  const atEnd = this.pos >= this.spans.length;
  const x = sp.offsetLeft + (atEnd ? sp.offsetWidth : 0), y = sp.offsetTop;
  const lh = sp.offsetHeight || 30;
  this.caret.style.transform = `translate(${x}px,${y}px)`;
  this.caret.style.height = lh + "px";
  const keep = this.o.code ? 2 : 1;
  const shift = Math.max(0, y - lh * keep);
  this.textEl.style.transform = `translateY(${-shift}px)`;
};
TB.stats = function () {
  const s = Math.max(this.elapsed(), 0.001), m = s / 60;
  return {
    secs: s,
    wpm: Math.round(this.correct / 5 / m),
    raw: Math.round(this.keys / 5 / m),
    acc: this.keys ? Math.round(this.okKeys / this.keys * 1000) / 10 : 100,
    correct: this.correct, keys: this.keys, errors: this.errKeys,
    wrongLeft: this.state.filter(x => x === 2).length
  };
};
TB.tick = function () {
  if (this.finished) return;
  const e = this.elapsed();
  const last = this.samples[this.samples.length - 1];
  if (!this.paused && e - last[0] >= 1) this.samples.push([Math.floor(e), this.correct, this.keys, this.errKeys]);
  if (this.o.live) this.o.live(this.stats(), this.o.duration ? this.o.duration - e : e);
  if (this.o.duration && e >= this.o.duration) this.finish();
};
TB.finish = function () {
  if (this.finished) return;
  this.finished = true;
  clearInterval(this.timer);
  if (this.started && !this.paused) { this.elapsedBefore = this.elapsed(); this.paused = true; }
  const st = this.stats();
  if (this.o.duration && st.secs > this.o.duration) st.secs = this.o.duration;
  this.samples.push([st.secs, this.correct, this.keys, this.errKeys]);
  st.samples = this.samples; st.missed = this.missed;
  this.box.classList.add("done");
  if (this.o.kbd) this.o.kbd.next(null);
  RT.store.save();
  if (this.o.onFinish) this.o.onFinish(st);
};
TB.destroy = function () {
  this.finished = true;
  clearInterval(this.timer);
  document.removeEventListener("keydown", this.docKey);
  if (this.ro) this.ro.disconnect();
};

/* ---------- results ---------- */
RT.speedChart = function (svg, samples) {
  if (!svg || !samples || samples.length < 2) return;
  const draw = () => {
    const W = svg.clientWidth || 600, H = 160, P = 28;
    const total = samples[samples.length - 1][0];
    const b = Math.max(1, Math.ceil(total / 60));
    const pts = [];
    for (let i = 1; i < samples.length; i++) {
      const a = samples[Math.max(0, i - b)], c = samples[i];
      const dt = (c[0] - a[0]) || 1;
      if (i % b && i !== samples.length - 1) continue;
      pts.push({ t: c[0], wpm: (c[1] - a[1]) / 5 / (dt / 60), raw: (c[2] - a[2]) / 5 / (dt / 60), err: c[3] - samples[Math.max(0, i - b)][3] });
    }
    if (!pts.length) return;
    const maxY = Math.max(20, ...pts.map(p => p.raw)) * 1.15;
    const X = t => P + (t / (total || 1)) * (W - P - 8), Y = v => H - 22 - (v / maxY) * (H - 34);
    const line = k => pts.map((p, i) => (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p[k]).toFixed(1)).join(" ");
    const area = line("wpm") + ` L${X(pts[pts.length - 1].t)} ${H - 22} L${X(pts[0].t)} ${H - 22} Z`;
    const ticks = [0, 0.5, 1].map(f => Math.round(maxY * f / 1.15));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = ticks.map(v => `<line x1="${P}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${P - 6}" y="${Y(v) + 4}" text-anchor="end" class="lbl">${v}</text>`).join("") +
      `<path d="${area}" class="area"/><path d="${line("raw")}" class="raw"/><path d="${line("wpm")}" class="wpm"/>` +
      pts.filter(p => p.err > 0).map(p => `<circle cx="${X(p.t)}" cy="${Y(p.wpm)}" r="${Math.min(6, 2 + p.err)}" class="err"/>`).join("") +
      `<text x="${W - 8}" y="${H - 4}" text-anchor="end" class="lbl">${RT.fmtTime(total)}</text><text x="${P}" y="${H - 4}" class="lbl">0:00</text>`;
  };
  draw();
};

RT.levelFor = function (wpm) {
  const L = [[0, "Cycle", "Just getting rolling"], [20, "Scooter", "Steady and moving"], [35, "City car", "Faster than most people"], [50, "Sports car", "Quick and confident"], [70, "Superbike", "Very fast"], [90, "Rocket", "Top typists territory"]];
  let r = L[0]; for (const l of L) if (wpm >= l[0]) r = l; return { name: r[1], note: r[2] };
};

RT.resultCard = function (st, info) {
  info = info || {};
  const missed = Object.entries(st.missed || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const lvl = RT.levelFor(st.wpm);
  return `<div class="result pop-in">
    <div class="res-main">
      <div class="big"><b>${st.wpm}</b><span>wpm</span></div>
      <div class="res-badges">${info.pb ? '<span class="badge gold">New personal best</span>' : ""}${info.streakUp ? `<span class="badge flame">Streak: ${info.streak.cur} days</span>` : ""}${info.extra || ""}<span class="badge">${lvl.name}: ${lvl.note}</span></div>
      <div class="kpis">
        <div><small>Accuracy</small><b>${st.acc}%</b></div>
        <div><small>Raw speed</small><b>${st.raw}</b></div>
        <div><small>Time</small><b>${RT.fmtTime(st.secs)}</b></div>
        <div><small>Wrong keys</small><b>${st.errors}</b></div>
      </div>
    </div>
    <svg class="chart" role="img" aria-label="Speed during the test"></svg>
    <p class="legend"><i class="lw"></i> words a minute <i class="lr"></i> raw <i class="le"></i> mistakes</p>
    ${missed.length ? `<div class="missed"><small>Keys you missed most</small>${missed.map(([k, n]) => `<kbd>${k === " " ? "space" : k === "\n" ? "enter" : RT.esc(k)}<i>${n}</i></kbd>`).join("")}</div>` : ""}
    <div class="res-actions">${info.actions || '<button class="btn primary" data-act="retry">Try again</button>'}</div>
  </div>`;
};

/* little jelly confetti */
RT.confetti = function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.createElement("div"); host.className = "confetti";
  for (let i = 0; i < 40; i++) {
    const c = document.createElement("i");
    c.style.cssText = `left:${50 + (Math.random() - 0.5) * 40}%;background:${RT.pick(RT.FCOLORS)};--dx:${(Math.random() - 0.5) * 600}px;--dy:${-200 - Math.random() * 300}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * 0.15}s`;
    host.appendChild(c);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 1800);
};
