/* The Velvet Contract, played with an iPad as the table and two phones as private hands.
   The iPad holds the whole game and sends each phone only what that player may see. */
"use strict";
{
const $ = id => document.getElementById(id);
const app = $("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem("wn_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("wn_" + k, JSON.stringify(v)); } catch {} } };
const rnd = a => a[Math.floor(Math.random() * a.length)];
const CARD = id => { const k = id[0], n = +id.slice(1); return k === "r" ? ROLES[n] : k === "i" ? ITEMS[n] : PLACES[n]; };
const KIND = { r: "Who", i: "What", p: "Where" };
const PASS = "3b409d9dcb082d72842502c561d97386a175af91b85e6e67f056dc949549e66e";
function toast(t) { const e = $("toast"); e.textContent = t; e.classList.remove("show"); void e.offsetWidth; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1600); }
const cardHTML = (id, cls = "") => { const c = CARD(id); return `<div class="cd ${id[0]} ${cls}"><small>${KIND[id[0]]}</small><b>${esc(c.n)}</b></div>`; };
const roomSVG = i => `<svg viewBox="0 0 24 24">${PLACES[i].ic}</svg>`;
const DOT = ["#ff6f91", "#7fd3ff"];
const NUM = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60, ninety: 90 };
const secsOf = t => { const m = /(?:\b(\d+|forty-five|a|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|sixty|ninety)[\s-]+(?:whole |full )?|\b(?:the )?next )(second|minute)s?\b/i.exec(String(t || "")); if (!m) return 0; const n = m[1] ? +m[1] || NUM[m[1].toLowerCase()] : 1; return n * (m[2].toLowerCase() === "minute" ? 60 : 1); };
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
setInterval(() => document.querySelectorAll("[data-until]").forEach(e => { e.textContent = fmt(Math.max(0, Math.ceil((+e.dataset.until - Date.now()) / 1000))); }), 250);
const diceHTML = f => `<div class="dice">${f.map(x => `<div class="die">${esc(x)}</div>`).join("")}</div>`;

/* ---------- sound ---------- */
let ac, muted = store.get("muted", false);
function tone(f, t0, d, type = "sine", v = .1) { if (muted) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .05); } catch {} }
const sfx = { low() { tone(110, 0, 1.2, "sine", .14); }, card() { [392, 494, 587].forEach((f, i) => tone(f, i * .07, .5, "triangle", .07)); }, reveal() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .6, "sine", .08)); }, bad() { tone(220, 0, .5, "sawtooth", .05); tone(185, .15, .7, "sawtooth", .05); }, win() { [392, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .13, .7, "triangle", .08)); }, turn() { tone(660, 0, .25, "triangle", .08); tone(990, .1, .35, "triangle", .06); } };

/* keep the screen on while a game is open */
let wl = null;
async function keepAwake() { if (wl || document.hidden || !started) return; try { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null; }); } catch { wl = null; } }
document.addEventListener("visibilitychange", keepAwake); document.addEventListener("pointerdown", keepAwake, { passive: true });

/* ---------- the disguise and the passcode ---------- */
const join = (/^#join=([A-Z]{4})/.exec(location.hash) || [])[1];
const cover = $("cover");
let taps = 0, tapT, holdT;
const unlocked = () => sessionStorage.getItem("wn_ok") === "1" || store.get("ok", false);
function hideCover() { cover.classList.add("hide"); app.classList.remove("hide"); }
function showCover() { cover.classList.remove("hide"); app.classList.add("hide"); try { ac && ac.suspend(); } catch {} }
$("coverTitle").addEventListener("click", () => { taps++; clearTimeout(tapT); tapT = setTimeout(() => taps = 0, 800); if (taps >= 3) { taps = 0; openUp(); } });
cover.addEventListener("pointerdown", () => { holdT = setTimeout(openUp, 900); });
["pointerup", "pointerleave", "pointercancel"].forEach(ev => cover.addEventListener(ev, () => clearTimeout(holdT)));
cover.addEventListener("contextmenu", e => e.preventDefault());
let started = false;
function openUp() { hideCover(); try { ac && ac.resume(); } catch {} if (started) return; if (join || unlocked()) { started = true; boot(); } else lockScreen(); }
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
function lockScreen(err = "") {
  app.innerHTML = `<main><div class="lock"><h2>Passcode</h2><input type="password" id="pw" autocomplete="off" autocapitalize="off" aria-label="Passcode"><label style="display:flex;gap:10px;align-items:center;justify-content:center;color:var(--dim)"><input type="checkbox" id="rem" style="width:22px;height:22px"> Remember on this device</label><p style="margin-top:14px"><button class="big" id="pwGo">Open</button></p><p class="note" role="alert">${esc(err)}</p><p><button class="ghost" id="pwBack">Back to the notes</button></p></div></main>`;
  $("pw").focus();
  const go = async () => { if (await sha($("pw").value.trim().toLowerCase()) === PASS) { sessionStorage.setItem("wn_ok", "1"); if ($("rem").checked) store.set("ok", true); started = true; boot(); } else lockScreen("That's not it."); };
  $("pwGo").onclick = go; $("pw").onkeydown = e => { if (e.key === "Enter") go(); }; $("pwBack").onclick = showCover;
}
if (join) openUp(); // phones arriving from the iPad's QR code skip the notes page

/* ---------- shared bits ---------- */
let limits = store.get("limits", []), own = store.get("own", []), forfeits = store.get("forfeits", FORFEITS0.slice()), edits = store.get("edits", {});
const blocked = t => limits.some(k => { const L = LIMITS.find(x => x[0] === k); return L && L[2].test(t); });
const fill = (t, me, names) => String(t).replaceAll("{p}", names[1 - me]).replaceAll("{me}", names[me]);
function bar(extra = "") { return `<div id="bar"><button class="ib" data-g="cover" aria-label="Show the notes"><svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button><div class="sp"></div>${extra}<button id="safeBtn" data-g="safe">Safe word</button><button class="ib" data-g="mute" aria-label="${muted ? "Turn sounds on" : "Mute sounds"}">${muted ? '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>'}</button></div>`; }
function pauseHTML(safe, { say = "", mine = "", both = false, wait = false } = {}) { return `<div id="pause" role="dialog" aria-label="Paused"><div><h2>Safe word: ${esc(safe || "Red")}</h2><p style="color:var(--dim)">Everything stops. Check in with each other: how are you both feeling?</p>${say ? `<p role="status">${esc(say)}</p>` : ""}<div class="tl">${wait ? `<button class="ghost" data-z="x">Close this</button>` : `<button class="g" data-z="g" aria-pressed="${mine === "g"}">Green: ${both ? "we're both good, carry on" : "I'm good to carry on"}</button><button class="a" data-z="a" aria-pressed="${mine === "a"}">Amber: slow down and skip this card</button><button class="rr" data-z="r">Red: stop the game</button>`}</div></div></div>`; }

function boot() { if (join) Phone(); else chooseRole(); }
function chooseRole() {
  app.innerHTML = `<main>${bar()}<section id="s-setup"><h1>The Velvet Contract</h1><p>Open this on the iPad as the table, and join from your two phones. Your cards stay private on your own phone.</p><p style="margin-top:20px"><button class="big" id="asHost">Use this screen as the table</button></p><p><button class="ghost" id="asPhone" style="width:100%">I'm a player: join on this phone</button></p></section></main>`;
  $("asHost").onclick = Host; $("asPhone").onclick = () => joinForm();
  wireBar(() => {}, () => {});
}
function wireBar(onSafe, onRepaint) {
  app.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const g = b.dataset.g; if (g === "cover") showCover(); if (g === "safe") onSafe(); if (g === "mute") { muted = !muted; store.set("muted", muted); onRepaint(); } });
}

/* =====================================================================
   THE TABLE (iPad)
   ===================================================================== */
