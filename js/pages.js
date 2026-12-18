/* Raftaar Type: pages and router */
window.RT = window.RT || {};

RT.toast = function (msg) {
  let t = RT.$(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg; t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
  clearTimeout(RT.toast.t); RT.toast.t = setTimeout(() => t.classList.remove("show"), 2600);
};

RT.chips = (name, items, cur) => `<div class="chips" data-opt="${name}">${items.map(([v, l]) => `<button class="chip${String(v) === String(cur) ? " on" : ""}" data-v="${v}">${l}</button>`).join("")}</div>`;
RT.DURS = [5, 10, 15, 20, 25, 30].map(m => [m, m + " min"]);

RT.liveBar = () => `<div class="live"><div><small>Time</small><b class="l-time">0:00</b></div><div><small>Speed</small><b class="l-wpm">0</b><small>wpm</small></div><div><small>Accuracy</small><b class="l-acc">100%</b></div><div class="l-help"><kbd>Esc</kbd> pause</div></div>`;
RT.liveFn = (root, dur) => (st, t) => {
  RT.$(".l-time", root).textContent = RT.fmtTime(t);
  RT.$(".l-wpm", root).textContent = st.secs > 2 ? st.wpm : 0;
  RT.$(".l-acc", root).textContent = st.acc + "%";
};

/* ---------- home ---------- */
RT.pages = {};
RT.pages.home = function (main) {
  const D = RT.store.data, S = RT.streak();
  const sess = D.sessions;
  const best = sess.reduce((a, s) => Math.max(a, s.secs >= 20 ? s.wpm : 0), 0);
  const last10 = sess.filter(s => s.secs >= 20).slice(-10);
  const avg = last10.length ? Math.round(last10.reduce((a, s) => a + s.wpm, 0) / last10.length) : 0;
  const total = Object.values(D.days).reduce((a, b) => a + b, 0);
  const lessonsDone = RT.LESSONS.filter(l => D.lessons[l.id] && D.lessons[l.id].stars).length;
  const pct = Math.min(1, S.today / S.goal);
  const nextLesson = RT.LESSONS.findIndex(l => !(D.lessons[l.id] && D.lessons[l.id].stars));
  /* 15 week heat calendar */
  const cells = []; const d0 = new Date(); d0.setDate(d0.getDate() - (7 * 15 - 1) - d0.getDay());
  for (let i = 0; i < 7 * 16; i++) {
    const d = new Date(d0); d.setDate(d0.getDate() + i);
    if (d > new Date()) break;
    const sec = D.days[RT.day(d)] || 0;
    const lv = sec === 0 ? 0 : sec < S.goal * 0.5 ? 1 : sec < S.goal ? 2 : sec < S.goal * 2 ? 3 : 4;
    cells.push(`<i class="lv${lv}" title="${RT.day(d)}: ${Math.round(sec / 60)} min"></i>`);
  }
  main.innerHTML = `<section class="hero"><div class="wrap hero-grid">
      <div class="hero-text">
        <h1>Raftaar Type</h1>
        <p class="lead">Learn ten-finger typing, practise for government typing tests and code, then race your car with your own typing speed.</p>
        <div class="cta"><a class="btn primary big-btn" href="#test">Test my speed</a><a class="btn big-btn" href="#${nextLesson >= 0 ? "learn" : "practice"}">${nextLesson >= 0 ? "Lesson " + (nextLesson + 1) + ": " + RT.esc(RT.LESSONS[nextLesson].title) : "Practise"}</a><a class="btn big-btn race-btn" href="#race">Race</a></div>
      </div>
      <div class="hero-pic"><canvas id="homecv" aria-label="Your car on the track"></canvas></div>
    </div></section>
    <section class="band"><div class="wrap">
      <div class="streak-row">
        <div class="streak-card">
          <div class="flame${S.cur ? " lit" : ""}" aria-hidden="true"><svg viewBox="0 0 40 52"><path d="M20 2c4 9 14 14 14 28a14 14 0 0 1-28 0c0-7 4-11 7-15 1 5 3 7 5 8-1-8 0-15 2-21z"/></svg></div>
          <div><b class="streak-n">${S.cur}</b><span>day streak</span><small>Best ${S.best} days</small></div>
        </div>
        <div class="goal-card">
          <svg viewBox="0 0 44 44" class="ring" aria-hidden="true"><circle cx="22" cy="22" r="18" class="r-bg"/><circle cx="22" cy="22" r="18" class="r-fg" style="stroke-dasharray:${(pct * 113.1).toFixed(1)} 113.1"/></svg>
          <div><b>${Math.floor(S.today / 60)} / ${S.goal / 60} min</b><span>${S.doneToday ? "Today counts for your streak" : "Type " + Math.max(1, Math.ceil((S.goal - S.today) / 60)) + " more min to keep your streak"}</span></div>
        </div>
        <div class="tiles">
          <div><small>Best speed</small><b>${best}</b><span>wpm</span></div>
          <div><small>Last 10 average</small><b>${avg}</b><span>wpm</span></div>
          <div><small>Time typed</small><b>${RT.fmtMins(total)}</b></div>
          <div><small>Lessons done</small><b>${lessonsDone}/${RT.LESSONS.length}</b></div>
        </div>
      </div>
      <div class="cal-wrap"><h2 class="h2">Your last 15 weeks</h2><div class="cal">${cells.join("")}</div><p class="muted small">A day counts once you type for ${S.goal / 60} minutes. Change the goal in Settings.</p></div>
      <h2 class="h2">Pick a mode</h2>
      <div class="modes">
        ${[["learn", "Lessons", "25 steps from the home row to code symbols, with finger hints on screen.", "c1"],
           ["practice", "Practice", "Common words, sentences or numbers for 5 to 30 minutes.", "c2"],
           ["exam", "Govt exam", "SSC, CPCT and court style passages, scored with full and half mistakes.", "c3"],
           ["code", "Coding", "Real JavaScript, Python, Java, C++ and SQL snippets with auto indent.", "c4"],
           ["test", "Speed test", "A quick 1 to 5 minute check with a speed card.", "c5"],
           ["race", "Race", "Rev on the countdown, launch on green, type to drive.", "c6"]].map(([h, t, d, c]) =>
          `<a class="mode ${c}" href="#${h}"><b>${t}</b><span>${d}</span></a>`).join("")}
      </div>
    </div></section>`;
  return RT.homeScene(RT.$("#homecv", main));
};

/* ---------- lessons ---------- */
RT.lessonUnlocked = function (i) {
  const D = RT.store.data;
  if (i === 0 || D.settings.unlockAll) return true;
  const prev = D.lessons[RT.LESSONS[i - 1].id];
  return !!(prev && prev.stars);
};
RT.pages.learn = function (main) {
  let box = null;
  const D = RT.store.data;
  function list() {
    if (box) { box.destroy(); box = null; }
    const stages = [];
    RT.LESSONS.forEach((l, i) => { let s = stages.find(x => x.name === l.stage); if (!s) stages.push(s = { name: l.stage, items: [] }); s.items.push([l, i]); });
    const weak = RT.weakKeys(5);
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="page-head"><h1>Lessons</h1><p>Each lesson adds two keys. Score 90% accuracy to unlock the next one. Your fingers learn the keys, so try not to look down.</p></div>
      <div class="drill-card"><div><b>Smart drill</b><span>${weak.length ? "Your slowest or most missed keys right now: " + weak.map(w => `<kbd>${RT.esc(w.k)}</kbd>`).join(" ") : "Type a few tests first and this drill will find your weak keys."}</span></div><button class="btn primary" id="drill">Start drill</button></div>
      ${stages.map(s => `<h2 class="h2">${s.name}</h2><div class="lessons">${s.items.map(([l, i]) => {
        const r = D.lessons[l.id], un = RT.lessonUnlocked(i);
        return `<button class="lesson${un ? "" : " locked"}${r && r.stars ? " done" : ""}" data-i="${i}" ${un ? "" : 'aria-disabled="true"'}>
          <span class="num">${i + 1}</span><b>${RT.esc(l.title)}</b>
          <span class="stars" aria-label="${r ? r.stars : 0} of 3 stars">${[1, 2, 3].map(n => `<i class="${r && r.stars >= n ? "on" : ""}"></i>`).join("")}</span>
          <small>${r ? r.wpm + " wpm · " + r.acc + "%" : un ? "Not started" : "Locked"}</small></button>`;
      }).join("")}</div>`).join("")}
      ${D.settings.unlockAll ? "" : '<p class="muted center"><button class="link" id="unlockall">I already type with ten fingers: unlock every lesson</button></p>'}
    </div></section>`;
    RT.$$(".lesson", main).forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (!RT.lessonUnlocked(i)) { RT.toast("Finish the lesson before this one first."); return; }
      run(i);
    });
    RT.$("#drill", main).onclick = () => run(-1);
    const ua = RT.$("#unlockall", main);
    if (ua) ua.onclick = () => { D.settings.unlockAll = true; RT.store.save(); list(); };
  }
  function run(i) {
    if (box) box.destroy();
    const L = i >= 0 ? RT.LESSONS[i] : null;
    const drill = i < 0 ? RT.drillText() : null;
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="lesson-head"><button class="btn ghost" id="back">All lessons</button>
        <div><small>${L ? RT.esc(L.stage) + " · Lesson " + (i + 1) : "Smart drill"}</small><h1>${L ? RT.esc(L.title) : "Your weak keys: " + drill.keys.join(" ")}</h1></div></div>
      <p class="tip">${L ? RT.esc(L.tip) : "Words packed with the keys you miss or type slowest. Go slow and smooth."}</p>
      ${RT.liveBar()}
      <div class="box-host"></div>
      <div class="kbd-host"></div>
      <div class="res-host"></div>
    </div></section>`;
    RT.$("#back", main).onclick = list;
    const kbd = new RT.Keyboard(RT.$(".kbd-host", main));
    box = new RT.TypingBox(RT.$(".box-host", main), {
      text: L ? RT.lessonText(i) : drill.text, stopOnError: true, lines: 3, kbd,
      live: RT.liveFn(main),
      onFinish: st => {
        const pass = st.acc >= 90;
        const stars = st.acc >= 97 && st.wpm >= 25 ? 3 : st.acc >= 95 && st.wpm >= 15 ? 2 : pass ? 1 : 0;
        const rec = RT.record({ mode: L ? "lesson" : "drill", sub: L ? L.id : "", secs: st.secs, wpm: st.wpm, raw: st.raw, acc: st.acc, err: st.errors });
        if (L) {
          const old = D.lessons[L.id] || { stars: 0, wpm: 0, acc: 0 };
          D.lessons[L.id] = { stars: Math.max(old.stars, stars), wpm: Math.max(old.wpm, st.wpm), acc: Math.max(old.acc, st.acc) };
          RT.store.save();
        }
        if (stars === 3) RT.confetti();
        const nextOk = L && i + 1 < RT.LESSONS.length && RT.lessonUnlocked(i + 1);
        RT.$(".res-host", main).innerHTML = RT.resultCard(st, {
          pb: rec.pb, streakUp: rec.streakUp, streak: rec.streak,
          extra: L ? `<span class="badge ${pass ? "good" : "warn"}">${pass ? "Passed: " + "★".repeat(stars) : "Needs 90% accuracy to pass"}</span>` : "",
          actions: `${nextOk ? '<button class="btn primary" data-act="next">Next lesson</button>' : ""}<button class="btn${nextOk ? "" : " primary"}" data-act="retry">Try again</button><button class="btn ghost" data-act="list">All lessons</button>`
        });
        RT.speedChart(RT.$(".res-host .chart", main), st.samples);
        RT.$(".res-host", main).onclick = e => {
          const a = e.target.closest("[data-act]"); if (!a) return;
          if (a.dataset.act === "next") run(i + 1); else if (a.dataset.act === "retry") run(i); else list();
        };
        RT.$(".res-host [data-act]", main).focus();
        RT.$(".res-host", main).scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    box.focus();
  }
  list();
  return () => { if (box) box.destroy(); };
};

/* ---------- generic timed page (practice, code, speed test) ---------- */
RT.timedPage = function (main, cfg) {
  const D = RT.store.data;
  let box = null;
  const P = D.prefs[cfg.key];
  function render() {
    if (box) box.destroy();
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="page-head"><h1>${cfg.title}</h1><p>${cfg.intro}</p></div>
      <div class="controls">${cfg.controls(P)}</div>
      ${RT.liveBar()}
      <div class="box-host"></div>
      <div class="row-actions"><button class="btn ghost" id="restart">New text</button><span class="muted small">Timer starts on your first key. <kbd>Esc</kbd> pauses. ${D.pbs[cfg.mode + ":" + cfg.sub(P)] ? "Your best here: " + D.pbs[cfg.mode + ":" + cfg.sub(P)] + " wpm" : ""}</span></div>
      ${D.settings.keyboard && !cfg.noKbd ? '<div class="kbd-host"></div>' : ""}
      <div class="res-host"></div>
    </div></section>`;
    const kh = RT.$(".kbd-host", main);
    const kbd = kh ? new RT.Keyboard(kh) : null;
    const dur = P.mins * 60;
    RT.$(".l-time", main).textContent = RT.fmtTime(dur);
    box = new RT.TypingBox(RT.$(".box-host", main), {
      more: cfg.more(P), duration: dur, code: cfg.code, lines: cfg.code ? 8 : 3, kbd,
      live: RT.liveFn(main),
      onFinish: st => {
        if (st.keys < 5) { RT.toast("Too short to save. Try again."); render(); return; }
        const rec = RT.record({ mode: cfg.mode, sub: cfg.sub(P), secs: st.secs, wpm: st.wpm, raw: st.raw, acc: st.acc, err: st.errors });
        if (rec.pb) { RT.confetti(); RT.Audio.fanfare(); }
        RT.$(".res-host", main).innerHTML = RT.resultCard(st, { pb: rec.pb, streakUp: rec.streakUp, streak: rec.streak, extra: cfg.extra ? cfg.extra(st) : "", actions: '<button class="btn primary" data-act="retry">Go again</button>' + (cfg.share ? '<button class="btn" data-act="share">Copy my speed card</button>' : "") });
        RT.speedChart(RT.$(".res-host .chart", main), st.samples);
        RT.$(".res-host", main).onclick = e => {
          const a = e.target.closest("[data-act]"); if (!a) return;
          if (a.dataset.act === "retry") render();
          if (a.dataset.act === "share") {
            const lvl = RT.levelFor(st.wpm);
            const txt = `My typing speed on Raftaar Type: ${st.wpm} wpm at ${st.acc}% accuracy (${P.mins} min test). Level: ${lvl.name}.`;
            navigator.clipboard.writeText(txt).then(() => RT.toast("Copied"), () => RT.toast(txt));
          }
        };
        RT.$(".res-host [data-act]", main).focus();
        RT.$(".res-host", main).scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    RT.$("#restart", main).onclick = render;
    RT.$(".controls", main).onclick = e => {
      const c = e.target.closest(".chip"); if (!c) return;
      const k = c.parentElement.dataset.opt; let v = c.dataset.v;
      if (k === "mins") v = +v;
      if (k === "punct" || k === "nums") v = !P[k];
      P[k] = v; RT.store.save(); render();
    };
    box.focus();
  }
  render();
  return () => { if (box) box.destroy(); };
};

RT.pages.practice = main => RT.timedPage(main, {
  key: "practice", mode: "practice", title: "Practice",
  intro: "General typing for 5 to 30 minutes. Pick your text, pick your time, and keep your eyes on the screen.",
  sub: P => P.kind + "-" + P.mins,
  controls: P => `<div><h3>Text</h3>${RT.chips("kind", [["words", "Common words"], ["sentences", "Sentences"], ["mixed", "Numbers and punctuation"]], P.kind)}</div>
    ${P.kind === "words" ? `<div><h3>Extras</h3><div class="chip-pair"><div class="chips" data-opt="punct"><button class="chip${P.punct ? " on" : ""}" data-v="1">Punctuation</button></div><div class="chips" data-opt="nums"><button class="chip${P.nums ? " on" : ""}" data-v="1">Numbers</button></div></div></div>` : ""}
    <div><h3>Time</h3>${RT.chips("mins", RT.DURS, P.mins)}</div>`,
  more: P => P.kind === "sentences" ? RT.makeSentences() : P.kind === "mixed" ? RT.makeMixed() : (() => { const f = RT.makeWords({ punct: P.punct, nums: P.nums }); return () => f(40); })()
});

RT.pages.code = main => RT.timedPage(main, {
  key: "code", mode: "code", title: "Coding practice", code: true, noKbd: true,
  intro: "Type real code. Press Enter at the end of a line and the next line's indent is typed for you. Brackets, quotes and symbols count.",
  sub: P => P.lang + "-" + P.mins,
  controls: P => `<div><h3>Language</h3>${RT.chips("lang", [["javascript", "JavaScript"], ["python", "Python"], ["java", "Java"], ["cpp", "C++"], ["sql", "SQL"]], P.lang)}</div>
    <div><h3>Time</h3>${RT.chips("mins", RT.DURS, P.mins)}</div>`,
  more: P => RT.makeCode(P.lang)
});

RT.pages.test = main => RT.timedPage(main, {
  key: "test", mode: "test", title: "Speed test", share: true,
  intro: "The 200 most common English words in random order. One minute is the usual test; longer tests show your real, steady speed.",
  sub: P => String(P.mins),
  controls: P => `<div><h3>Length</h3>${RT.chips("mins", [[1, "1 min"], [2, "2 min"], [3, "3 min"], [5, "5 min"]], P.mins)}</div>`,
  more: () => { const f = RT.makeWords({ easy: true }); return () => f(40); },
  extra: st => `<span class="badge">Net ${Math.max(0, Math.round((st.keys / 5 - st.wrongLeft) / (st.secs / 60)))} wpm after uncorrected mistakes</span>`
});

/* ---------- government exam ---------- */
RT.evalExam = function (passage, typed) {
  const P0 = passage.split(/\s+/).filter(Boolean), T = typed.split(/\s+/).filter(Boolean);
  const n = T.length, m = Math.min(P0.length, n + 60), P = P0.slice(0, m);
  const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const W = m + 1, INF = 1e9;
  const Dp = new Int32Array((n + 1) * W).fill(INF), Op = new Uint8Array((n + 1) * W);
  Dp[0] = 0;
  const nT = T.map(norm), nP = P.map(norm);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const k = i * W + j; if (i === 0 && j === 0) continue;
    let best = INF, op = 0;
    const tryOp = (v, o) => { if (v < best) { best = v; op = o; } };
    if (i > 0 && j > 0) { const t = T[i - 1], p = P[j - 1]; const c = t === p ? 0 : (nT[i - 1] && nT[i - 1] === nP[j - 1]) ? 1 : 2; tryOp(Dp[k - W - 1] + c, c === 0 ? 1 : c === 1 ? 2 : 3); }
    if (i > 0) tryOp(Dp[k - W] + 2, 4);
    if (j > 0) tryOp(Dp[k - 1] + 2, 5);
    if (i > 0 && j > 1 && nT[i - 1] && nT[i - 1] === nP[j - 2] + nP[j - 1]) tryOp(Dp[k - W - 2] + 1, 6);
    if (i > 1 && j > 0 && nP[j - 1] && nT[i - 2] + nT[i - 1] === nP[j - 1]) tryOp(Dp[k - 2 * W - 1] + 1, 7);
    if (i > 1 && j > 1 && T[i - 2] === P[j - 1] && T[i - 1] === P[j - 2] && T[i - 1] !== T[i - 2]) tryOp(Dp[k - 2 * W - 2] + 1, 8);
    Dp[k] = best; Op[k] = op;
  }
  let bj = 0;
  for (let j = 0; j <= m; j++) if (Dp[n * W + j] < Dp[n * W + bj]) bj = j;
  const list = []; let full = 0, half = 0, i = n, j = bj;
  while (i > 0 || j > 0) {
    const o = Op[i * W + j];
    if (o === 1) { i--; j--; }
    else if (o === 2) { half++; list.push(["Half", "Capital or punctuation", P[j - 1], T[i - 1]]); i--; j--; }
    else if (o === 3) { full++; list.push(["Full", i === n ? "Wrong or unfinished word" : "Wrong word or spelling", P[j - 1], T[i - 1]]); i--; j--; }
    else if (o === 4) { full++; list.push(["Full", "Extra word", "", T[i - 1]]); i--; }
    else if (o === 5) { full++; list.push(["Full", "Missed word", P[j - 1], ""]); j--; }
    else if (o === 6) { half++; list.push(["Half", "Missing space", P[j - 2] + " " + P[j - 1], T[i - 1]]); i--; j -= 2; }
    else if (o === 7) { half++; list.push(["Half", "Extra space", P[j - 1], T[i - 2] + " " + T[i - 1]]); i -= 2; j--; }
    else if (o === 8) { half++; list.push(["Half", "Words swapped", P[j - 2] + " " + P[j - 1], T[i - 2] + " " + T[i - 1]]); i -= 2; j -= 2; }
    else break;
  }
  list.reverse();
  return { full, half, list, typedWords: n, passageWords: bj };
};

RT.pages.exam = function (main) {
  const D = RT.store.data, P = D.prefs.exam;
  let timer = null;
  function preset() { return RT.EXAMS.find(e => e.id === P.id) || RT.EXAMS[0]; }
  function makePassage(mins) {
    const need = mins * 75; let words = 0; const parts = [];
    let bag = RT.shuffle(RT.PASSAGES);
    while (words < need) { if (!bag.length) bag = RT.shuffle(RT.PASSAGES); const p = bag.shift(); parts.push(p); words += p.split(" ").length; }
    return parts.join("\n\n");
  }
  function setupView() {
    clearInterval(timer);
    const E = preset();
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="page-head"><h1>Government exam typing</h1><p>A screen like the real test: the passage above, your typing box below, no colours while you type. Scored with full and half mistakes the way SSC guides describe them.</p></div>
      <h2 class="h2">Exam</h2>
      <div class="exams">${RT.EXAMS.map(e => `<button class="exam${e.id === E.id ? " sel" : ""}" data-id="${e.id}"><b>${e.name}</b><span>${e.mins} min · ${e.wpm} wpm · up to ${e.maxErr}% errors</span><small>${e.note}</small></button>`).join("")}</div>
      <div class="controls"><div><h3>Time</h3>${RT.chips("mins", RT.DURS, P.mins)}</div>
        <div><h3>While typing</h3>${RT.chips("live", [["false", "Real exam: no help"], ["true", "Show my place in the passage"]], String(!!P.live))}</div></div>
      <div class="race-go"><button class="btn primary big-btn" id="begin">Start the ${P.mins} minute test</button>
      <p class="muted small">Rules used: a wrong, missed, extra, repeated or unfinished word is a full mistake. A spacing, capital letter, punctuation or swapped-word slip is a half mistake. Net speed = (typed words − mistakes) ÷ minutes, with 5 keys as one word. Always check the rules in your own exam notice.</p></div>
    </div></section>`;
    main.onclick = e => {
      const ex = e.target.closest(".exam");
      if (ex) { P.id = ex.dataset.id; const E2 = preset(); if (E2.id !== "custom") P.mins = Math.max(5, E2.mins); RT.store.save(); setupView(); return; }
      const c = e.target.closest(".chip");
      if (c) { const k = c.parentElement.dataset.opt; P[k] = k === "mins" ? +c.dataset.v : c.dataset.v === "true"; RT.store.save(); setupView(); return; }
      if (e.target.closest("#begin")) testView();
    };
  }
  function testView() {
    main.onclick = null;
    const E = preset(), mins = P.mins, passage = makePassage(mins);
    const words = passage.split(/\s+/);
    let idx = 0;
    const ph = passage.split("\n\n").map(par => `<p>${par.split(" ").map(w => `<span>${RT.esc(w)}</span>`).join(" ")}</p>`).join("");
    main.innerHTML = `<section class="band exam-band"><div class="wrap">
      <div class="exam-bar"><b>${RT.esc(E.name)}</b><span>Time left <b class="ex-time">${RT.fmtTime(mins * 60)}</b></span><span>Words <b class="ex-words">0</b></span><span>Keys <b class="ex-keys">0</b></span><button class="btn" id="submit">Submit</button></div>
      <div class="passage${P.live ? " live" : ""}" tabindex="0" aria-label="Passage">${ph}</div>
      <textarea class="ex-input" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" placeholder="Start typing the passage here. The timer starts with your first key." aria-label="Your typing"></textarea>
    </div></section>`;
    const ta = RT.$(".ex-input", main), spans = RT.$$(".passage span", main);
    let t0 = null, keys = 0;
    ta.addEventListener("paste", e => e.preventDefault());
    ta.addEventListener("drop", e => e.preventDefault());
    ta.addEventListener("keydown", e => {
      if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") { keys++; if (e.key !== "Backspace") RT.Audio.click(); }
      if (e.key === "Tab") { e.preventDefault(); const s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 4; }
      if (!t0 && e.key.length === 1) { t0 = performance.now(); timer = setInterval(tick, 250); }
    });
    ta.addEventListener("input", () => {
      const n = ta.value.split(/\s+/).filter(Boolean).length;
      RT.$(".ex-words", main).textContent = n;
      RT.$(".ex-keys", main).textContent = ta.value.length;
      if (P.live) {
        const ni = Math.min(spans.length - 1, Math.max(0, /\s$/.test(ta.value) ? n : n - 1));
        if (spans[idx]) spans[idx].classList.remove("cur");
        idx = ni; spans[idx].classList.add("cur");
        const box = RT.$(".passage", main), sp = spans[idx];
        if (sp.offsetTop - box.scrollTop > box.clientHeight * 0.6 || sp.offsetTop < box.scrollTop) box.scrollTop = sp.offsetTop - box.clientHeight * 0.3;
      }
    });
    function tick() {
      const left = mins * 60 - (performance.now() - t0) / 1000;
      RT.$(".ex-time", main).textContent = RT.fmtTime(left);
      if (left <= 60) RT.$(".ex-time", main).classList.add("hot");
      if (left <= 0) done();
    }
    function done() {
      clearInterval(timer);
      const secs = t0 ? Math.min(mins * 60, (performance.now() - t0) / 1000) : 0;
      const typed = ta.value;
      if (!typed.trim() || secs < 5) { setupView(); return; }
      const r = RT.evalExam(passage, typed);
      const m = secs / 60, chars = typed.replace(/\s+/g, " ").trim().length;
      const gross = chars / 5 / m;
      const weighted = r.full + r.half / 2;
      const errPct = r.typedWords ? weighted / r.typedWords * 100 : 0;
      const net = Math.max(0, (chars / 5 - weighted) / m);
      const pass = net >= E.wpm && errPct <= E.maxErr;
      const rec = RT.record({ mode: "exam", sub: E.id + "-" + mins, secs, wpm: Math.round(net), raw: Math.round(gross), acc: Math.round((100 - errPct) * 10) / 10, err: Math.round(weighted * 10) / 10 });
      main.innerHTML = `<section class="band"><div class="wrap">
        <div class="page-head"><h1>${pass ? "You cleared the " + RT.esc(E.name) + " bar" : "Not yet at the " + RT.esc(E.name) + " bar"}</h1><p>${pass ? "Net speed and error rate are both inside the limits." : `You need ${E.wpm} net wpm with at most ${E.maxErr}% errors.`}</p></div>
        <div class="result pop-in"><div class="res-main">
          <div class="big"><b>${Math.round(net)}</b><span>net wpm</span></div>
          <div class="res-badges"><span class="badge ${pass ? "good" : "warn"}">${pass ? "Pass" : "Below the bar"}</span>${rec.pb ? '<span class="badge gold">New personal best</span>' : ""}${rec.streakUp ? `<span class="badge flame">Streak: ${rec.streak.cur} days</span>` : ""}</div>
          <div class="kpis">
            <div><small>Gross speed</small><b>${Math.round(gross)} wpm</b></div>
            <div><small>Error rate</small><b>${errPct.toFixed(2)}%</b></div>
            <div><small>Full mistakes</small><b>${r.full}</b></div>
            <div><small>Half mistakes</small><b>${r.half}</b></div>
            <div><small>Key depressions</small><b>${keys}</b></div>
            <div><small>Words typed</small><b>${r.typedWords}</b></div>
            <div><small>Time</small><b>${RT.fmtTime(secs)}</b></div>
            <div><small>Accuracy</small><b>${(100 - errPct).toFixed(1)}%</b></div>
          </div></div>
          ${r.list.length ? `<h3>Your mistakes</h3><div class="scroll"><table class="mist"><thead><tr><th>Type</th><th>What happened</th><th>Passage</th><th>You typed</th></tr></thead><tbody>${r.list.slice(0, 80).map(x => `<tr class="${x[0] === "Full" ? "f" : "h"}"><td>${x[0]}</td><td>${x[1]}</td><td>${RT.esc(x[2])}</td><td>${RT.esc(x[3]) || "<i>nothing</i>"}</td></tr>`).join("")}</tbody></table></div>${r.list.length > 80 ? `<p class="muted small">Showing the first 80 of ${r.list.length}.</p>` : ""}` : "<p>No mistakes at all. Clean work.</p>"}
          <div class="res-actions"><button class="btn primary" id="again">New passage</button><button class="btn" id="setup">Change exam</button></div>
        </div></div></section>`;
      if (pass) RT.confetti();
      RT.$("#again", main).onclick = testView; RT.$("#setup", main).onclick = setupView;
    }
    RT.$("#submit", main).onclick = done;
    ta.focus();
  }
  setupView();
  return () => { clearInterval(timer); main.onclick = null; };
};

/* ---------- stats ---------- */
RT.pages.stats = function (main) {
  const D = RT.store.data;
  let filter = "all";
  const names = { practice: "Practice", test: "Speed test", exam: "Govt exam", code: "Coding", race: "Race", lesson: "Lesson", drill: "Smart drill" };
  function render() {
    const list = D.sessions.filter(s => filter === "all" || s.mode === filter);
    const real = list.filter(s => s.secs >= 20);
    const best = real.reduce((a, s) => Math.max(a, s.wpm), 0);
    const avg = real.length ? Math.round(real.slice(-10).reduce((a, s) => a + s.wpm, 0) / Math.min(10, real.length)) : 0;
    const acc = real.length ? (real.slice(-10).reduce((a, s) => a + s.acc, 0) / Math.min(10, real.length)).toFixed(1) : "0";
    const S = RT.streak();
    const slow = Object.entries(D.keys).filter(([k, v]) => /^[a-z]$/.test(k) && v.n > 10).map(([k, v]) => [k, Math.round(v.t / v.n), Math.round((1 - v.m / v.h) * 100)]).sort((a, b) => b[1] - a[1]);
    main.innerHTML = `<section class="band"><div class="wrap">
      <div class="page-head"><h1>${real.length ? `Your speed: ${avg} wpm over your last ${Math.min(10, real.length)} sessions` : "Your stats"}</h1><p>${real.length ? "Everything below is saved only in this browser." : "Finish a test, lesson or race and your numbers will show up here."}</p></div>
      ${RT.chips("f", [["all", "All"]].concat(Object.entries(names)), filter)}
      <div class="tiles wide">
        <div><small>Best</small><b>${best}</b><span>wpm</span></div>
        <div><small>Average, last 10</small><b>${avg}</b><span>wpm</span></div>
        <div><small>Accuracy, last 10</small><b>${acc}%</b></div>
        <div><small>Sessions</small><b>${list.length}</b></div>
        <div><small>Streak</small><b>${S.cur}</b><span>days (best ${S.best})</span></div>
      </div>
      <h2 class="h2">Speed over your last ${Math.min(60, real.length)} sessions</h2>
      <svg class="chart hist" role="img" aria-label="Speed history"></svg>
      <p class="legend"><i class="lw"></i> words a minute <i class="lr"></i> accuracy (right scale)</p>
      <h2 class="h2">Your keyboard, by mistakes</h2><p class="muted small">Redder keys are the ones you miss most. Hover a key for its numbers.</p>
      <div class="kbd-host heatmap"></div>
      ${slow.length ? `<h2 class="h2">Slowest letters</h2><div class="missed">${slow.slice(0, 8).map(([k, ms, a]) => `<kbd>${k}<i>${ms} ms · ${a}%</i></kbd>`).join("")}</div>` : ""}
      <h2 class="h2">Recent sessions</h2>
      <div class="scroll"><table class="stack sessions"><thead><tr><th>When</th><th>Mode</th><th>Time</th><th>Speed</th><th>Accuracy</th></tr></thead><tbody>
      ${list.slice(-30).reverse().map(s => `<tr><td>${new Date(s.t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td><td>${names[s.mode] || s.mode}</td><td>${RT.fmtTime(s.secs)}</td><td><b>${s.wpm}</b> wpm</td><td>${s.acc}%</td></tr>`).join("") || '<tr><td colspan="5">No sessions yet.</td></tr>'}
      </tbody></table></div>
    </div></section>`;
    const kb = new RT.Keyboard(RT.$(".kbd-host", main)); kb.heat();
    RT.$$(".chips .chip", main).forEach(c => c.onclick = () => { filter = c.dataset.v; render(); });
    drawHist(RT.$(".hist", main), real.slice(-60));
  }
  function drawHist(svg, pts) {
    if (!pts.length) { svg.style.display = "none"; return; }
    const W = svg.clientWidth || 700, H = 200, L = 34, Rr = 34;
    const maxW = Math.max(20, ...pts.map(p => p.wpm)) * 1.15;
    const X = i => L + (pts.length === 1 ? 0.5 : i / (pts.length - 1)) * (W - L - Rr);
    const Y = v => H - 20 - v / maxW * (H - 34), YA = a => H - 20 - Math.max(0, a - 50) / 50 * (H - 34);
    const line = (f) => pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + f(p).toFixed(1)).join(" ");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = [0, 0.5, 1].map(f => { const v = Math.round(maxW * f / 1.15); return `<line x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="lbl">${v}</text>`; }).join("") +
      `<text x="${W - Rr + 6}" y="${YA(100) + 4}" class="lbl">100%</text><text x="${W - Rr + 6}" y="${YA(75) + 4}" class="lbl">75%</text>` +
      `<path d="${line(p => YA(p.acc))}" class="raw"/><path d="${line(p => Y(p.wpm))}" class="wpm"/>` +
      pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.wpm)}" r="3.5" class="dot"><title>${new Date(p.t).toLocaleDateString()}: ${p.wpm} wpm, ${p.acc}%</title></circle>`).join("");
  }
  render();
};

/* ---------- settings ---------- */
RT.pages.prefs = function (main) {
  const D = RT.store.data, S = D.settings;
  function render() {
    main.innerHTML = `<section class="band"><div class="wrap narrow">
      <div class="page-head"><h1>Settings</h1><p>Saved in this browser only.</p></div>
      <div class="set">
        <label class="sw"><input type="checkbox" id="s-sound" ${S.sound ? "checked" : ""}><span>Sound on</span></label>
        <label class="rng"><span>Volume</span><input type="range" id="s-vol" min="0" max="1" step="0.05" value="${S.volume}"></label>
        <label class="sw"><input type="checkbox" id="s-key" ${S.keySound ? "checked" : ""}><span>Key click sounds</span></label>
        <label class="sw"><input type="checkbox" id="s-err" ${S.errorSound !== false ? "checked" : ""}><span>Buzz on wrong key</span></label>
        <label class="sw"><input type="checkbox" id="s-kbd" ${S.keyboard ? "checked" : ""}><span>Show keyboard in Practice and Speed test</span></label>
        <label class="sw"><input type="checkbox" id="s-hands" ${S.hands !== false ? "checked" : ""}><span>Show finger guide under the keyboard</span></label>
        <label class="sw"><input type="checkbox" id="s-unlock" ${S.unlockAll ? "checked" : ""}><span>Unlock every lesson</span></label>
        <div><h3>Daily goal for your streak</h3>${RT.chips("goal", [[5, "5 min"], [10, "10 min"], [15, "15 min"], [20, "20 min"], [30, "30 min"]], S.goal)}</div>
        <button class="btn" id="s-test">Play a test sound</button>
      </div>
      <h2 class="h2">Backup</h2>
      <p class="muted small">Your progress lives in this browser. Copy the backup to move it to another device, then paste it there and press Restore.</p>
      <div class="set"><button class="btn" id="b-copy">Copy my backup</button>
        <textarea id="b-in" rows="4" placeholder="Paste a backup here" aria-label="Backup to restore"></textarea>
        <button class="btn" id="b-load">Restore</button>
        <div class="danger"><button class="btn ghost" id="b-reset">Delete all my progress</button></div></div>
    </div></section>`;
    const bind = (id, k, f) => RT.$(id, main).onchange = e => { S[k] = e.target.type === "checkbox" ? e.target.checked : +e.target.value; RT.store.save(); RT.Audio.setVolume(); if (f) f(); };
    bind("#s-sound", "sound"); bind("#s-vol", "volume"); bind("#s-key", "keySound"); bind("#s-err", "errorSound"); bind("#s-kbd", "keyboard"); bind("#s-hands", "hands"); bind("#s-unlock", "unlockAll");
    RT.$("#s-vol", main).oninput = e => { S.volume = +e.target.value; RT.Audio.setVolume(); };
    RT.$$(".chip", main).forEach(c => c.onclick = () => { S.goal = +c.dataset.v; RT.store.save(); render(); RT.renderNav(); });
    RT.$("#s-test", main).onclick = () => { RT.Audio.ensure(); RT.Audio.setVolume(); RT.Audio.fanfare(); };
    RT.$("#b-copy", main).onclick = () => navigator.clipboard.writeText(JSON.stringify(D)).then(() => RT.toast("Backup copied"), () => { RT.$("#b-in", main).value = JSON.stringify(D); RT.toast("Copy blocked here: the backup is in the box, copy it from there"); });
    RT.$("#b-load", main).onclick = () => {
      try { const d = JSON.parse(RT.$("#b-in", main).value); if (!d || !d.settings || !Array.isArray(d.sessions)) throw 0; localStorage.setItem(RT.store.key, JSON.stringify(d)); RT.store.load(); RT.toast("Restored"); RT.renderNav(); render(); }
      catch (e) { RT.toast("That does not look like a Raftaar Type backup"); }
    };
    RT.$("#b-reset", main).onclick = e => {
      const b = e.target;
      if (b.dataset.sure) { localStorage.removeItem(RT.store.key); RT.store.load(); RT.toast("All progress deleted"); RT.renderNav(); render(); }
      else { b.dataset.sure = "1"; b.textContent = "Press again to delete everything"; b.classList.add("warn"); }
    };
  }
  render();
};

RT.pages.race = main => RT.racePage(main);

/* ---------- router and nav ---------- */
RT.NAV = [["home", "Home"], ["learn", "Lessons"], ["practice", "Practice"], ["exam", "Govt exam"], ["code", "Coding"], ["test", "Speed test"], ["race", "Race"], ["stats", "Stats"], ["prefs", "Settings"]];
RT.renderNav = function () {
  const cur = location.hash.slice(1) || "home", S = RT.streak();
  RT.$("#nav").innerHTML = RT.NAV.map(([h, l]) => `<a href="#${h}"${h === cur ? ' aria-current="page"' : ""}>${l}</a>`).join("");
  RT.$("#streakpill").innerHTML = `<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M20 2c4 9 14 14 14 28a14 14 0 0 1-28 0c0-7 4-11 7-15 1 5 3 7 5 8-1-8 0-15 2-21z"/></svg><b>${S.cur}</b><span class="sr">day streak</span>`;
  RT.$("#streakpill").classList.toggle("lit", S.doneToday);
  RT.$("#streakpill").title = `${S.cur} day streak · today ${Math.floor(S.today / 60)} of ${S.goal / 60} min`;
};
RT.route = function () {
  if (RT.cleanup) { try { RT.cleanup(); } catch (e) {} RT.cleanup = null; }
  RT.Audio.stopAll();
  const name = location.hash.slice(1) || "home";
  const main = RT.$("#main");
  main.onclick = null;
  main.innerHTML = "";
  const fn = RT.pages[name] || RT.pages.home;
  RT.cleanup = fn(main) || null;
  RT.renderNav();
  window.scrollTo(0, 0);
  const a = RT.$("#nav a[aria-current]"); if (a) a.scrollIntoView({ block: "nearest", inline: "center" });
};

RT.start = function () {
  RT.store.load();
  window.addEventListener("hashchange", RT.route);
  document.addEventListener("pointerdown", () => RT.Audio.ensure(), { once: true });
  RT.route();
};
