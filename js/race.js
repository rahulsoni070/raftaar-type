/* Raftaar Type: car drawing, race scenes and the race game. All art is drawn in code. */
window.RT = window.RT || {};

/* ---------- cars ---------- */
RT.CAR_SHAPES = {
  hatch:  { body: [[-54,-9],[-54,-26],[-46,-31],[-36,-43],[6,-44],[22,-30],[48,-25],[56,-18],[56,-9]], win: [[-40,-30],[-33,-40],[4,-41],[17,-30]], wheels: [-33, 33], r: 11 },
  sports: { body: [[-58,-10],[-58,-22],[-40,-27],[-16,-38],[12,-37],[32,-25],[56,-20],[61,-13],[60,-9]], win: [[-20,-28],[-12,-35],[10,-34],[26,-25]], wheels: [-37, 38], r: 12, spoiler: true },
  muscle: { body: [[-61,-10],[-61,-28],[-34,-30],[-20,-42],[12,-42],[24,-30],[58,-28],[61,-20],[61,-10]], win: [[-28,-31],[-17,-40],[9,-40],[19,-31]], wheels: [-38, 38], r: 12.5, scoop: true },
  ev:     { body: [[-56,-10],[-56,-25],[-42,-33],[-18,-43],[12,-42],[36,-28],[56,-21],[59,-12],[58,-9]], win: [[-36,-31],[-16,-40],[10,-39],[29,-28]], wheels: [-34, 35], r: 11.5, strip: true },
  suv:    { body: [[-59,-10],[-59,-42],[-52,-51],[16,-51],[32,-34],[56,-30],[59,-21],[59,-10]], win: [[-52,-37],[-48,-47],[13,-47],[25,-35]], wheels: [-36, 36], r: 14, rack: true },
  racer:  { body: [[-63,-12],[-63,-22],[-24,-24],[-12,-34],[4,-34],[14,-24],[58,-17],[64,-10],[62,-8]], win: [[-10,-25],[-6,-32],[3,-32],[8,-25]], wheels: [-40, 40], r: 13, wing: true }
};

RT.drawCar = function (g, car, x, y, s, o) {
  o = o || {};
  const sh = RT.CAR_SHAPES[car.style] || RT.CAR_SHAPES.hatch;
  g.save();
  g.translate(x, y + (o.bounce || 0));
  g.scale(s, s);
  if (o.tilt) g.rotate(o.tilt);
  /* shadow */
  g.fillStyle = "rgba(0,0,0,.28)";
  g.beginPath(); g.ellipse(0, 2, 64, 6, 0, 0, Math.PI * 2); g.fill();
  /* exhaust flame or ev glow */
  if (o.flame > 0.05) {
    const L = 10 + o.flame * 26 * (0.7 + Math.random() * 0.6);
    if (car.engine === "electric") {
      const gr = g.createRadialGradient(-sh.wheels[0] * 0 - 58, -14, 1, -58, -14, L);
      gr.addColorStop(0, "rgba(120,220,255,.9)"); gr.addColorStop(1, "rgba(120,220,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(-58, -14, L, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = "#ff7a1a"; g.beginPath(); g.moveTo(-58, -17); g.lineTo(-58 - L, -13); g.lineTo(-58, -9); g.fill();
      g.fillStyle = "#ffe066"; g.beginPath(); g.moveTo(-58, -15.5); g.lineTo(-58 - L * 0.55, -13); g.lineTo(-58, -10.5); g.fill();
    }
  }
  /* body */
  const path = pts => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); };
  g.lineJoin = "round";
  path(sh.body);
  const gr = g.createLinearGradient(0, -50, 0, -8);
  gr.addColorStop(0, shade(car.color, 30)); gr.addColorStop(0.55, car.color); gr.addColorStop(1, shade(car.color, -35));
  g.fillStyle = gr; g.fill();
  g.lineWidth = 2.2; g.strokeStyle = shade(car.color, -55); g.stroke();
  /* windows */
  path(sh.win); g.fillStyle = "rgba(20,30,50,.85)"; g.fill();
  g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath();
  g.moveTo(sh.win[1][0] + 4, sh.win[1][1] + 2); g.lineTo(sh.win[1][0] + 12, sh.win[1][1] + 2); g.lineTo(sh.win[0][0] + 12, sh.win[0][1] - 1); g.lineTo(sh.win[0][0] + 6, sh.win[0][1] - 1); g.fill();
  /* extras */
  g.fillStyle = car.trim;
  if (sh.spoiler) { g.fillRect(-58, -31, 16, 4); g.fillRect(-52, -27, 3, 5); }
  if (sh.wing) { g.fillRect(-66, -36, 18, 5); g.fillRect(-58, -31, 3, 9); g.fillRect(54, -12, 14, 3); }
  if (sh.scoop) { g.fillRect(30, -33, 14, 4); }
  if (sh.rack) { g.fillRect(-48, -55, 58, 3); }
  if (sh.strip) { g.fillStyle = "rgba(160,240,255,.95)"; g.fillRect(-50, -20, 104, 2.5); }
  /* stripe */
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(-50, -20, 100, 3);
  /* lights */
  g.fillStyle = "#fff6c2"; g.beginPath(); g.ellipse(sh.body[sh.body.length - 2][0] - 3, -19, 3.5, 2.4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = o.brake ? "#ff2b2b" : "#c2183a"; g.fillRect(sh.body[0][0] - 1, -22, 4, 6);
  /* wheels */
  for (const wx of sh.wheels) {
    g.save(); g.translate(wx, -sh.r + 1);
    g.fillStyle = "#151515"; g.beginPath(); g.arc(0, 0, sh.r, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#cfd6e0"; g.beginPath(); g.arc(0, 0, sh.r * 0.58, 0, Math.PI * 2); g.fill();
    g.rotate(o.wheel || 0);
    g.strokeStyle = "#596273"; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(sh.r * 0.55, 0); g.stroke(); }
    if ((o.spin || 0) > 0.3) { g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, sh.r * 0.8, 0, Math.PI * 1.4); g.stroke(); }
    g.restore();
  }
  g.restore();
};
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/* ---------- scenery ---------- */
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