function Host() {
  const LV = ["Teasing", "Intense", "Scorching"];
  /* card editor data: same lists and ids as the single-iPad version, so backups move between them */
  const lv = o => [0, 1, 2].map(l => ({ label: LV[l], obj: o.t, key: l }));
  const DECKS = [
    { id: "own", store: "own", name: "Your own dares", secs: [{ label: "All", obj: { get v() { return own; } }, key: "v" }], hint: "Mixed into the room dares about a third of the time." },
    { id: "forfeits", store: "forfeits", name: "Forfeits (wrong accusations)", secs: [{ label: "All", obj: { get v() { return forfeits; } }, key: "v" }] },
    { id: "finales", name: "Finale choices", secs: [{ label: "All", obj: { v: FINALES }, key: "v" }] },
    ...PLACES.map((x, i) => ({ id: "p" + i, name: "Room actions: " + x.n, secs: lv(x), hint: "One of these happens when someone walks into this room. Add your own." })),
    ...ROLES.map((x, i) => ({ id: "r" + i, name: "Scene, who: " + x.n, secs: lv(x), hint: "{me} leads the scene. This sentence comes first." })),
    ...ITEMS.map((x, i) => ({ id: "i" + i, name: "Scene, what: " + x.n, secs: lv(x), hint: "This sentence follows the who sentence." })),
    { id: "dA", name: "Action dice 1: what you do", secs: lv(DICE.act), hint: "Rolled with dice 2 and 3, e.g. \"Kiss\" + \"{p}'s neck\" + \"for 30 seconds\"." },
    { id: "dW", name: "Action dice 2: where", secs: lv(DICE.where), hint: "Use {p} for the partner, e.g. {p}'s neck." },
    { id: "dH", name: "Action dice 3: how or how long", secs: lv(DICE.how), hint: "Anything with seconds or minutes gets a countdown timer." },
    { id: "secrets", name: "Secret orders", secs: [{ label: "All", obj: { v: SECRETS }, key: "v" }], hint: "Each of you gets one privately on your phone. Use {p} for the partner." }
  ];
  const ORIG = {}; DECKS.forEach(d => ORIG[d.id] = d.secs.map(x => x.obj[x.key].slice()));
  const arr = (d, i) => d.secs[i].obj[d.secs[i].key];
  const setArr = (d, i, v) => { const a = arr(d, i); a.splice(0, a.length, ...v); };
  const applyEdits = () => DECKS.forEach(d => { if (d.store) return; d.secs.forEach((x, i) => { const v = edits[d.id] && edits[d.id][i]; setArr(d, i, Array.isArray(v) && v.length ? v : ORIG[d.id][i]); }); });
  applyEdits();

  const code = store.get("code") || Array.from({ length: 4 }, () => "BCDFGHJKLMNPRSTVWXZ"[Math.floor(Math.random() * 19)]).join(""); store.set("code", code);
  let S = store.get("game", null);
  const fresh = () => ({ phase: "lobby", seats: [null, null], safe: store.get("safe", "") || "Red", heat: store.get("heat", 2), env: null, deck: [], hands: [[], []], seen: [[], []], turn: 0, room: [-1, -1], lose: [0, 0], q: [], popId: 0, lastSugg: null, shown: null, winner: -1, finale: "", paused: false, log: "", len: store.get("len", 45), dice: store.get("dice", 1), endAt: 0, pausedAt: 0, final: null, opt: store.get("opt", { sec: true, skipF: false, full: false }) });
  if (!S || !S.seats) S = fresh();
  if (S.len == null) { S.len = store.get("len", 45); S.dice = store.get("dice", 1); }
  if (!S.opt) S.opt = store.get("opt", { sec: true, skipF: false, full: false });
  const names = () => S.seats.map((s, i) => s?.name || `Player ${i + 1}`);
  const cur = () => S.turn % 2, oth = () => 1 - cur();
  const save = () => store.set("game", S);
  const lines = (t, avoid) => { let pool = []; for (let l = Math.max(0, S.heat - 2); l < S.heat; l++) (t[l] || []).forEach(x => { pool.push(x); if (l === S.heat - 1) pool.push(x); }); let ok = pool.filter(x => !blocked(x) && x !== avoid); if (!ok.length) ok = pool.filter(x => !blocked(x)); return ok.length ? rnd(ok) : null; };
  const itemOk = i => !(ITEMS[i].lim && limits.includes(ITEMS[i].lim));

  /* ---- link ---- */
  let status = "";
  const link = Link.host(code, {
    join(pid, m) {
      let k = S.seats.findIndex(s => s && s.pid === pid);
      if (k < 0 && S.phase === "lobby") { k = S.seats.findIndex(s => !s); if (k >= 0) S.seats[k] = { pid, name: String(m.name || "").slice(0, 16) || `Player ${k + 1}` }; }
      else if (k >= 0 && S.phase === "lobby" && m.name) S.seats[k].name = String(m.name).slice(0, 16);
      if (k < 0) { k = S.seats.findIndex(s => s && s.open); if (k >= 0) { S.seats[k] = { pid, name: String(m.name || "").slice(0, 16) || S.seats[k].name }; if (S.ack) S.ack[k] = {}; } } // a seat freed for a different phone
      if (k < 0) { link.send(pid, { t: "full" }); return; }
      save(); send(); render();
    },
    msg(pid, m) {
      const k = S.seats.findIndex(s => s && s.pid === pid); if (k < 0) return;
      if (m.n) { const a = (S.ack ||= [{}, {}])[k]; if (a[m.t] === m.n) return send(); if (m.t === "safe" || !S.paused) a[m.t] = m.n; } // phones repeat these until they're heard, so count each one once
      act(k, m);
    },
    lost() { render(); },
    status(t) { status = t; render(); }
  });
  const online = k => S.seats[k] && link.has(S.seats[k].pid);

  /* ---- what each phone may see ---- */
  function view(k) {
    const n = names(), v = { phase: S.phase, me: k, names: n, turn: S.turn, cur: cur(), heat: S.heat, safe: S.safe, paused: S.paused, room: S.room, lose: S.lose, ack: (S.ack && S.ack[k]) || {}, votes: S.votes || ["", ""], items: S.deck.filter(x => x[0] === "i") };
    if (S.phase !== "lobby") { v.hand = S.hands[k]; v.seen = S.seen[k]; }
    if (S.q[0]) v.pop = popView();
    if (S.phase === "reveal" && k === cur()) v.reveal = { shown: S.shown, sugg: S.lastSugg };
    if (S.phase === "end") { v.end = { winner: S.winner, env: S.env, finale: S.finale, choices: finales().map(x => x === "__own" ? x : fill(x, Math.max(0, S.winner), n)), guesses: S.final && S.final.g }; }
    if (S.endAt) v.left = Math.max(0, Math.ceil((S.endAt - (S.paused ? S.pausedAt : Date.now())) / 1000));
    if (S.phase !== "lobby") { v.secret = S.sec && S.sec[k] ? fill(S.sec[k], k, n) : null; v.partnerHasSecret = !!(S.sec && S.sec[1 - k]); v.secOn = S.opt.sec; v.bonus = S.bonus && S.bonus[k]; v.noAcc = noAcc(); }
    if (S.claim) v.claim = { kind: S.claim.kind, mine: S.claim.ask === k, who: S.claim.who, text: S.claim.ask === k ? fill(S.claim.text, S.claim.who, n) : "", waiting: S.claim.ask !== k };
    if (S.phase === "final") v.final = { mine: S.final.g[k], other: !!S.final.g[1 - k] };
    return v;
  }
  function send() { S.seats.forEach((s, k) => { if (s) link.send(s.pid, { t: "v", v: view(k) }); }); }

  /* ---- the rules ---- */
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function start() {
    S.safe = ($("safe")?.value || "").trim() || S.safe || "Red"; store.set("safe", S.safe);
    const rs = ROLES.map((_, i) => "r" + i), is = ITEMS.map((_, i) => "i" + i).filter((_, i) => itemOk(i)), ps = PLACES.map((_, i) => "p" + i);
    if (is.length < 2) { toast("Allow at least two items in Limits"); return; }
    S.env = [rnd(rs), rnd(is), rnd(ps)]; S.deck = [...rs, ...is, ...ps];
    const rest = shuffle(S.deck.filter(id => !S.env.includes(id)));
    S.hands = [[], []]; rest.forEach((id, k) => S.hands[k % 2].push(id));
    S.hands.forEach(h => h.sort());
    S.seen = [[], []]; S.turn = 0; S.room = [-1, -1]; S.lose = [0, 0]; S.winner = -1; S.q = []; S.finale = ""; S.paused = false; S.lastSugg = null; S.shown = null;
    S.endAt = S.len ? Date.now() + S.len * 60000 : 0; S.pausedAt = 0; S.final = null; S.endWarned = 0;
    S.skips = [0, 0]; S.claim = null; S.bonus = [null, null]; S.secUsed = []; S.secN = [0, 0]; S.sec = [null, null]; if (S.opt.sec) { dealSecret(0); dealSecret(1); }
    S.phase = turnPhase(); S.log = `${names()[0]} goes first. Look at your cards on your phones.`;
    sfx.low(); save(); send(); render();
  }
  const timeUp = () => S.endAt && !S.paused && Date.now() >= S.endAt;
  function turnPhase() { const me = cur(); if (S.lose[me] || !S.dice) return "room"; return S.dice === 1 || Math.floor(S.turn / 2) % 2 === 0 ? "roll" : "room"; }
  function endTurn() { S.turn++; S.shown = null; S.lastSugg = null; S.log = ""; if (timeUp()) return startFinal(); S.phase = turnPhase(); sfx.turn(); }
  function startFinal() { S.phase = "final"; S.q = []; S.claim = null; S.final = { g: [null, null], order: [] }; S.log = "Time's up! Make your final accusations on your phones."; sfx.low(); }
  function finishFinal() {
    const g = S.final.g, sc = g.map(x => x.filter((id, j) => id === S.env[j]).length);
    S.final.sc = sc;
    if (sc[0] !== sc[1]) S.winner = sc[0] > sc[1] ? 0 : 1; else if (sc[0] === 3) S.winner = S.final.order[0]; else S.winner = -1;
    if (S.winner < 0) { const f = FINALES.filter(x => !blocked(x)); S.finale = f.length ? fill(rnd(f), cur(), names()) : "Finish the night however you both like."; }
    S.phase = "end"; S.log = ""; sfx.win();
  }
  function dealSecret(k) { if (S.secN[k] >= 3) { S.sec[k] = null; return; } const l = SECRETS.filter(x => !blocked(x) && !S.secUsed.includes(x)); if (!l.length) { S.sec[k] = null; return; } const t = rnd(l); S.secUsed.push(t); S.sec[k] = t; S.secN[k]++; }
  function quietPop(p) { S.popId++; p.id = S.popId; S.q.push(p); } // shows a card without changing whose move it is
  const noAcc = () => S.opt.full && S.endAt && !timeUp();
  function rollDice() { const f = k => lines(DICE[k].t) || ""; return [f("act") || "Kiss", f("where") || "{p}'s hand", f("how") || "for 10 seconds"]; }
  function pushPop(p) { S.popId++; p.id = S.popId; S.q.push(p); S.phase = "pop"; }
  function popView() {
    const it = S.q[0], n = names(), me = it.who; let hi = "", tx = "", btns = [];
    if (it.type === "room") { hi = `${n[me]} enters ${PLACES[S.room[me]].n}.` + (it.own ? " One of your own dares:" : ""); tx = fill(it.text, me, n); btns = [["ok", "Done"], ["swap", "Swap it"], ["skip", "Skip"]]; }
    else if (it.type === "scene") { hi = `${n[me]} suggests ${ROLES[it.r].n}, with the ${ITEMS[it.i].n.toLowerCase()}, in ${PLACES[it.p].n}.`; tx = fill(it.text, me, n); btns = [["ok", "Scene played"], ["swap", "Swap the scene"], ["skip", "Skip the scene"]]; }
    else if (it.type === "forfeit") { hi = `Wrong! The envelope stays sealed, and ${n[me]} misses a turn. Forfeit:`; tx = fill(it.text, me, n); btns = [["ok", "Paid"], ["swap", "Swap it"], ["skip", "Let them off"]]; }
    else if (it.type === "sforfeit") { hi = it.why === "skip" ? `${n[me]} has skipped three cards. Forfeit:` : `${n[1 - me]} caught ${n[me]}'s secret order: "${fill(it.order, me, n)}". Forfeit:`; tx = fill(it.text, me, n); btns = [["ok", "Paid"], ["swap", "Swap it"], ["free", "Let them off"]]; }
    else if (it.type === "dice") { hi = `${n[me]} rolls the action dice.`; tx = fill(`${it.faces[0]} ${it.faces[1]}, ${it.faces[2]}.`, me, n); btns = [["ok", "Done"], ["swap", "Roll again"], ["skip", "Skip"]]; }
    if (S.opt.skipF && it.type !== "forfeit" && it.type !== "sforfeit") btns = btns.map(b => b[0] === "skip" ? ["skip", `Skip (${S.skips[me]}/3)`] : b).concat([["free", "Hard no (free)"]]);
    const secs = secsOf(tx), pv = { id: it.id, type: it.type, who: me, hi, tx, btns, secs };
    if (it.type === "dice") pv.faces = it.faces.map(x => fill(x, me, n));
    if (it.tEnd) pv.tLeft = Math.max(0, Math.ceil((it.tEnd - (S.paused ? S.pausedAt : Date.now())) / 1000));
    return pv;
  }
  function sceneText(it) { it.rl = lines(ROLES[it.r].t, it.rl) || it.rl || `{me} plays ${ROLES[it.r].n.replace(/^The /, "the ")} and leads the scene.`; it.il = lines(ITEMS[it.i].t, it.il) || it.il || `Use the ${ITEMS[it.i].n.toLowerCase()} however {p} invites you to.`; it.text = `${PLACES[it.p].s}: ${it.rl} ${it.il}`; }
  function forfeitText(it) { const l = forfeits.filter(x => !blocked(x) && x !== it.text); it.text = l.length ? rnd(l) : "Kiss {p} wherever they point."; }
  function closePop(r) {
    const it = S.q[0]; if (!it) return;
    if (r === "swap") { if (it.type === "sforfeit") { forfeitText(it); S.popId++; it.id = S.popId; return; } it.tEnd = 0; it.rang = 0; if (it.type === "dice") { it.faces = rollDice(); S.popId++; it.id = S.popId; sfx.card(); return; } if (it.type === "room") { it.text = lines(PLACES[S.room[it.who]].t, it.text) || it.text; it.own = false; } else if (it.type === "scene") sceneText(it); else forfeitText(it); S.popId++; it.id = S.popId; sfx.card(); return; }
    S.q.shift();
    if (it.type === "sforfeit") return;
    if (r === "skip" && S.opt.skipF && it.type !== "forfeit") { S.skips[it.who]++; if (S.skips[it.who] >= 3) { S.skips[it.who] = 0; const f = { type: "sforfeit", who: it.who, why: "skip" }; forfeitText(f); S.pendingF = f; } }
    if (r === "free") r = "skip";
    closeNext(it);
    if (S.pendingF && S.phase !== "final" && S.phase !== "end") { quietPop(S.pendingF); } S.pendingF = null;
  }
  function closeNext(it) {
    if (it.type === "dice") { S.phase = "room"; S.log = ""; if (timeUp()) startFinal(); }
    else if (it.type === "room") { S.phase = "sugg"; S.log = `${names()[it.who]} is choosing a suggestion on their phone.`; }
    else if (it.type === "scene") {
      const me = it.who, o = 1 - me, ids = ["r" + it.r, "i" + it.i, "p" + it.p], has = ids.filter(id => S.hands[o].includes(id)), unseen = has.filter(id => !S.seen[me].includes(id));
      S.shown = has.length ? rnd(unseen.length ? unseen : has) : null; if (S.shown && !S.seen[me].includes(S.shown)) S.seen[me].push(S.shown);
      S.lastSugg = { r: it.r, i: it.i, p: it.p }; S.phase = "reveal";
      S.log = has.length ? `${names()[o]} holds at least one of those. ${names()[me]}, check your phone.` : `${names()[o]} holds none of them. ${names()[me]}, check your phone.`;
      sfx.reveal();
    } else if (it.type === "forfeit") endTurn();
  }
  const ownOk = () => own.filter(x => !blocked(x));
  function finales() { return FINALES.filter(f => !blocked(f)).concat(ownOk().length ? ["__own"] : []); }
  function act(k, m) {
    const me = cur();
    if (m.t === "safe") { S.votes = ["", ""]; if (!S.paused) { S.paused = true; S.pausedAt = Date.now(); } }
    else if (m.t === "pz") { if (!S.paused) return;
      /* red stops at once. Carrying on takes both phones, or one tap on the iPad you share. */
      if (m.v !== "r" && k >= 0) { S.votes ||= ["", ""]; S.votes[k] = m.v; if (!S.votes[0] || !S.votes[1]) { save(); send(); render(); return; } if (S.votes.includes("a")) m = { t: "pz", v: "a" }; }
      S.votes = ["", ""]; S.paused = false; const gap = Date.now() - (S.pausedAt || Date.now()); if (S.endAt) S.endAt += gap; if (S.q[0] && S.q[0].tEnd) S.q[0].tEnd += gap; if (m.v === "a" && S.q[0]) closePop("free"); // never counts towards a forfeit
      if (m.v === "r") { S.phase = "lobby"; S.q = []; S.env = null; S.log = ""; } }
    else if (S.paused) return;
    else if (m.t === "pop") { if (S.q[0] && m.id === S.q[0].id) closePop(m.h); }
    else if (S.q.length && ["room", "sugg", "acc", "roll", "revealDone", "skipturn"].includes(m.t)) return;
    else if (m.t === "addDare") { const t = String(m.text || "").trim().slice(0, 300); if (t.length < 3) return; own.push(t); store.set("own", own); toast("A secret dare was added"); }
    else if (m.t === "secDone") { if (k < 0 || !S.sec[k] || S.claim || S.phase === "final" || S.phase === "end") return; S.claim = { kind: "done", who: k, ask: 1 - k, text: S.sec[k] }; }
    else if (m.t === "secCatch") { if (k < 0 || !S.sec[1 - k] || S.claim || S.phase === "final" || S.phase === "end") return; S.claim = { kind: "catch", who: 1 - k, ask: 1 - k, by: k, text: S.sec[1 - k] }; }
    else if (m.t === "claim") { const c = S.claim; if (!c || k !== c.ask) return; S.claim = null;
      if (m.yes && c.kind === "done") { const o = 1 - c.who, pool = S.hands[o].filter(id => !S.seen[c.who].includes(id)); if (pool.length) { const id = rnd(pool); S.seen[c.who].push(id); S.bonus[c.who] = { n: Date.now(), id }; } sfx.reveal(); toast(`${names()[c.who]} pulled off a secret order!`); dealSecret(c.who); }
      if (m.yes && c.kind === "catch") { const f = { type: "sforfeit", who: c.who, why: "caught", order: c.text }; forfeitText(f); quietPop(f); sfx.bad(); dealSecret(c.who); }
      if (!m.yes && c.kind === "done") dealSecret(c.who); // your partner has now seen that order
    }
    else if (m.t === "timer") { const it = S.q[0]; if (!it || m.id !== it.id) return; const sec = popView().secs; if (!sec) return; it.tEnd = Date.now() + sec * 1000; it.rang = 0; sfx.turn(); }
    else if (m.t === "roll") { if (S.phase !== "roll" || (k !== me && k !== -1)) return; pushPop({ type: "dice", who: me, faces: rollDice() }); sfx.card(); }
    else if (m.t === "finalAcc") { if (S.phase !== "final" || k < 0 || S.final.g[k]) return; const g = ["r" + m.r, "i" + m.i, "p" + m.p]; if (!ROLES[m.r] || !S.deck.includes(g[1]) || !PLACES[m.p]) return; S.final.g[k] = g; S.final.order.push(k); if (S.final.g[0] && S.final.g[1]) finishFinal(); }
    else if (m.t === "room") { if (S.phase !== "room" || k !== me || S.lose[k]) return; const r = +m.r; if (!(r >= 0 && r < PLACES.length) || r === S.room[k]) return; S.room[k] = r; const okOwn = own.filter(x => !blocked(x)); const o1 = okOwn.length && Math.random() < .35 ? rnd(okOwn) : null; pushPop({ type: "room", who: k, text: o1 || lines(PLACES[r].t) || "Steal a long, slow kiss from {p}.", own: !!o1 }); sfx.card(); }
    else if (m.t === "skipturn") { if (S.phase !== "room" || k !== me || !S.lose[k]) return; S.lose[k] = 0; endTurn(); }
    else if (m.t === "sugg") { if (S.phase !== "sugg" || k !== me) return; const r = +m.r, i = +m.i; if (!ROLES[r] || !S.deck.includes("i" + i)) return; const it = { type: "scene", who: k, r, i, p: S.room[k] }; sceneText(it); pushPop(it); sfx.card(); }
    else if (m.t === "revealDone") { if (S.phase !== "reveal" || k !== me) return; endTurn(); }
    else if (m.t === "acc") { if (S.phase !== "room" || k !== me || S.lose[k] || noAcc()) return; const g = ["r" + m.r, "i" + m.i, "p" + m.p]; if (g.join() === S.env.join()) { S.winner = k; S.phase = "end"; S.log = ""; sfx.win(); } else { sfx.bad(); S.lose[k] = 1; const it = { type: "forfeit", who: k }; forfeitText(it); pushPop(it); S.log = `${names()[k]} made a wrong accusation.`; } }
    else if (m.t === "fin") { if (S.phase !== "end" || k !== S.winner) return; const c = finales()[+m.c]; if (c == null) return; S.finale = c === "__own" ? fill(rnd(ownOk()), k, names()) : fill(c, k, names()); sfx.reveal(); }
    save(); send(); render();
  }

  /* ---- drawing the table ---- */
  let sheet = "";
  function render() {
    const n = names();
    if (S.phase === "lobby") return renderLobby();
    let stage = "";
    if (S.phase === "end") {
      const [r, i, p] = S.env;
      const fin = S.final && S.final.sc ? `<div class="seats">${[0, 1].map(k => `<div class="seat"><b style="color:${DOT[k]}">●</b> ${esc(n[k])} guessed<div class="off">${S.final.g[k].map(id => esc(CARD(id).n)).join(", ")}</div><b>${S.final.sc[k]} of 3 right</b></div>`).join("")}</div>` : "";
      stage = `<h1 style="text-align:center">${S.winner < 0 ? "Nobody cracked it" : `${esc(n[S.winner])} ${S.final && S.final.sc ? "wins" : "solved it"}`}</h1><p style="text-align:center">The envelope held:</p><div class="env">${cardHTML(r)}${cardHTML(i)}${cardHTML(p)}</div>${fin}` +
        (S.finale ? `<div class="stagecard"><div class="hi">${S.winner < 0 ? "A draw, so the envelope chose tonight's finale" : "Tonight's finale"}</div><div class="tx">${esc(S.finale)}</div><div class="hi">Safe word still applies: ${esc(S.safe)}.</div></div>` : `<p class="status">${esc(n[S.winner])} is choosing tonight's finale on their phone.</p>`) +
        `<p><button class="ghost" id="again" style="width:100%">Play again</button></p>`;
    } else if (S.q[0]) {
      const pv = popView();
      stage = `<div class="stagecard"><div class="hi">${esc(pv.hi)}</div>${pv.faces ? diceHTML(pv.faces) : ""}<div class="tx">${esc(pv.tx)}</div>${timerHTML(pv)}<div class="row">${pv.btns.map(([h, l], j) => `<button class="${j ? "c-no" : "c-yes"}" data-h="${h}">${esc(l)}</button>`).join("")}</div></div>`;
    } else if (S.phase === "final") {
      stage = `<div class="stage"><div class="serif">Time's up!</div><p class="status">Each of you makes a final accusation on your phone. Whoever gets the most right wins.</p><div class="seats">${[0, 1].map(k => `<div class="seat ${S.final.g[k] ? "on" : ""}">${esc(n[k])}<div class="off">${S.final.g[k] ? "locked in" : "thinking…"}</div></div>`).join("")}</div></div>`;
    } else {
      const me = cur();
      const say = S.phase === "roll" ? `${n[me]}, roll the action dice on your phone.` : S.phase === "room" ? (S.lose[me] ? `${n[me]} misses this turn. Tap "Skip my turn" on your phone.` : `${n[me]}'s turn. Choose a room on your phone, or make an accusation.`) : S.log;
      stage = `<div class="stage"><small class="status">Turn ${Math.floor(S.turn / 2) + 1}</small><div class="serif">${esc(n[me])}'s turn</div><p class="status">${esc(say || S.log)}</p>${S.phase === "roll" ? `<button class="big" id="hroll">Roll the dice here</button>` : ""}</div>`;
    }
    if (S.claim && S.phase !== "end") stage += `<p class="status">${S.claim.kind === "done" ? `${esc(n[S.claim.who])} says they've pulled off a secret order. ${esc(n[S.claim.ask])}, confirm on your phone.` : `${esc(n[S.claim.by])} thinks they've caught ${esc(n[S.claim.who])}'s secret order…`}</p>`;
    const rooms = PLACES.map((pl, i) => `<div class="rm" role="img" aria-label="${esc(pl.n)}">${roomSVG(i)}${esc(pl.n.replace(/^The /, ""))}<span class="tk">${[0, 1].map(k => S.room[k] === i ? `<i style="background:${DOT[k]}" title="${esc(n[k])}"></i>` : "").join("")}</span></div>`).join("");
    const who = [0, 1].map(k => `<div class="seat ${S.phase !== "end" && cur() === k ? "on" : ""}"><b style="color:${DOT[k]}">●</b> ${esc(n[k])}<div class="off">${online(k) ? "phone connected" : S.seats[k]?.open ? "waiting for a phone" : "phone not connected"}${S.lose[k] && S.phase !== "end" ? " · misses a turn" : ""}</div>${S.seats[k]?.open ? `<div class="qrbox" style="display:block;max-width:180px;margin:8px auto">${qr()}</div><div class="off">Scan this with the new phone</div>` : online(k) ? "" : `<button class="ghost" data-swap="${k}" style="margin-top:8px;min-height:44px;padding:4px 12px;font-size:14px">Use a different phone</button>`}</div>`).join("");
    app.innerHTML = `<main>${bar(`${clockHTML()}<span class="note">${code}</span>`)}<div class="hostgrid"><div>${stage}</div><div><div class="seats">${who}</div><div class="rooms">${rooms}</div><p class="status">${esc(status)}</p><p><button class="ghost" id="leave" style="width:100%">End this game</button></p></div></div>${S.paused ? hostPause() : ""}</main>`;
    wireBar(() => act(-1, { t: "safe" }), render);
    app.querySelectorAll("[data-h]").forEach(b => b.onclick = () => act(-1, { t: "pop", h: b.dataset.h, id: S.q[0]?.id }));
    app.querySelectorAll("[data-timer]").forEach(b => b.onclick = () => act(-1, { t: "timer", id: S.q[0]?.id }));
    const hr = $("hroll"); if (hr) hr.onclick = () => act(-1, { t: "roll" });
    app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => act(-1, { t: "pz", v: b.dataset.z }));
    app.querySelectorAll("[data-swap]").forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again: the next phone to join gets this seat"; return; } const s = S.seats[+b.dataset.swap]; if (s.pid) link.send(s.pid, { t: "full" }); s.pid = ""; s.open = true; save(); render(); });
    const again = $("again"); if (again) again.onclick = () => { S.phase = "lobby"; S.env = null; save(); send(); render(); };
    const leave = $("leave"); leave.onclick = () => { if (!leave.dataset.sure) { leave.dataset.sure = 1; leave.textContent = "Tap again to end the game"; return; } S.phase = "lobby"; S.q = []; S.env = null; save(); send(); render(); };
  }
  function hostPause() { const v = S.votes || ["", ""], n = names(), i = v.findIndex(x => x); return pauseHTML(S.safe, { both: true, say: i >= 0 ? `${n[i]} has answered on their phone. Waiting for ${n[1 - i]}.` : "Answer on both phones, or decide together here." }); }
  function clockHTML() { if (!S.endAt || S.phase === "end") return ""; if (S.phase === "final" || timeUp()) return `<span class="clock up">Time's up</span>`; return S.paused ? `<span class="clock">${fmt(Math.ceil((S.endAt - S.pausedAt) / 1000))}</span>` : `<span class="clock" data-until="${S.endAt}">${fmt(Math.ceil((S.endAt - Date.now()) / 1000))}</span>`; }
  function timerHTML(pv) { const it = S.q[0]; if (!pv.secs) return ""; if (it.tEnd) return S.paused ? `<div class="timer">${fmt(pv.tLeft)}</div>` : `<div class="timer" data-until="${it.tEnd}">${fmt(pv.tLeft)}</div>`; return `<p><button class="ghost dark" data-timer>Start the ${fmt(pv.secs)} timer</button></p>`; }
  /* if the iPad was asleep, closed or reloading, the clocks wait for it */
  function awake() {
    const now = Date.now(), gap = now - (S.tick || now); S.tick = now; if (gap < 8000 || S.paused || S.phase === "lobby" || S.phase === "end") return;
    if (S.endAt && !S.endWarned) S.endAt += gap; if (S.q[0] && S.q[0].tEnd && !S.q[0].rang) S.q[0].tEnd += gap; save(); send(); render();
  }
  let ticks = 0;
  setInterval(() => {
    awake(); if (++ticks % 6 === 0) save();
    if (S.phase === "lobby" || S.phase === "end" || S.paused) return;
    const it = S.q[0];
    if (it && it.tEnd && !it.rang && Date.now() >= it.tEnd) { it.rang = 1; sfx.reveal(); toast("Time!"); }
    if (S.endAt && !S.endWarned && Date.now() >= S.endAt) { S.endWarned = 1; toast("Time's up! Finish this turn"); render(); }
    if (timeUp() && (S.phase === "room" || S.phase === "roll") && !S.q.length) { startFinal(); save(); send(); render(); }
  }, 500);
  function qr() { try { const q = qrcode(0, "M"); q.addData(location.href.split("#")[0] + "#join=" + code); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch { return ""; } }
  function renderLobby() {
    const n = names(), a = document.activeElement, typing = a && a.id === "safe" ? [a.selectionStart, a.selectionEnd] : null;
    app.innerHTML = `<main>${bar()}<h1>The Velvet Contract</h1>
      <section class="panel"><div class="qrbox"><div>${qr()}</div><div><p>Each of you scans this with your phone's camera. Or open this page on your phone, tap the title three times, enter the passcode, choose "I'm a player" and type:</p><div class="code">${code}</div></div></div>
      <div class="seats">${[0, 1].map(k => `<div class="seat ${S.seats[k] ? "on" : ""}">${S.seats[k] ? `<b style="color:${DOT[k]}">●</b> ${esc(n[k])}<div class="off">${online(k) ? "connected" : "not connected"}</div><button class="ghost" data-kick="${k}" style="margin-top:8px;min-height:40px;padding:4px 12px;font-size:14px">Remove</button>` : `<span class="off">Waiting for player ${k + 1}…</span>`}</div>`).join("")}</div>
      <p class="status">${esc(status)}</p></section>
      <label for="safe">Your safe word</label><input type="text" id="safe" maxlength="20" autocomplete="off" placeholder="e.g. Red" value="${esc(store.get("safe", ""))}">
      <label>How intense?</label><div class="seg" id="heat"><button data-n="1" aria-pressed="${S.heat === 1}">Teasing</button><button data-n="2" aria-pressed="${S.heat === 2}">Intense</button><button data-n="3" aria-pressed="${S.heat === 3}">Scorching</button></div>
      <label>Game length</label><div class="seg" id="len">${[[0, "No clock"], [30, "30 min"], [45, "45 min"], [60, "1 hour"], [90, "1½ hours"]].map(([v, l]) => `<button data-n="${v}" aria-pressed="${S.len === v}">${l}</button>`).join("")}</div>
      <label>Action dice</label><div class="seg" id="dice">${[[1, "Every turn"], [2, "Every other turn"], [0, "Off"]].map(([v, l]) => `<button data-n="${v}" aria-pressed="${S.dice === v}">${l}</button>`).join("")}</div>
      <label>Extras</label><div class="limits" id="opts">
        <label><input type="checkbox" data-o="sec" ${S.opt.sec ? "checked" : ""}>Secret orders on your phones</label>
        <label><input type="checkbox" data-o="skipF" ${S.opt.skipF ? "checked" : ""}>Every third skip costs a forfeit (only if you both agree; "Hard no" is always free)</label>
        <label><input type="checkbox" data-o="full" ${S.opt.full ? "checked" : ""}>Play the full clock: no accusations until time's up</label></div>
      <p style="margin-top:20px"><button class="big" id="start" ${S.seats[0] && S.seats[1] ? "" : "disabled"}>${S.seats[0] && S.seats[1] ? "Break the seal" : "Waiting for both phones"}</button></p>
      <div class="row" style="margin-top:12px"><button class="ghost" id="limBtn">Limits${limits.length ? ` (${limits.length})` : ""}</button><button class="ghost" id="ownBtn">Your own dares${own.length ? ` (${own.length})` : ""}</button></div>
      <div class="row" style="margin-top:10px"><button class="ghost" id="roomBtn">Room actions</button><button class="ghost" id="diceBtn">Edit the dice</button></div>
      <div class="row" style="margin-top:10px"><button class="ghost" id="edBtn">Edit all the cards</button><button class="ghost" id="howBtn">How to play</button></div>
      <p class="note" style="margin-top:14px">For two consenting adults. Agree your limits first. Your own dares, edits and limits are kept only on this iPad. Say your safe word, or tap the red button on any screen, and everything stops.</p>
      ${S.paused ? hostPause() : ""}</main>`;
    if (typing) { const e = $("safe"); e.focus(); e.setSelectionRange(typing[0], typing[1]); }
    wireBar(() => act(-1, { t: "safe" }), render);
    app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => act(-1, { t: "pz", v: b.dataset.z }));
    $("start").onclick = () => { if (S.seats[0] && S.seats[1]) start(); };
    $("safe").oninput = e => store.set("safe", e.target.value);
    app.querySelectorAll("[data-o]").forEach(c => c.onchange = () => { S.opt[c.dataset.o] = c.checked; store.set("opt", S.opt); save(); });
    $("len").onclick = e => { const b = e.target.closest("button"); if (!b) return; S.len = +b.dataset.n; store.set("len", S.len); save(); render(); };
    $("dice").onclick = e => { const b = e.target.closest("button"); if (!b) return; S.dice = +b.dataset.n; store.set("dice", S.dice); save(); render(); };
    $("roomBtn").onclick = () => openEd(DECKS.findIndex(d => d.id === "p0"));
    $("diceBtn").onclick = () => openEd(DECKS.findIndex(d => d.id === "dA"));
    $("heat").onclick = e => { const b = e.target.closest("button"); if (!b) return; S.heat = +b.dataset.n; store.set("heat", S.heat); save(); render(); };
    app.querySelectorAll("[data-kick]").forEach(b => b.onclick = () => { const k = +b.dataset.kick; if (S.seats[k]) link.send(S.seats[k].pid, { t: "full" }); S.seats[k] = null; save(); render(); });
    $("limBtn").onclick = () => { sheet = "lim"; drawSheet(); };
    $("ownBtn").onclick = () => openEd(0);
    $("edBtn").onclick = () => openEd(3);
    $("howBtn").onclick = () => { sheet = "how"; drawSheet(); };
    if (sheet && !document.querySelector(".sheet")) drawSheet(); // an open sheet is left alone, so half-typed cards survive
  }
  /* ---- sheets on the table: limits, how to play, editor ---- */
  let ed = { d: 0, s: 0 }, editing = -1;
  function openEd(i) { ed = { d: i, s: 0 }; editing = -1; sheet = "ed"; drawSheet(); }
  function closeSheet() { sheet = ""; document.querySelector(".sheet")?.remove(); renderLobby(); }
  function drawSheet() {
    document.querySelector(".sheet")?.remove();
    const div = document.createElement("div"); div.className = "sheet"; div.setAttribute("role", "dialog");
    if (sheet === "lim") div.innerHTML = `<div><h2 style="font-size:28px">Limits</h2><p style="color:var(--dim);font-size:15px">Tick anything either of you doesn't want tonight. Items you rule out are taken out of the mystery completely.</p><div class="limits">${LIMITS.map(([k, l]) => `<label><input type="checkbox" data-k="${k}" ${limits.includes(k) ? "checked" : ""}>${esc(l)}</label>`).join("")}</div><p><button class="big" data-close>Done</button></p></div>`;
    if (sheet === "how") div.innerHTML = `<div><h2 style="font-size:28px">How to play</h2><ol style="padding-left:1.2em;line-height:1.55"><li>One <b>who</b>, one <b>what</b> and one <b>where</b> card are sealed in the envelope. The rest are dealt to your phones.</li><li>On your turn, roll the action dice first (if they're on), then pick a room on your phone. The room's action appears on the iPad. Anything timed gets a countdown.</li><li>Then suggest who took charge and what they used, in that room. You both play that scene.</li><li>If your partner holds any of those cards, your phone secretly shows you one. If not, they're in the envelope… or in your own hand.</li><li>Your phone's notebook ticks off everything you've seen. When you know all three, accuse on your phone instead of moving. Right: you win, and the envelope becomes tonight. Wrong: a forfeit and a missed turn.</li><li>With a game clock, when time runs out you each make a final accusation on your phone. Most right wins; a draw lets the envelope choose the finale.</li></ol><p class="note">Safe word or red button on any screen: everything stops. Amber skips the current card.</p><p><button class="big" data-close>Got it</button></p></div>`;
    if (sheet === "ed") {
      const d = DECKS[ed.d]; if (ed.s >= d.secs.length) ed.s = 0; const list = arr(d, ed.s);
      div.innerHTML = `<div><h2 style="font-size:28px">Edit the cards</h2><p style="color:var(--dim);font-size:15px">Saved only on this iPad. Type {p} for the partner's name and {me} for whoever's turn it is.</p>
        <select id="edDeck" aria-label="Which cards">${DECKS.map((x, i) => `<option value="${i}" ${i === ed.d ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
        <div class="seg" style="margin-top:10px">${d.secs.length > 1 ? d.secs.map((x, i) => `<button data-s="${i}" aria-pressed="${i === ed.s}">${esc(x.label)}</button>`).join("") : ""}</div>
        <p style="color:var(--silver);font-size:15px;margin:10px 0 6px">${esc(d.hint || "")}</p>
        <textarea id="edText" rows="3" maxlength="400" aria-label="Card text"></textarea>
        <div class="row" style="margin:10px 0 14px"><button class="big" id="edAdd" style="min-height:48px;font-size:17px">${editing >= 0 ? "Save changes" : "Add card"}</button>${editing >= 0 ? '<button class="ghost" id="edCancel">Cancel edit</button>' : ""}</div>
        <details style="margin:0 0 14px"><summary style="cursor:pointer;font-weight:700">Paste lots at once</summary><textarea id="bulkText" rows="5" placeholder="One card per line" style="margin-top:8px"></textarea><p><button class="ghost" id="bulkAdd" style="width:100%;margin-top:8px">Add all lines to this list</button></p></details>
        <ul id="list">${list.length ? list.map((t, i) => `<li><span>${esc(t)}</span><button class="ghost" data-e="${i}">Edit</button><button class="ghost" data-d="${i}">Delete</button></li>`).join("") : '<li class="empty">Nothing here yet.</li>'}</ul>
        ${d.store ? "" : '<div class="row" style="margin-bottom:12px"><button class="ghost" id="edReset">Reset these to the originals</button></div>'}
        <h3>Backup</h3><p style="color:var(--dim);font-size:15px">Copies your own dares, forfeits and edits as text. Works with the single-iPad version too.</p>
        <div class="row" style="margin:8px 0"><button class="ghost" id="bkCopy">Copy backup</button><button class="ghost" id="bkRestore">Restore from backup</button></div>
        <textarea id="bkText" rows="3" class="hide" aria-label="Backup text"></textarea><p id="bkMsg" style="color:var(--silver);font-size:15px;margin:6px 0 14px"></p>
        <p><button class="big" data-close>Done</button></p></div>`;
    }
    document.body.appendChild(div);
    div.addEventListener("click", e => { if (e.target === div || e.target.closest("[data-close]")) closeSheet(); });
    if (sheet === "lim") div.querySelectorAll("[data-k]").forEach(c => c.onchange = () => { limits = limits.filter(x => x !== c.dataset.k); if (c.checked) limits.push(c.dataset.k); store.set("limits", limits); });
    if (sheet === "ed") wireEd(div);
  }
  function saveDeck() { const d = DECKS[ed.d]; if (d.store) { store.set(d.store, arr(d, 0)); return; } const e = edits[d.id] || (edits[d.id] = {}); e[ed.s] = arr(d, ed.s).slice(); if (JSON.stringify(e[ed.s]) === JSON.stringify(ORIG[d.id][ed.s])) delete e[ed.s]; store.set("edits", edits); }
  function wireEd(div) {
    const q = s => div.querySelector(s), d = DECKS[ed.d], list = arr(d, ed.s);
    if (editing >= 0) q("#edText").value = list[editing] || "";
    q("#edDeck").onchange = e => { ed = { d: +e.target.value, s: 0 }; editing = -1; drawSheet(); };
    div.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { ed.s = +b.dataset.s; editing = -1; drawSheet(); });
    q("#edAdd").onclick = () => { const t = q("#edText").value.trim(); if (!t) return; if (editing >= 0) list[editing] = t; else list.push(t); editing = -1; saveDeck(); drawSheet(); toast("Saved"); };
    if (q("#edCancel")) q("#edCancel").onclick = () => { editing = -1; drawSheet(); };
    q("#list").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.e != null) { editing = +b.dataset.e; drawSheet(); } if (b.dataset.d != null) { if (!d.store && list.length <= 1) { toast("Keep at least one card here"); return; } list.splice(+b.dataset.d, 1); editing = -1; saveDeck(); drawSheet(); } };
    if (q("#edReset")) q("#edReset").onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to reset this list"; return; } setArr(d, ed.s, ORIG[d.id][ed.s]); if (edits[d.id]) delete edits[d.id][ed.s]; store.set("edits", edits); drawSheet(); toast("Back to the originals"); };
    q("#bulkAdd").onclick = () => { let n = 0; q("#bulkText").value.split("\n").map(l => l.replace(/^\s*(?:[-•*·]|\d{1,3}[.)])\s+/, "").trim()).filter(l => l.length > 2 && !list.includes(l)).forEach(l => { list.push(l); n++; }); saveDeck(); drawSheet(); toast("Added " + n); };
    q("#bkCopy").onclick = async () => { const txt = JSON.stringify({ velvet: 1, own, forfeits, edits }); q("#bkText").value = txt; q("#bkText").classList.remove("hide"); try { await navigator.clipboard.writeText(txt); q("#bkMsg").textContent = "Copied. Paste it into a private note to keep it safe."; } catch { q("#bkText").select(); q("#bkMsg").textContent = "Couldn't copy automatically. Select the text above and copy it."; } };
    q("#bkRestore").onclick = () => { const t = q("#bkText"); if (t.classList.contains("hide") || !t.value.trim()) { t.value = ""; t.classList.remove("hide"); t.placeholder = "Paste your backup here, then tap Restore again"; t.focus(); q("#bkMsg").textContent = ""; return; }
      try { const o = JSON.parse(t.value.trim()); if (!o || !o.velvet) throw 0; if (Array.isArray(o.own)) { own.splice(0, own.length, ...o.own.filter(x => typeof x === "string")); store.set("own", own); } if (Array.isArray(o.forfeits)) { forfeits.splice(0, forfeits.length, ...o.forfeits.filter(x => typeof x === "string")); store.set("forfeits", forfeits); } edits = o.edits && typeof o.edits === "object" ? o.edits : {}; store.set("edits", edits); applyEdits(); editing = -1; drawSheet(); div.querySelector("#bkMsg").textContent = "Restored."; } catch { q("#bkMsg").textContent = "That doesn't look like a backup from this game. Nothing was changed."; } };
  }
  addEventListener("pagehide", save);
  render(); send(); awake();
  if (location.hash === "#selftest") window.wnHost = () => S;
}

/* =====================================================================
   A PLAYER'S PHONE
   ===================================================================== */
function joinForm(err = "") {
  const me = store.get("me", {});
  app.innerHTML = `<main class="ph"><h1>Join the game</h1>${join ? "" : `<label for="c">The four letters on the iPad</label><input type="text" id="c" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(me.code || "")}">`}<label for="n">Your name</label><input type="text" id="n" maxlength="16" autocomplete="off" value="${esc(me.name || "")}"><p style="margin-top:16px"><button class="big" id="g">Join</button></p><p class="note" role="alert">${esc(err)}</p></main>`;
  $("g").onclick = () => { const c = join || ($("c").value || "").trim().toUpperCase(), n = $("n").value.trim(); if (!/^[A-Z]{4}$/.test(c)) return joinForm("Type the four letters from the iPad."); if (!n) return joinForm("Type your name."); const m = store.get("me", {}); Object.assign(m, { code: c, name: n }); if (!m.pid) m.pid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-3); store.set("me", m); Phone(true); };
}
function Phone(force) {
  const me = store.get("me", {});
  if (!force && (!me.pid || !me.name || (join && me.code !== join))) return joinForm();
  if (join) me.code = join;
  let link, V = null, tab = "now", ui = {}, wasMine = false, last = "", lastBonus = 0, lost = false;
  const send = m => link?.send(m);
  /* the safe word and secret dares are repeated until the iPad says it has them */
  const recent = store.get("pends", null), keepSafe = m => { out.safe = m; store.set("pends", m && { m, at: Date.now() }); };
  const out = { safe: recent && Date.now() - recent.at < 6e5 ? recent.m : null, addDare: store.get("pend", null) }, nid = () => Math.random().toString(36).slice(2, 10);
  const push = () => { if (out.safe) send(out.safe); if (out.addDare) send(out.addDare); };
  const heardBack = () => { const a = V.ack || {}; if (out.safe && a.safe === out.safe.n) keepSafe(null); if (out.addDare && a.addDare === out.addDare.n) { out.addDare = null; store.set("pend", null); toast("Added. It's a secret"); } };
  const safeWord = () => { keepSafe({ t: "safe", n: nid() }); send(out.safe); last = ""; V ? paint() : wait(waiting); };
  const holding = () => pauseHTML(V?.safe, { wait: true, say: "The iPad hasn't answered yet, so say it out loud too. This phone will keep trying." });
  let waiting = "";
  const wait = t => { waiting = t; app.innerHTML = `<main class="ph">${bar()}<p class="wait">${t}</p>${out.safe ? holding() : ""}</main>`; wireBar(safeWord, () => V ? paint() : wait(t)); app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { keepSafe(null); wait(t); }); };
  const repeat = setInterval(push, 2500), stop = () => { clearInterval(repeat); link.end(); };
  wait("Connecting to the iPad…");
  link = Link.player(me.code, () => ({ t: "join", pid: me.pid, name: me.name }), {
    msg(m) { if (m.t === "full") { stop(); return joinForm("That game already has two players. On the iPad, tap \"Use a different phone\" under your name, or \"Remove\" on the start screen, then join again."); } if (m.t === "v") { V = m.v; heardBack(); const now = Date.now(); if (V.left != null) V.until = now + V.left * 1000; if (V.pop && V.pop.tLeft != null) V.pop.until = now + V.pop.tLeft * 1000; paint(); } },
    status(s) { const was = lost; lost = s === "lost"; if (s === "none") { stop(); joinForm("Can't find that game. Check the letters, and that the game is open on the iPad."); } else if (lost !== was) { if (!lost) push(); if (V) paint(); } }
  });
  const known = id => V.hand.includes(id) || V.seen.includes(id);
  function notebook() {
    const all = [...ROLES.map((_, i) => "r" + i), ...V.items, ...PLACES.map((_, i) => "p" + i)];
    const sec = (k, label) => `<div><h3>${label}</h3><ul>${all.filter(id => id[0] === k).map(id => { const m = V.hand.includes(id), s = !m && V.seen.includes(id); return `<li class="${m ? "mine" : s ? "seen" : "open"}">${esc(CARD(id).n)}<span>${m ? "your card" : s ? "seen" : "?"}</span></li>`; }).join("")}</ul></div>`;
    return `<div class="nb">${sec("r", "Who takes charge")}${sec("i", "What they use")}${sec("p", "Where it happens")}</div>`;
  }
  function now() {
    const n = V.names, mine = V.cur === V.me;
    if (V.phase === "lobby") return `<p class="wait">You're in, ${esc(n[V.me])}! Waiting for the game to start on the iPad.</p>`;
    if (V.phase === "end") {
      const e = V.end, w = e.winner === V.me;
      let h = `<h2>${e.winner < 0 ? "Nobody cracked it" : w ? "You win!" : `${esc(n[e.winner])} wins`}</h2>`;
      if (e.guesses) h += `<p class="note">You guessed ${e.guesses[V.me].map(id => esc(CARD(id).n)).join(", ")}.</p>`;
      h += `<div class="env">${e.env.map(id => cardHTML(id)).join("")}</div>`;
      if (e.finale) h += `<div class="panel"><h3 style="margin-top:0">Tonight</h3><p class="serif" style="font-size:22px">${esc(e.finale)}</p></div>`;
      else if (w) h += `<h3>Choose how the night ends</h3><div class="fin">${e.choices.map((c, i) => `<button data-fin="${i}">${c === "__own" ? "One of your own dares, drawn at random" : esc(c)}</button>`).join("")}</div>`;
      else h += `<p class="wait">${esc(n[e.winner])} is choosing how the night ends…</p>`;
      return h;
    }
    if (V.phase === "final") {
      if (V.final.mine) return `<h2>Locked in</h2><div class="env">${V.final.mine.map(id => cardHTML(id)).join("")}</div><p class="wait">${V.final.other ? "Opening the envelope…" : `Waiting for ${esc(n[1 - V.me])} to lock in…`}</p>`;
      const a = ui.fin || (ui.fin = {}), ch = ids => ids.map(id => { const k = id[0], i = +id.slice(1); return `<button class="chip ${known(id) ? "known" : ""}" aria-pressed="${a[k] === i}" data-facc="${id}">${esc(CARD(id).n)}</button>`; }).join("");
      return `<h2>Time's up!</h2><p>Make your final accusation. Whoever gets the most right wins.</p><h3>Who</h3><div class="chips">${ch(ROLES.map((_, i) => "r" + i))}</div><h3>What</h3><div class="chips">${ch(V.items)}</div><h3>Where</h3><div class="chips">${ch(PLACES.map((_, i) => "p" + i))}</div><p style="margin-top:14px"><button class="big" data-do="finGo" ${a.r == null || a.i == null || a.p == null ? "disabled" : ""}>Lock it in</button></p>`;
    }
    if (V.pop) return `<div class="stagecard"><div class="hi">${esc(V.pop.hi)}</div>${V.pop.faces ? diceHTML(V.pop.faces) : ""}<div class="tx" style="font-size:24px">${esc(V.pop.tx)}</div>${V.pop.secs ? (V.pop.tLeft != null ? (V.paused ? `<div class="timer">${fmt(V.pop.tLeft)}</div>` : `<div class="timer" data-until="${V.pop.until}">${fmt(V.pop.tLeft)}</div>`) : `<p><button class="ghost dark" data-timer>Start the ${fmt(V.pop.secs)} timer</button></p>`) : ""}<div class="row">${V.pop.btns.map(([h, l], j) => `<button class="${j ? "c-no" : "c-yes"}" data-h="${h}">${esc(l)}</button>`).join("")}</div></div>`;
    if (!mine) return `<p class="wait">${esc(n[V.cur])}'s turn. Watch the iPad.</p>`;
    if (V.phase === "roll") return `<h2>Your turn</h2><p>Roll the action dice. The result shows on the iPad and here.</p><p style="margin-top:14px"><button class="big" data-do="roll">Roll the dice</button></p>`;
    if (V.phase === "reveal" && V.reveal) { const sh = V.reveal.shown; return `<h2>${esc(n[1 - V.me])}'s answer</h2>` + (sh ? `<p>${esc(n[1 - V.me])} is holding this card, so it's not in the envelope:</p>${cardHTML(sh, "bigcard")}` : `<p>${esc(n[1 - V.me])} holds none of your three cards. Each one is in the envelope… or in your own hand.</p>`) + `<p class="note">Your notebook has been updated.</p><p style="margin-top:14px"><button class="big" data-do="revealDone">Hide it and end my turn</button></p>`; }
    if (V.phase === "sugg") {
      const r = V.room[V.me];
      return `<h2>${esc(PLACES[r].n)}: your suggestion</h2><p class="note">Struck-through cards are ones you know aren't in the envelope.</p><h3>Who takes charge</h3><div class="chips">${ROLES.map((c, i) => `<button class="chip ${known("r" + i) ? "known" : ""}" aria-pressed="${ui.r === i}" data-pick="r${i}">${esc(c.n)}</button>`).join("")}</div><h3>What they use</h3><div class="chips">${V.items.map(id => { const i = +id.slice(1); return `<button class="chip ${known(id) ? "known" : ""}" aria-pressed="${ui.i === i}" data-pick="i${i}">${esc(ITEMS[i].n)}</button>`; }).join("")}</div><p style="margin-top:14px"><button class="big" data-do="sugg" ${ui.r == null || ui.i == null ? "disabled" : ""}>Suggest it and play the scene</button></p>`;
    }
    if (V.phase === "room") {
      if (V.lose[V.me]) return `<p class="wait">You miss this turn after your wrong accusation.</p><p><button class="big" data-do="skipturn">Skip my turn</button></p>`;
      if (ui.acc) { const a = ui.acc, ch = (k, ids) => ids.map(id => { const i = +id.slice(1); return `<button class="chip ${known(id) ? "known" : ""}" aria-pressed="${a[k] === i}" data-acc="${id}">${esc(CARD(id).n)}</button>`; }).join("");
        return `<h2>Your accusation</h2><p class="note">All three right and you win. Any wrong: a forfeit and a missed turn.</p><h3>Who</h3><div class="chips">${ch("r", ROLES.map((_, i) => "r" + i))}</div><h3>What</h3><div class="chips">${ch("i", V.items)}</div><h3>Where</h3><div class="chips">${ch("p", PLACES.map((_, i) => "p" + i))}</div><div class="row" style="margin-top:14px"><button class="big" data-do="accGo" ${a.r == null || a.i == null || a.p == null ? "disabled" : ""}>Open the envelope</button><button class="ghost" data-do="accNo">Not yet</button></div>`; }
      return `<h2>Your turn</h2><p>Choose a room. You can't stay where you are.</p><div class="rooms">${PLACES.map((pl, i) => `<button class="rm" data-room="${i}" ${V.room[V.me] === i ? "disabled" : ""}>${roomSVG(i)}${esc(pl.n.replace(/^The /, ""))}<span class="tk">${[0, 1].map(k => V.room[k] === i ? `<i style="background:${DOT[k]}"></i>` : "").join("")}</span></button>`).join("")}</div><p>${V.noAcc ? `<button class="ghost" style="width:100%" disabled>Accusations open when time's up</button>` : `<button class="ghost" data-do="acc" style="width:100%">Make an accusation</button>`}</p>`;
    }
    return `<p class="wait">Watch the iPad.</p>`;
  }
  function extras() {
    let h = "";
    if (V.secOn && V.phase !== "end" && V.phase !== "final") {
      h += `<div class="panel"><h3 style="margin-top:0">Your secret order</h3>${V.secret ? `<p class="serif" style="font-size:21px">${esc(V.secret)}</p><p class="note">Pull it off without being caught. If ${esc(V.names[1 - V.me])} agrees you did it, you get a bonus clue.</p><button class="ghost" data-do="secDone" style="width:100%" ${V.claim ? "disabled" : ""}>I did it!</button>` : `<p class="note">No more orders this game.</p>`}
        ${V.partnerHasSecret ? `<button class="ghost" data-do="secCatch" style="width:100%;margin-top:8px" ${V.claim ? "disabled" : ""}>I've caught ${esc(V.names[1 - V.me])}'s secret order</button>` : ""}</div>`;
    }
    if (V.phase !== "end") h += `<div class="panel"><h3 style="margin-top:0">Slip in a secret dare</h3><p class="note">It's saved on the iPad and stays hidden until it comes up.</p><textarea id="myDare" rows="3" maxlength="300" placeholder="Type your dare. {p} = your partner's name"></textarea><p><button class="ghost" data-do="addDare" style="width:100%;margin-top:8px">Add it</button></p></div>`;
    return h;
  }
  function claimBox() {
    const c = V.claim; if (!c || !c.mine) return "";
    return c.kind === "done" ? `<div class="panel"><h3 style="margin-top:0">${esc(V.names[c.who])} says they pulled off their secret order</h3><p class="serif" style="font-size:20px">"${esc(c.text)}"</p><p>Did they?</p><div class="row"><button class="big" data-claim="1">Yes, they did</button><button class="ghost" data-claim="0">No</button></div></div>`
      : `<div class="panel"><h3 style="margin-top:0">${esc(V.names[1 - V.me])} thinks they've caught your secret order</h3><p>Your order was: "${esc(c.text)}". Did they catch you?</p><div class="row"><button class="big" data-claim="1">Yes, caught</button><button class="ghost" data-claim="0">No</button></div></div>`;
  }
  function cards() { return extras() + `<h2>Your cards</h2><p class="note">None of these are in the envelope. Keep your screen to yourself.</p><div class="cards">${V.hand.map(id => cardHTML(id)).join("")}</div><h2 style="font-size:28px;margin-top:10px">Notebook</h2><p class="note">Highlighted cards could still be in the envelope.</p>${notebook()}`; }
  function paint() {
    if (!V) return;
    const mine = V.phase === "final" ? !V.final.mine : V.phase !== "lobby" && V.phase !== "end" && V.cur === V.me && (V.phase === "room" || V.phase === "sugg" || V.phase === "reveal" || V.phase === "roll");
    if (mine && !wasMine) { sfx.turn(); tab = "now"; try { navigator.vibrate?.(80); } catch {} }
    wasMine = mine;
    if (V.phase !== "sugg") { ui.r = ui.i = null; }
    if (V.phase !== "room") ui.acc = null;
    if (V.phase !== "final") ui.fin = null;
    if (V.bonus && V.bonus.n !== lastBonus) { lastBonus = V.bonus.n; toast("Bonus clue: " + CARD(V.bonus.id).n); }
    if (V.claim && V.claim.mine) tab = "now";
    const vote = (V.votes || [])[V.me] || "", say = vote ? `Waiting for ${V.names[1 - V.me]}.` : "You both need to answer before the game carries on.";
    const body = V.phase === "lobby" ? now() : tab === "now" ? claimBox() + now() : cards();
    const clk = V.until && V.phase !== "end" && V.phase !== "lobby" ? (V.phase === "final" || V.left === 0 ? `<span class="clock up">0:00</span>` : V.paused ? `<span class="clock">${fmt(V.left)}</span>` : `<span class="clock" data-until="${V.until}">${fmt(V.left)}</span>`) : "";
    const html = `<main class="ph">${bar(`${clk}<span class="note" style="color:${DOT[V.me]}">● ${esc(V.names[V.me])}</span>`)}${lost ? `<p class="lost" role="status">Lost the iPad. Trying again…</p>` : ""}${body}${V.phase !== "lobby" ? `<nav class="tabs"><button data-tab="now" aria-selected="${tab === "now"}">Now</button><button data-tab="cards" aria-selected="${tab === "cards"}">My cards</button></nav>` : ""}${out.safe ? holding() : V.paused ? pauseHTML(V.safe, { mine: vote, say }) : ""}</main>`;
    if (html === last) return; last = html; const box = $("myDare"), keep = box?.value, at = box && document.activeElement === box ? [box.selectionStart, box.selectionEnd] : null; app.innerHTML = html; if (keep && $("myDare")) $("myDare").value = keep; if (at && $("myDare")) { $("myDare").focus({ preventScroll: true }); $("myDare").setSelectionRange(at[0], at[1]); }
    wireBar(safeWord, () => { last = ""; paint(); });
    app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; scrollTo(0, 0); paint(); });
    app.querySelectorAll("[data-h]").forEach(b => b.onclick = () => send({ t: "pop", h: b.dataset.h, id: V.pop?.id }));
    app.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { if (b.dataset.z === "x") { keepSafe(null); last = ""; return paint(); } send({ t: "pz", v: b.dataset.z }); });
    app.querySelectorAll("[data-room]").forEach(b => b.onclick = () => send({ t: "room", r: +b.dataset.room }));
    app.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { const k = b.dataset.pick[0], n = +b.dataset.pick.slice(1); ui[k] = ui[k] === n ? null : n; paint(); });
    app.querySelectorAll("[data-acc]").forEach(b => b.onclick = () => { const k = b.dataset.acc[0], n = +b.dataset.acc.slice(1); ui.acc[k] = ui.acc[k] === n ? null : n; paint(); });
    app.querySelectorAll("[data-fin]").forEach(b => b.onclick = () => send({ t: "fin", c: +b.dataset.fin }));
    app.querySelectorAll("[data-timer]").forEach(b => b.onclick = () => send({ t: "timer", id: V.pop?.id }));
    app.querySelectorAll("[data-claim]").forEach(b => b.onclick = () => send({ t: "claim", yes: b.dataset.claim === "1" }));
    app.querySelectorAll("[data-facc]").forEach(b => b.onclick = () => { const k = b.dataset.facc[0], n = +b.dataset.facc.slice(1); ui.fin[k] = ui.fin[k] === n ? null : n; paint(); });
    app.querySelectorAll("[data-do]").forEach(b => b.onclick = () => {
      const d = b.dataset.do;
      if (d === "sugg") send({ t: "sugg", r: ui.r, i: ui.i });
      if (d === "revealDone" || d === "skipturn" || d === "roll") send({ t: d });
      if (d === "secDone" || d === "secCatch") send({ t: d });
      if (d === "addDare") { const t = ($("myDare").value || "").trim(); if (t.length < 3) return toast("Type a dare first"); if (out.addDare) return toast("Still sending the last one"); out.addDare = { t: "addDare", text: t, n: nid() }; store.set("pend", out.addDare); $("myDare").value = ""; toast("Sending…"); push(); }
      if (d === "finGo") { const a = ui.fin; send({ t: "finalAcc", r: a.r, i: a.i, p: a.p }); }
      if (d === "acc") { ui.acc = {}; paint(); }
      if (d === "accNo") { ui.acc = null; paint(); }
      if (d === "accGo") { const a = ui.acc; ui.acc = null; send({ t: "acc", r: a.r, i: a.i, p: a.p }); }
    });
  }
}
}