RT.Scene = function (canvas, trackId, lanes) {
  this.c = canvas; this.g = canvas.getContext("2d");
  this.track = trackId || "pink"; this.lanes = lanes || 4;
  this.off = [0, 0, 0, 0]; this.smoke = []; this.t = 0;
  this.resize();
};
RT.Scene.prototype.resize = function () {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = this.c.clientWidth || 600, H = this.c.clientHeight || 300;
  this.c.width = W * dpr; this.c.height = H * dpr;
  this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  this.W = W; this.H = H;
  this.top = H * 0.46; this.bottom = H * 0.98;
  this.scale = Math.max(0.45, Math.min(1, W / 950)) * (H / 340);
};
RT.Scene.prototype.laneY = function (i) { return this.top + (i + 0.82) * (this.bottom - this.top) / this.lanes; };
RT.Scene.prototype.laneScale = function (i) { return this.scale * (0.78 + 0.22 * (i + 1) / this.lanes); };
RT.Scene.prototype.scroll = function (px, dt) {
  const f = [0.05, 0.18, 0.45, 1];
  for (let i = 0; i < 4; i++) this.off[i] += px * f[i] * dt;
  this.t += dt;
};
RT.Scene.prototype.drawBg = function () {
  const g = this.g, W = this.W, H = this.H, T = this.track, top = this.top;
  const sky = g.createLinearGradient(0, 0, 0, top);
  if (T === "pink") { sky.addColorStop(0, "#120d33"); sky.addColorStop(1, "#5b2a6e"); }
  else if (T === "thar") { sky.addColorStop(0, "#ff7b3a"); sky.addColorStop(1, "#ffd27a"); }
  else { sky.addColorStop(0, "#5cc6ff"); sky.addColorStop(1, "#dff6ff"); }
  g.fillStyle = sky; g.fillRect(0, 0, W, top + 2);
  const r = rng(T === "pink" ? 7 : T === "thar" ? 11 : 23);
  if (T === "pink") {
    g.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * top * 0.7; g.fillRect(x, y, r() < 0.2 ? 2 : 1, r() < 0.2 ? 2 : 1); }
    g.fillStyle = "#fff4d6"; g.beginPath(); g.arc(W * 0.82, top * 0.28, Math.min(30, top * 0.16), 0, Math.PI * 2); g.fill();
  } else if (T === "thar") {
    g.fillStyle = "rgba(255,240,180,.9)"; g.beginPath(); g.arc(W * 0.7, top * 0.72, top * 0.36, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = "rgba(255,255,255,.9)";
    const o = this.off[0];
    for (let i = 0; i < 5; i++) { const x = ((i * 260 - o * 2) % (W + 300) + W + 300) % (W + 300) - 150, y = 20 + (i % 3) * 22; g.beginPath(); g.ellipse(x, y, 46, 12, 0, 0, 7); g.ellipse(x + 26, y - 8, 28, 12, 0, 0, 7); g.fill(); }
  }
  /* far and near layers */
  this.layer(1, top, T);
  this.layer(2, top, T);
  /* track */
  const tg = g.createLinearGradient(0, top, 0, H);
  tg.addColorStop(0, "#41404f"); tg.addColorStop(1, "#2b2a36");
  g.fillStyle = tg; g.fillRect(0, top, W, H - top);
  /* kerb */
  const ko = this.off[3] % 40;
  g.fillStyle = "#fff"; for (let x = -ko; x < W + 40; x += 40) g.fillRect(x + 20, top - 4, 20, 7);
  g.fillStyle = "#ff3b4e"; for (let x = -ko; x < W + 40; x += 40) g.fillRect(x, top - 4, 20, 7);
  /* lane dashes */
  g.fillStyle = "rgba(255,255,255,.55)";
  const lo = this.off[3] % 60;
  for (let i = 1; i < this.lanes; i++) {
    const y = this.top + i * (this.bottom - this.top) / this.lanes;
    for (let x = -lo; x < W; x += 60) g.fillRect(x, y - 1, 30, 2);
  }
};
RT.Scene.prototype.layer = function (n, top, T) {
  const g = this.g, W = this.W, tile = 900, off = this.off[n] % tile;
  const r = rng(n * 101 + (T === "pink" ? 1 : T === "thar" ? 2 : 3));
  const items = [];
  for (let i = 0; i < 14; i++) items.push([r() * tile, r(), r(), r()]);
  for (let rep = -1; rep <= Math.ceil(W / tile); rep++) {
    const bx = rep * tile - off;
    if (T === "pink") {
      if (n === 1) {
        for (const [x, a, b] of items) {
          const w = 40 + a * 70, h = 30 + b * (top * 0.45), X = bx + x, Y = top - h;
          g.fillStyle = "#7a3a63"; g.fillRect(X, Y, w, h);
          g.beginPath(); g.arc(X + w / 2, Y, w * 0.22, Math.PI, 0); g.fill();
          g.fillStyle = "rgba(255,210,120,.85)";
          for (let yy = Y + 8; yy < top - 6; yy += 12) for (let xx = X + 6; xx < X + w - 6; xx += 12) if ((xx * 7 + yy * 3) % 5 < 2) g.fillRect(xx, yy, 4, 5);
        }
      } else {
        for (const [x, a] of items.slice(0, 7)) {
          const X = bx + x * 1.0;
          g.fillStyle = "#2a1838"; g.fillRect(X, top - 46, 3, 46);
          g.fillStyle = "rgba(255,200,90,.35)"; g.beginPath(); g.arc(X + 1.5, top - 48, 14 + a * 6, 0, 7); g.fill();
          g.fillStyle = "#ffd77a"; g.beginPath(); g.arc(X + 1.5, top - 48, 4, 0, 7); g.fill();
        }
      }
    } else if (T === "thar") {
      g.fillStyle = n === 1 ? "#e9a04f" : "#d07f33";
      g.beginPath(); g.moveTo(bx, top);
      for (let x = 0; x <= tile; x += 30) g.lineTo(bx + x, top - (n === 1 ? 34 : 18) - Math.sin((x / tile) * Math.PI * (n === 1 ? 4 : 6) + n) * (n === 1 ? 22 : 12));
      g.lineTo(bx + tile, top); g.fill();
      if (n === 2) for (const [x, a] of items.slice(0, 5)) {
        const X = bx + x, Y = top - 10;
        g.strokeStyle = "#5a3a1e"; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - 30 - a * 14); g.stroke();
        g.fillStyle = "#6b7d2c"; g.beginPath(); g.ellipse(X, Y - 34 - a * 14, 18, 9, 0, 0, 7); g.fill();
      }
    } else {
      if (n === 1) {
        g.fillStyle = "#7aa7c9";
        for (const [x, a] of items.slice(0, 6)) { const X = bx + x, h = 50 + a * top * 0.5; g.beginPath(); g.moveTo(X - 120, top); g.lineTo(X, top - h); g.lineTo(X + 120, top); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(X - 20, top - h + 18); g.lineTo(X, top - h); g.lineTo(X + 20, top - h + 18); g.fill(); g.fillStyle = "#7aa7c9"; }
      } else {
        g.fillStyle = "#3f9a5a"; g.fillRect(bx, top - 16, tile, 16);
        for (const [x, a] of items) { const X = bx + x, h = 26 + a * 24; g.fillStyle = "#1f6b3b"; g.beginPath(); g.moveTo(X - 10, top - 12); g.lineTo(X, top - 12 - h); g.lineTo(X + 10, top - 12); g.fill(); }
      }
    }
  }
};
RT.Scene.prototype.puff = function (x, y, s, n) {
  for (let i = 0; i < n; i++) this.smoke.push({ x: x + (Math.random() - 0.5) * 10 * s, y: y - Math.random() * 6 * s, vx: -40 - Math.random() * 80, vy: -10 - Math.random() * 25, r: (6 + Math.random() * 8) * s, a: 0.55 });
};
RT.Scene.prototype.drawSmoke = function (dt) {
  const g = this.g;
  this.smoke = this.smoke.filter(p => (p.a -= dt * 0.55) > 0);
  for (const p of this.smoke) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 26;
    g.fillStyle = `rgba(225,225,235,${p.a})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
  }
};

/* Idle scene for the home page */
RT.homeScene = function (canvas) {
  const D = RT.store.data;
  const car = RT.CARS.find(c => c.id === D.race.car) || RT.CARS[0];
  const sc = new RT.Scene(canvas, D.race.track, 1);
  let last = performance.now(), wheel = 0, alive = true, raf;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loop = t => {
    if (!alive) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (canvas.clientWidth && Math.abs(canvas.clientWidth - sc.W) > 2) sc.resize();
    sc.scroll(reduce ? 0 : 260, dt); wheel += reduce ? 0 : dt * 14;
    sc.drawBg();
    const s = sc.laneScale(0) * 1.1;
    RT.drawCar(sc.g, car, sc.W * 0.5, sc.laneY(0), s, { wheel, bounce: reduce ? 0 : Math.sin(t / 90) * 0.6, flame: reduce ? 0 : 0.2 + Math.random() * 0.2 });
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(raf); };
};

/* ---------- the race ---------- */
RT.carUnlocked = function (car) {
  const R = RT.store.data.race;
  if (!car.unlock) return true;
  if (car.unlock.wins) return R.wins >= car.unlock.wins;
  if (car.unlock.races) return R.races >= car.unlock.races;
  if (car.unlock.wpm) return R.bestWpm >= car.unlock.wpm;
  return true;
};

RT.racePage = function (main) {
  const D = RT.store.data, R = D.race;
  let cleanup = [];
  const stopAll = () => { cleanup.forEach(f => { try { f(); } catch (e) {} }); cleanup = []; RT.Audio.screech(0); };

  function setup() {
    stopAll();
    if (!RT.carUnlocked(RT.CARS.find(c => c.id === R.car) || {})) R.car = "jugnu";
    main.innerHTML = `<section class="band race-band"><div class="wrap">
      <div class="page-head"><h1>Race</h1><p>Rev during the countdown, launch on green, and your typing speed drives the car.</p></div>
      <h2 class="h2">Pick your car</h2>
      <div class="cars">${RT.CARS.map(c => {
        const un = RT.carUnlocked(c);
        return `<button class="car-card${c.id === R.car ? " sel" : ""}${un ? "" : " locked"}" data-car="${c.id}" ${un ? "" : 'aria-disabled="true"'}>
          <canvas width="220" height="90" aria-hidden="true"></canvas>
          <b>${c.name}</b><small>${c.kind}</small><span class="blurb">${c.blurb}</span>
          ${un ? `<span class="hear" data-hear="${c.id}" role="button" tabindex="0">Hear the engine</span>` : '<span class="lock">Locked</span>'}
        </button>`;
      }).join("")}</div>
      <div class="opts">
        <div><h3>Track</h3><div class="chips" data-opt="track">${RT.TRACKS.map(t => `<button class="chip${t.id === R.track ? " on" : ""}" data-v="${t.id}">${t.name}</button>`).join("")}</div></div>
        <div><h3>Rivals</h3><div class="chips" data-opt="bots">${[["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["match", "Match my speed"]].map(([v, l]) => `<button class="chip${v === R.bots ? " on" : ""}" data-v="${v}">${l}</button>`).join("")}</div></div>
        <div><h3>Length</h3><div class="chips" data-opt="length">${[["short", "Short"], ["medium", "Medium"], ["long", "Long"]].map(([v, l]) => `<button class="chip${v === R.length ? " on" : ""}" data-v="${v}">${l}</button>`).join("")}</div></div>
      </div>
      <div class="race-go"><button class="btn primary big-btn" id="go">Start race</button><p class="muted">Races: ${R.races} · Wins: ${R.wins} · Best race speed: ${R.bestWpm} wpm</p></div>
    </div></section>`;
    RT.$$(".car-card canvas", main).forEach(cv => {
      const id = cv.closest(".car-card").dataset.car, car = RT.CARS.find(c => c.id === id);
      const g = cv.getContext("2d"); const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = 220 * dpr; cv.height = 90 * dpr; g.scale(dpr, dpr);
      RT.drawCar(g, car, 110, 78, 1.25, { wheel: 0.3 });
    });
    main.addEventListener("click", onSetupClick);
    cleanup.push(() => main.removeEventListener("click", onSetupClick));
  }
  function onSetupClick(e) {
    const hear = e.target.closest("[data-hear]");
    if (hear) { e.stopPropagation(); const car = RT.CARS.find(c => c.id === hear.dataset.hear); RT.Audio.demo(car.engine); return; }
    const card = e.target.closest(".car-card");
    if (card) {
      const car = RT.CARS.find(c => c.id === card.dataset.car);
      if (!RT.carUnlocked(car)) { RT.toast(car.blurb); return; }
      R.car = car.id; RT.store.save();
      RT.$$(".car-card", main).forEach(c => c.classList.toggle("sel", c === card));
      card.classList.remove("jelly"); void card.offsetWidth; card.classList.add("jelly");
      return;
    }
    const chip = e.target.closest(".chip");
    if (chip) {
      const grp = chip.parentElement.dataset.opt; R[grp] = chip.dataset.v; RT.store.save();
      RT.$$(".chip", chip.parentElement).forEach(c => c.classList.toggle("on", c === chip));
      return;
    }
    if (e.target.closest("#go")) race();
  }

  function raceText() {
    const n = R.length === "short" ? 130 : R.length === "long" ? 380 : 230;
    let s = "", bag = RT.shuffle(RT.SENTENCES);
    while (s.length < n && bag.length) s += (s ? " " : "") + bag.shift();
    return s;
  }
  function botSpeeds() {
    if (R.bots === "easy") return [18, 24, 30];
    if (R.bots === "medium") return [32, 38, 45];
    if (R.bots === "hard") return [52, 62, 74];
    const recent = D.sessions.filter(s => s.secs >= 20).slice(-10);
    const avg = recent.length ? recent.reduce((a, s) => a + s.wpm, 0) / recent.length : 35;
    return [avg * 0.82, avg * 0.97, avg * 1.1].map(Math.round);
  }

  function race() {
    stopAll();
    main.removeEventListener("click", onSetupClick);
    const car = RT.CARS.find(c => c.id === R.car) || RT.CARS[0];
    const prof = RT.Audio.PROFILES[car.engine];
    const text = raceText();
    const others = RT.shuffle(RT.CARS.filter(c => c.id !== car.id));
    const names = RT.shuffle(RT.BOTS);
    const bots = botSpeeds().map((w, i) => ({ wpm: w, car: others[i % others.length], name: names[i], chars: 0, ph: Math.random() * 6, done: null, spin: 0, wheel: 0, disp: 0 }));
    main.innerHTML = `<section class="band race-band"><div class="wrap">
      <div class="race-top"><button class="btn ghost" id="back">Back to garage</button><button class="btn primary" id="startrace">Start countdown</button><span class="muted">${RT.esc(car.name)} · ${RT.esc((RT.TRACKS.find(t => t.id === R.track) || {}).name || "")}</span></div>
      <div class="race-stage"><canvas id="rc" aria-label="Race track"></canvas>
        <div class="hud"><div class="tacho"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M10 64 A50 50 0 0 1 110 64" class="t-bg"/><path d="M84 21 A50 50 0 0 1 110 64" class="t-red"/><line x1="60" y1="64" x2="20" y2="64" class="needle"/></svg><b class="rpm">0</b><small>rpm ×1000</small></div>
          <div class="hud-n"><b class="kmh">0</b><small>km/h</small></div><div class="hud-n"><b class="gear">N</b><small>gear</small></div><div class="hud-n"><b class="pos">-</b><small>place</small></div><div class="hud-n"><b class="hwpm">0</b><small>wpm</small></div></div>
        <div class="banner" aria-live="polite"></div>
      </div>
      <div class="race-type"></div>
      <p class="muted center hint">Press <kbd>Enter</kbd> to start the countdown. Mash keys during 3-2-1 to rev, then type when it turns green.</p>
    </div></section>`;
    RT.$("#back", main).onclick = setup;
    RT.$("#startrace", main).onclick = () => { if (state === "ready") { countdown(); box.focus(); } };
    const cv = RT.$("#rc", main);
    const sc = new RT.Scene(cv, R.track, 4);
    const banner = RT.$(".banner", main);
    const hud = { rpm: RT.$(".rpm", main), kmh: RT.$(".kmh", main), gear: RT.$(".gear", main), pos: RT.$(".pos", main), wpm: RT.$(".hwpm", main), needle: RT.$(".needle", main) };
    const eng = RT.Audio.engine(car.engine);
    let state = "ready", t0 = 0, goAt = 0, rpm = prof.idle, throttleT = 0, spin = 0, launchMsg = "", botDelay = 0;
    let disp = 0, wheel = 0, gear = 0, kmh = 0, hits = [], shake = 0, finishT = null, lastLight = -1, wrongs = 0;
    const gears = [0, 40, 75, 115, 160, 210, 270];
    const say = (msg, cls) => { banner.textContent = msg; banner.className = "banner show " + (cls || ""); clearTimeout(say.t); say.t = setTimeout(() => banner.classList.remove("show"), 1300); };

    const box = new RT.TypingBox(RT.$(".race-type", main), {
      text, stopOnError: true, lines: 2, locked: true,
      beforeStart: e => {
        if (state === "ready" && e.key === "Enter") { countdown(); return true; }
        if (state === "ready") return true;
        if (state === "count") {
          if (e.key.length === 1 || e.key === "Enter") { rpm = Math.min(prof.red * 1.03, rpm + prof.red * 0.14); throttleT = 0.18; if (rpm > prof.red) { rpm = prof.red * 0.9; eng.pop(); } }
          return true;
        }
        return false;
      },
      onKey: (ok) => {
        if (state !== "race") return;
        if (ok) { hits.push(performance.now()); throttleT = 0.35; }
        else { wrongs++; shake = 0.25; eng.pop(); rpm *= 0.85; }
      },
      onFinish: st => { if (state === "race") finish(st); }
    });
    cleanup.push(() => box.destroy());
    RT.$(".race-type .tb-cover", main).textContent = "Click here, then press Enter to start";

    function countdown() {
      RT.Audio.ensure(); eng.start();
      state = "count"; t0 = performance.now();
      const sb = RT.$("#startrace", main); if (sb) sb.disabled = true;
      RT.$(".hint", main).textContent = "Rev it! Keep tapping keys to hold the revs. Best launch is in the upper middle of the dial.";
    }
    function launch() {
      state = "race"; goAt = performance.now();
      box.o.locked = false;
      const ratio = rpm / prof.red;
      if (ratio < 0.3) { launchMsg = "Slow start"; spin = 0.15; botDelay = -0.4; say("Slow start! Rev more next time", "warn"); }
      else if (ratio < 0.55) { launchMsg = "Good launch"; spin = 0.45; botDelay = 0; say("Good launch!"); }
      else if (ratio < 0.86) { launchMsg = "Perfect launch"; spin = 0.85; botDelay = 0.5; say("Perfect launch!", "gold"); }
      else { launchMsg = "Big wheelspin"; spin = 1.5; botDelay = -0.2; say("Massive wheelspin!", "warn"); }
      bots.forEach(b => { b.spin = 0.3 + Math.random() * 0.4; });
      RT.$(".hint", main).textContent = "Type the text. Wrong keys make the engine misfire.";
      box.focus();
    }
    function finish(st) {
      state = "done"; finishT = (performance.now() - goAt) / 1000;
      const wpm = Math.round(text.length / 5 / (finishT / 60));
      const ahead = bots.filter(b => b.done != null && b.done < finishT).length;
      const place = ahead + 1;
      R.races++; if (place === 1) R.wins++;
      const before = RT.CARS.filter(RT.carUnlocked).map(c => c.id);
      if (wpm > R.bestWpm) R.bestWpm = wpm;
      const acc = st.acc;
      const rec = RT.record({ mode: "race", sub: car.id, secs: finishT, wpm, raw: Math.round(st.keys / 5 / (finishT / 60)), acc, err: st.errors });
      const newCars = RT.CARS.filter(c => RT.carUnlocked(c) && !before.includes(c.id));
      RT.Audio.fanfare(); if (newCars.length) setTimeout(RT.Audio.unlock, 700);
      if (place === 1 || rec.pb) RT.confetti();
      setTimeout(() => {
        const res = document.createElement("div");
        res.className = "race-result pop-in";
        res.innerHTML = `<h2>${["1st place!", "2nd place", "3rd place", "4th place"][place - 1]}</h2>
          <div class="kpis"><div><small>Speed</small><b>${wpm} wpm</b></div><div><small>Accuracy</small><b>${acc}%</b></div><div><small>Time</small><b>${finishT.toFixed(1)} s</b></div><div><small>Launch</small><b>${launchMsg}</b></div></div>
          ${newCars.length ? `<p class="unlock">New car unlocked: ${newCars.map(c => RT.esc(c.name)).join(", ")}</p>` : ""}
          ${rec.streakUp ? `<p class="unlock">Streak: ${rec.streak.cur} days</p>` : ""}
          <div class="res-actions"><button class="btn primary" id="again">Race again</button><button class="btn" id="garage">Change car</button></div>`;
        RT.$(".race-stage", main).after(res);
        RT.$("#again", res).onclick = race; RT.$("#garage", res).onclick = setup;
        RT.$("#again", res).focus();
      }, 900);
    }

    let last = performance.now(), raf, alive = true;
    const keyAgain = e => {
      if (state === "ready" && e.key === "Enter" && document.activeElement !== box.input) { e.preventDefault(); countdown(); box.focus(); return; }
      if (state === "done" && e.key === "Enter" && RT.$("#again", main)) { e.preventDefault(); race(); } };
    document.addEventListener("keydown", keyAgain);
    cleanup.push(() => { alive = false; cancelAnimationFrame(raf); eng.stop(); document.removeEventListener("keydown", keyAgain); });
    const ro = new ResizeObserver(() => sc.resize()); ro.observe(cv); cleanup.push(() => ro.disconnect());

    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      throttleT = Math.max(0, throttleT - dt);
      let playerProg = 0;
      if (state === "count") {
        const el = (now - t0) / 1000;
        const light = Math.floor(el);
        if (light !== lastLight && light < 3) { lastLight = light; RT.Audio.beep(false); say(String(3 - light)); }
        rpm += (prof.idle - rpm) * dt * (throttleT > 0 ? 0 : 1.8);
        eng.set(rpm, throttleT > 0 ? 1 : 0);
        if (el >= 3) { RT.Audio.beep(true); launch(); }
      } else if (state === "race" || state === "done") {
        const el = (now - goAt) / 1000;
        hits = hits.filter(h => now - h < 3000);
        const win = Math.min(3, Math.max(0.6, el));
        const wpmNow = state === "done" ? 0 : hits.length / 5 / (win / 60);
        const target = Math.min(330, wpmNow * 3.3);
        kmh += (target - kmh) * dt * (target > kmh ? 2.2 : 1.2);
        if (spin > 0) { spin -= dt; RT.Audio.screech(Math.min(1, spin + 0.3)); if (Math.random() < 0.9) sc.puff(sc.W * 0.06 + disp * (sc.W * 0.84), sc.laneY(3), sc.laneScale(3), 2); }
        else RT.Audio.screech(0);
        let g2 = 1; while (g2 < gears.length - 1 && kmh > gears[g2]) g2++;
        if (g2 !== gear && gear !== 0) { eng.shift(); if (g2 > gear) say("Gear " + g2); }
        gear = g2;
        const lo = gears[gear - 1], hi = gears[gear];
        let r = prof.idle * 1.15 + (prof.red * 0.95 - prof.idle * 1.15) * Math.max(0, Math.min(1, (kmh - lo) / (hi - lo)));
        if (prof.electric) r = prof.idle + kmh / 330 * prof.red;
        if (spin > 0) r = Math.max(r, prof.red * (0.7 + 0.2 * Math.sin(now / 60)));
        rpm += (r - rpm) * dt * 6;
        eng.set(rpm, state === "done" ? 0 : throttleT > 0 ? 1 : 0.25);
        const prog = box.pos / text.length;
        disp += (prog - disp) * Math.min(1, dt * 5);
        playerProg = disp;
        for (const b of bots) {
          const bt = el + botDelay;
          if (bt > 0 && b.done == null) {
            const w = b.wpm * (1 + 0.12 * Math.sin(bt * 0.6 + b.ph) + 0.05 * Math.sin(bt * 1.9 + b.ph * 2));
            b.chars += w * 5 / 60 * dt;
            if (b.chars >= text.length) { b.chars = text.length; b.done = bt - botDelay; }
          }
          b.spin = Math.max(0, b.spin - dt);
          b.disp += (b.chars / text.length - b.disp) * Math.min(1, dt * 5);
        }
        sc.scroll(kmh * 6 + 20 * (spin > 0 ? 1 : 0), dt);
        wheel += dt * (spin > 0 ? 60 : kmh / 6);
        bots.forEach(b => { b.wheel += dt * (b.done != null ? 6 : b.wpm / 2 + b.spin * 40); });
      } else {
        rpm = prof.idle;
      }
      shake = Math.max(0, shake - dt);
      /* draw */
      sc.drawBg();
      const g = sc.g, sx = sc.W * 0.06, fx = sc.W * 0.9;
      g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(sx + 40 * sc.scale, sc.top + 3, 4, sc.bottom - sc.top);
      for (let y = sc.top + 3, i = 0; y < sc.bottom; y += 8, i++) { g.fillStyle = i % 2 ? "#111" : "#fff"; g.fillRect(fx + 36 * sc.scale, y, 8, 8); g.fillStyle = i % 2 ? "#fff" : "#111"; g.fillRect(fx + 44 * sc.scale, y, 8, 8); }
      bots.forEach((b, i) => {
        const s = sc.laneScale(i), x = sx + b.disp * (fx - sx), y = sc.laneY(i);
        if (b.spin > 0 && state === "race") sc.puff(x - 30 * s, y, s, 1);
        RT.drawCar(g, b.car, x, y, s, { wheel: b.wheel, flame: state === "race" && b.done == null ? 0.25 : 0 });
        g.fillStyle = "rgba(255,255,255,.85)"; g.font = `600 ${Math.round(11 * s + 2)}px Nunito, system-ui, sans-serif`; g.fillText(b.name + (b.done != null ? " ✓" : ""), x - 30 * s, y - 56 * s);
      });
      sc.drawSmoke(dt);
      const ps = sc.laneScale(3), px = sx + playerProg * (fx - sx), py = sc.laneY(3);
      const rr = rpm / prof.red;
      RT.drawCar(g, car, px + (shake > 0 ? (Math.random() - 0.5) * 6 : 0), py, ps, {
        wheel, spin, flame: state === "count" ? Math.max(0, rr - 0.35) * 1.6 : state === "race" && throttleT > 0 ? rr * 0.8 : 0,
        tilt: spin > 0 && state === "race" ? -0.025 : state === "count" && throttleT > 0 ? -0.012 : 0, bounce: state === "count" ? Math.sin(now / 30) * rr * 1.2 : 0, brake: state === "done"
      });
      g.fillStyle = "#ffd23f"; g.font = `800 ${Math.round(12 * ps + 3)}px Nunito, system-ui, sans-serif`; g.fillText("You", px - 30 * ps, py - 58 * ps);
      if (state === "count" || state === "ready") {
        const el = state === "count" ? (now - t0) / 1000 : -1;
        const cx = sc.W / 2, cy = 26;
        g.fillStyle = "rgba(10,10,20,.75)"; roundRect(g, cx - 66, cy - 18, 132, 36, 18); g.fill();
        for (let i = 0; i < 3; i++) { g.fillStyle = el >= i ? "#ff3b4e" : "#3a3a48"; g.beginPath(); g.arc(cx - 40 + i * 40, cy, 11, 0, 7); g.fill(); }
      }
      /* hud */
      hud.rpm.textContent = (rpm / 1000).toFixed(1);
      hud.kmh.textContent = Math.round(kmh);
      hud.gear.textContent = state === "race" || state === "done" ? (prof.electric ? "D" : gear) : "N";
      const ang = Math.PI * (1 - Math.min(1.05, rpm / prof.red));
      hud.needle.setAttribute("x2", (60 + Math.cos(ang) * 44).toFixed(1));
      hud.needle.setAttribute("y2", (64 - Math.sin(ang) * 44).toFixed(1));
      if (state === "race" || state === "done") {
        const me = state === "done" ? 1 : box.pos / text.length;
        hud.pos.textContent = (1 + bots.filter(b => b.chars / text.length > me).length) + "/4";
        const el = (now - goAt) / 1000;
        if (state === "race") hud.wpm.textContent = el > 1 ? Math.round(box.correct / 5 / (el / 60)) : 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    box.focus();
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  setup();
  return stopAll;
};
