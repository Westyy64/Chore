"use strict";
/*! FAMILY QUEST — © 2026. All rights reserved.
 *  Personal family chore app. Not licensed for redistribution.
 *  The child app: chart, purse, sharing, grown-ups.
 */
/* ═══════════════════════════════════════════════════════════════
   FAMILY QUEST — child app
   Each child page names its child with a data-kid attribute on <body>.
   Everything lives in this browser. Nothing leaves the device
   except the short code you choose to share.
   ═══════════════════════════════════════════════════════════════ */

const WHOAMI = "quest-whoami";
let KID = null;
let S = null;
let WEEK = currentWeek();
let SCREEN = "chart";
let justSealed = false;
let VIEWING_PAST = false;

const APP_VERSION = "1.0";

/* Settings sits behind a passcode so a child can't quietly hand themselves
   crests or rewrite the chore list. It unlocks for the session only.

   Being straight about what this is: the code lives in a file served from
   GitHub Pages, so anyone who thinks to view the page source can read it.
   It stops an opportunistic tap, not a determined teenager. Change it in
   Settings and the new one is stored on the device instead, which is
   genuinely private. */
const DEFAULT_PASS = "9876";
const PASS_KEY = "quest-pass-v1";
let UNLOCKED = false;
let padEntry = "";

function passcode() {
  try { return localStorage.getItem(PASS_KEY) || DEFAULT_PASS; } catch (e) { return DEFAULT_PASS; }
}
function setPasscode(v) {
  try { localStorage.setItem(PASS_KEY, v); return true; } catch (e) { return false; }
}

/* A page can name its child (child1.html), or the app can ask once and
   remember the answer (index.html). Both end up in the same place. */
function resolveKid() {
  const preset = document.body.dataset.kid;
  if (preset) return KIDS.find(k => k.id === preset) || null;
  let saved = null;
  try { saved = localStorage.getItem(WHOAMI); } catch (e) {}
  return KIDS.find(k => k.id === saved) || null;
}

const $ = id => document.getElementById(id);

/* Names and icons a grown-up has changed on this device. */
function label(job) {
  const o = (S.custom && S.custom.jobs && S.custom.jobs[job.id]) || {};
  return { name: o.name || job.name, icon: o.icon || job.icon };
}
function kidName() {
  return nameOfId(KID.id);
}
function setOwnName(v) {
  NAMES[kidIndex(KID.id)] = String(v || "").trim().slice(0, 20);
  saveNames();
}
function kidSeries() {
  return (S.custom && S.custom.series) || KID.series;
}
function houseId() {
  return (S.custom && S.custom.colour) || KID.house;
}
function houseHex() {
  const h = HOUSE_COLOURS.find(c => c.id === houseId());
  return h ? h.hex : "#c8404f";
}
function emblem() {
  return (S.custom && S.custom.emblem) || DEFAULT_EMBLEM[KID.id] || "🛡️";
}

/* Inline custom properties beat the stylesheet's preset houses, so any
   colour works, not just the three that shipped. */
function applyHouse() {
  const hex = houseHex();
  document.body.dataset.house = houseId();
  document.body.style.setProperty("--house", hex);
  document.body.style.setProperty("--house-soft", hex + "26");
  document.body.style.setProperty("--house-line", hex + "66");
  const sig = $("sigil");
  if (sig) sig.innerHTML = `<path d="${SHIELD_PATH}" fill="var(--house)" stroke="var(--gold)" stroke-width="12"/>
    <text x="120" y="150" text-anchor="middle" dominant-baseline="central" font-size="112">${esc(emblem())}</text>`;
}

/* ── shield ─────────────────────────────────────────────────── */

const PLATE_GEO = [
  { x: 20,    y: 10,  w: 66.7, h: 88,  cx: 53.4,  cy: 60 },
  { x: 86.7,  y: 10,  w: 66.6, h: 88,  cx: 120,   cy: 60 },
  { x: 153.3, y: 10,  w: 66.7, h: 88,  cx: 186.6, cy: 60 },
  { x: 20,    y: 98,  w: 100,  h: 78,  cx: 70,    cy: 141 },
  { x: 120,   y: 98,  w: 100,  h: 78,  cx: 170,   cy: 141 },
  { x: 20,    y: 176, w: 100,  h: 110, cx: 72,    cy: 208 },
  { x: 120,   y: 176, w: 100,  h: 110, cx: 168,   cy: 208 },
];
const SHIELD_PATH = "M20,10 L220,10 L220,150 C220,205 175,245 120,272 C65,245 20,205 20,150 Z";

/* The emblem fills the whole shield face. It starts hidden under seven dark
   plates, one per day; finishing a day lifts that plate and reveals the
   picture beneath in full colour. A part-finished day lifts partway, so the
   image comes in gradually across the week rather than in seven jumps.

   Emoji are colour bitmaps, so they can't be recoloured with `fill` — the
   grey state is a desaturating filter underneath instead, which is why the
   emblem is drawn twice. */
function shieldSvg(p, sealed) {
  const uid = "s" + (shieldSvg.n = (shieldSvg.n || 0) + 1);   // ids must be unique per render
  let covers = "", labels = "";

  PLATE_GEO.forEach((g, d) => {
    const st = p.plates[d];
    const frac = st.total === 0 ? 0 : st.done / st.total;

    /* How much of the cover is left: fully done clears it, nothing done
       keeps it solid, part-way thins it. */
    const cover = st.total === 0 ? 0.9 : frac === 1 ? 0 : 0.9 - frac * 0.55;
    covers += `<rect class="cover" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}"
      fill="#141126" opacity="${cover.toFixed(3)}"/>`;
    covers += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}"
      fill="none" stroke="#0e0b1c" stroke-width="2" opacity="${frac === 1 ? 0.35 : 0.9}"/>`;

    /* The day label fades out as its plate clears, so a finished shield is
       just the picture. */
    labels += `<text class="plate-day" x="${g.cx}" y="${g.cy}" text-anchor="middle"
      dominant-baseline="middle" opacity="${frac === 1 ? 0 : 0.85}"
      fill="${frac > 0 ? "var(--vellum)" : "#6d6392"}">${DAYS[d].toUpperCase()}</text>`;
  });

  return `<svg class="shield-svg" viewBox="0 0 240 292" xmlns="http://www.w3.org/2000/svg" role="img"
    aria-label="Shield, ${p.lit} of 7 days complete${sealed ? ", sealed" : ""}">
    <defs>
      <clipPath id="clip-${uid}"><path d="${SHIELD_PATH}"/></clipPath>
      <filter id="grey-${uid}"><feColorMatrix type="saturate" values="0"/></filter>
    </defs>

    <g clip-path="url(#clip-${uid})">
      <rect x="0" y="0" width="240" height="292" fill="var(--house)" opacity="0.16"/>

      <!-- the dull version, always there so the shape reads even at zero -->
      <text x="120" y="150" text-anchor="middle" dominant-baseline="central"
        font-size="188" filter="url(#grey-${uid})" opacity="0.3">${esc(emblem())}</text>

      <!-- the full-colour version, revealed as the covers lift -->
      <text x="120" y="150" text-anchor="middle" dominant-baseline="central"
        font-size="188">${esc(emblem())}</text>

      ${covers}
    </g>

    ${labels}
    <path class="shield-frame" d="${SHIELD_PATH}"/>
    ${sealed ? `<path d="${SHIELD_PATH}" fill="none" stroke="var(--gold)" stroke-width="7" opacity="0.5"/>` : ""}
  </svg>`;
}

const CREST_SVG = `<svg class="crest" viewBox="0 0 240 292"><path d="${SHIELD_PATH}" fill="var(--gold)" stroke="#1a1405" stroke-width="10"/></svg>`;
const CREST_MINI = `<svg viewBox="0 0 240 292"><path d="${SHIELD_PATH}" fill="currentColor"/></svg>`;

/* ── chart screen ───────────────────────────────────────────── */

function backfillOn() { return !!(S.prefs && S.prefs.backfill); }

/* Every write goes through here. A failed save means the phone's storage is
   full or blocked — the app would otherwise look like it worked and lose the
   tick the moment the page closes. */
function persist() {
  if (saveState(S)) return true;
  toast("Couldn't save — this phone's storage is full. Nothing since your last save is being kept.");
  haptic(60);
  return false;
}

function questRow(a, done) {
  const l = label(a.job);
  const st = dayState(WEEK, a.day, backfillOn());
  const shut = st !== "open";
  const tag = rotationTag(a);

  /* Jobs that record a number get a box instead of a tick circle — typing a
     number is the tick, so there's only one thing to do. */
  if (a.job.log) {
    const mins = logFor(S, WEEK, a.key);
    const total = logTotal(S, WEEK, a.job.id);
    const goalMet = a.job.goal && total >= a.job.goal;
    return `<div class="quest quest-log${mins ? " done" : ""}${shut ? " shut" : ""}">
      <span class="quest-icon">${l.icon}</span>
      <span class="quest-main"><span class="quest-name">${esc(l.name)}</span>
        <span class="quest-tag${goalMet ? " shared" : ""}">${a.job.goal
          ? `${total} of ${a.job.goal} mins this week${goalMet ? " ✓" : ""}`
          : `${total} mins this week`}</span></span>
      <span class="minbox">
        <button class="minstep" data-log-step="${a.key}" data-by="-5" ${shut || !mins ? "disabled" : ""}
          aria-label="Five minutes less">−</button>
        <input class="mininput" type="number" inputmode="numeric" min="0" max="600" step="5"
          value="${mins || ""}" placeholder="0" data-log="${a.key}" ${shut ? "disabled" : ""}
          aria-label="Minutes read on ${DAY_LONG[a.day]}">
        <button class="minstep" data-log-step="${a.key}" data-by="5" ${shut ? "disabled" : ""}
          aria-label="Five minutes more">+</button>
      </span>
    </div>`;
  }

  const mark = done ? "✓" : st === "future" ? "🔒" : st === "missed" ? "–" : "";
  return `<button class="quest${done ? " done" : ""}${shut ? " shut" : ""}" data-key="${a.key}"
      data-day="${a.day}" aria-pressed="${done}"${shut && !done ? ` aria-disabled="true"` : ""}>
    <span class="quest-icon">${l.icon}</span>
    <span class="quest-main"><span class="quest-name">${esc(l.name)}</span>${tag}</span>
    <span class="check${shut ? " check-shut" : ""}" aria-hidden="true">${mark}</span>
  </button>`;
}

/* What to say under a job's name.

   This has to be true of the row it's on, not of the week in general — a
   Thursday row saying "your turn today" on a Saturday is just wrong. So a
   row only claims "today" when it is today, and a job held for a run of days
   says which run, since that's the thing worth knowing. */
function rotationTag(a) {
  const isToday = WEEK === currentWeek() && a.day === todayIndex();

  /* Everything on this chart already belongs to this child, so the label's
     job is to say *when* it's theirs and whether it moves. Anything that
     rotates — the daily jobs, the block jobs and the weekend extras — gets
     the same ownership wording, so no row reads as though it might be
     somebody else's. Fixed daily jobs carry no label: they're always
     everyone's, and a tag on all four of them is just noise. */
  if (a.kind === "rotating" || a.kind === "extra") {
    if (isToday) return `<span class="quest-tag rot">Your turn today</span>`;

    /* A job held for a run of days is worth naming, since it isn't obvious
       from a single row that it's yours tomorrow as well. */
    if (a.kind === "rotating" && a.job.mode === "block") {
      const b = BLOCKS.findIndex(block => block.includes(a.day));
      return `<span class="quest-tag rot">Yours ${blockLabel(b)}</span>`;
    }
    return `<span class="quest-tag rot">Your turn</span>`;
  }

  if (a.kind === "shared")
    return `<span class="quest-tag shared">All three of you</span>`;

  return "";
}

/* A logged value is only accepted on its own day, same rule as a tick. */
function setMinutes(key, day, value) {
  const st = dayState(WEEK, day, backfillOn());
  if (st !== "open") {
    toast(st === "future" ? DAY_LONG[day] + " isn't here yet"
        : st === "missed" ? DAY_LONG[day] + " is closed — a grown-up can allow catching up"
        : "That week is finished and can't be changed");
    renderChart();
    return;
  }
  const before = progress(S, KID.id, WEEK);
  setLog(S, WEEK, key, value);
  const events = reconcile(S, KID.id, WEEK);
  persist();

  const after = progress(S, KID.id, WEEK);
  const job = allJobs().find(j => j.id === key.slice(0, key.indexOf(":")));
  if (job && job.goal) {
    const wasMet = before.logs.find(x => x.job.id === job.id);
    const nowMet = after.logs.find(x => x.job.id === job.id);
    if (nowMet && nowMet.met && wasMet && !wasMet.met) {
      confetti();
      toast(job.name + " target reached — " + nowMet.done + " mins this week", true);
    }
  }
  if (events.includes("sealed")) { justSealed = true; confetti(); toast("Shield sealed — 1 crest is yours", true); }
  haptic(12);
  renderChart();
  renderPurse();
}

function renderChart() {
  const list = assignments(KID.id, WEEK);
  const wk = weekOf(S, WEEK);
  const p = progress(S, KID.id, WEEK);
  const today = todayIndex();
  const isThisWeek = WEEK === currentWeek();

  let caption;
  if (wk.sealed) caption = `<span class="shield-caption sealed-txt">✦ Sealed · 1 crest earned ✦</span>`;
  else if (p.lit === 0) caption = `<span class="shield-caption">No plates lit yet · light ${SEAL_PLATES} days to seal it</span>`;
  else {
    const near = p.platesToSeal <= p.jobsToSeal
      ? `${p.platesToSeal} more full day${p.platesToSeal === 1 ? "" : "s"} seals it`
      : `${p.jobsToSeal} more job${p.jobsToSeal === 1 ? "" : "s"} seals it`;
    caption = `<span class="shield-caption"><b>${p.lit}</b> of 7 plates lit · ${near}</span>`;
  }

  let html = `<div class="shield-stage${justSealed ? " just-sealed" : ""}${wk.sealed ? " sealed" : ""}">
      ${shieldSvg(p, wk.sealed)}${caption}
    </div>`;

  /* Weekly targets sit right under the shield — they're a week-long thing,
     not something that belongs in one day's list. */
  if (p.logs.length) {
    html += p.logs.map(L => {
      const pct = L.goal ? Math.min(100, Math.round((L.done / L.goal) * 100)) : 0;
      return `<div class="meter${L.met ? " met" : ""}">
        <div class="spread">
          <span class="meter-name">${esc(label(L.job).icon + " " + label(L.job).name)} this week</span>
          <span class="meter-val">${L.done}${L.goal ? ` / ${L.goal}` : ""} mins${L.met ? " ✓" : ""}</span>
        </div>
        ${L.goal ? `<div class="bar"><i style="width:${pct}%"></i></div>
        <div class="meter-note">${L.met
          ? "Target reached — anything more is a bonus."
          : `${L.goal - L.done} minutes to go. Add them on any day below.`}</div>` : ""}
      </div>`;
    }).join("");
  }

  /* Today first — it's what anyone opening this in the evening actually wants. */
  if (isThisWeek) {
    const forToday = list.filter(a => a.day === today);
    const leftToday = forToday.filter(a => !wk.ticks[a.key]);
    html += `<div class="sec">${DAY_LONG[today]}</div>`;
    if (!leftToday.length) {
      html += `<div class="empty" style="padding:22px 16px"><span class="eyebrow">Today is done</span>
        ${p.lit === 7 ? "The whole shield is lit." : "Nothing left until tomorrow."}</div>`;
    } else {
      for (const a of leftToday) html += questRow(a, false);
    }
  }

  const resting = restingExtra(KID.id, WEEK);
  if (resting) {
    const l = label(resting);
    html += `<div class="sec">Sitting out this week</div>
      <div class="resting"><span class="quest-icon">${l.icon}</span>
      <span class="resting-txt"><b>${esc(l.name)}</b> — someone else has it this week. It comes back to you next time.</span></div>`;
  }

  html += `<div class="sec">The whole week</div>`;

  DAYS.forEach((d, di) => {
    const forDay = list.filter(a => a.day === di);
    if (!forDay.length) return;
    const doneCount = forDay.filter(a => wk.ticks[a.key]).length;
    const isToday = isThisWeek && di === today;
    html += `<div class="daygrp${isToday ? " is-today" : ""}">
      <div class="daygrp-hd">
        <span class="daygrp-name">${DAY_LONG[di]}</span>
        ${isToday ? `<span class="pill-today">Today</span>` : ""}
        <span class="rule"></span>
        <span class="daygrp-count">${doneCount}/${forDay.length}</span>
      </div>`;
    for (const a of forDay) html += questRow(a, !!wk.ticks[a.key]);
    html += `</div>`;
  });

  $("chart").innerHTML = html;
  justSealed = false;

  $("chart").querySelectorAll(".quest[data-key]").forEach(b =>
    b.addEventListener("click", () => tick(b.dataset.key, Number(b.dataset.day))));

  $("chart").querySelectorAll("[data-log]").forEach(inp => {
    const day = Number(inp.dataset.log.split(":")[1]);
    const commit = () => setMinutes(inp.dataset.log, day, inp.value);
    inp.addEventListener("change", commit);
    inp.addEventListener("blur", commit);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  });

  $("chart").querySelectorAll("[data-log-step]").forEach(b => b.addEventListener("click", () => {
    const key = b.dataset.logStep;
    const day = Number(key.split(":")[1]);
    setMinutes(key, day, logFor(S, WEEK, key) + Number(b.dataset.by));
  }));
}

function tick(key, day) {
  const st = dayState(WEEK, day, backfillOn());
  if (st !== "open") {
    toast(st === "future" ? DAY_LONG[day] + " isn't here yet"
        : st === "missed" ? DAY_LONG[day] + " is closed — a grown-up can allow catching up"
        : "That week is finished and can't be changed");
    haptic(8);
    return;
  }
  const wk = weekOf(S, WEEK);

  /* Tap toggles, both ways. No confirmation — a mis-tap should cost one tap. */
  if (wk.ticks[key]) {
    delete wk.ticks[key];
    persist();
    haptic(12);
    renderChart();
    renderPurse();
    return;
  }

  wk.ticks[key] = 1;
  const events = reconcile(S, KID.id, WEEK);
  persist();
  haptic(events.length ? 40 : 15);
  if (events.includes("sealed")) {
    justSealed = true;
    confetti();
    toast("Shield sealed — 1 crest is yours", true);
  } else if (events.includes("perfect")) {
    confetti();
    toast("Every single job done — $10 added", true);
  }
  renderChart();
  renderPurse();
}

/* ── purse screen ───────────────────────────────────────────── */

function streak() {
  let n = 0;
  for (let w = currentWeek(); w >= weekIndexOf(ANCHOR); w--) {
    const wk = S.weeks[w];
    if (wk && wk.sealed) n++;
    else if (w !== currentWeek()) break;
  }
  return n;
}

function renderPurse() {
  const pastWeek = WEEK !== currentWeek();
  const sealedTotal = Object.values(S.weeks).filter(w => w.sealed).length;
  const st = streak();
  const toTreat = Math.max(0, TREAT_COST - S.crests);
  const toReward = Math.max(0, REWARD_COST - S.crests);

  /* The crest purse. Crests are the thing being spent, so they get the room. */
  let html = `<div class="card purse-main">
    <div class="spread">
      <div>
        <span class="lbl">Crests to spend</span>
        <div class="val gold">${S.crests}</div>
      </div>
      <div class="crest-stack">${S.crests
        ? Array.from({ length: Math.min(S.crests, 8) }, () => CREST_SVG).join("") +
          (S.crests > 8 ? `<span class="crest-more">+${S.crests - 8}</span>` : "")
        : `<span class="crest-none">${CREST_SVG}</span>`}</div>
    </div>
    <div class="purse-note">${
      S.crests >= REWARD_COST ? "Enough for a family reward, or two bonus treats."
      : S.crests >= TREAT_COST ? `Enough for a bonus treat. ${toReward} more for a family reward.`
      : S.crests === 0 ? "Seal a shield to earn your first one."
      : `${toTreat} more for a bonus treat.`}</div>
  </div>`;

  /* Money is a separate thing entirely, so it gets its own card. */
  html += `<div class="card money-card">
    <div class="spread">
      <div><span class="lbl">Money owed to you</span>
        <div class="val pos">$${S.money}</div></div>
      <button class="btn btn-sm btn-ghost" id="howMoney">Where from?</button>
    </div>
  </div>`;

  html += `<div class="statline">
    <div class="statbit"><b>${p_lit()}</b><span>plates lit</span></div>
    <div class="statbit"><b>${sealedTotal}</b><span>shield${sealedTotal === 1 ? "" : "s"} sealed</span></div>
    <div class="statbit"><b>${st}</b><span>week streak</span></div>
  </div>`;

  html += `<div class="sec">Bonus treats · ${TREAT_COST} crests</div><div class="shop">`;
  for (const r of BONUS_TREATS) html += buyRow(r, TREAT_COST);
  html += `</div><div class="sec">Family rewards · ${REWARD_COST} crests</div><div class="shop">`;
  for (const r of FAMILY_REWARDS) html += buyRow(r, REWARD_COST);
  html += `</div>`;

  html += `<div class="sec">Money quests</div>
    <div class="tiny" style="margin-bottom:12px">${pastWeek
      ? "You're looking at " + prettyWeek(WEEK) + ". That week is finished, so these can't be changed."
      : "Each one can be earned once a week."}</div>`;
  const wk = weekOf(S, WEEK);
  for (const q of MONEY_QUESTS) {
    const name = q.perKid && kidSeries() ? `${q.name} — ${esc(kidSeries())}` : q.name;
    const claimed = !!wk.claimed[q.id];
    html += `<div class="mq${claimed ? " claimed" : ""}">
      <div class="mq-main"><div class="mq-name">${esc(name)}</div>
        ${q.auto ? `<div class="tiny">Adds itself when the chart is finished</div>` : ""}</div>
      <div class="mq-amt">$${q.amount}</div>
      ${q.auto ? "" : `<button class="btn btn-sm ${claimed ? "btn-ghost" : "btn-house"}" data-mq="${q.id}"
        ${pastWeek ? "disabled" : ""}>${claimed ? "Undo" : "Claim"}</button>`}
    </div>`;
  }

  html += `<div class="sec">History</div>`;
  if (!S.ledger.length) {
    html += `<div class="empty"><span class="eyebrow">Nothing yet</span>Seal your first shield and it will show up here.</div>`;
  } else {
    html += `<div class="card">` + S.ledger.slice(0, 30).map(e => `
      <div class="led"><div><div class="led-n">${esc(e.n)}</div>
        <div class="led-t">${new Date(e.t).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</div></div>
        <div class="led-d ${e.d >= 0 ? "up" : "down"}">${e.k === "money" ? (e.d >= 0 ? "+$" + e.d : "-$" + Math.abs(e.d))
          : (e.d >= 0 ? "+" + e.d : e.d) + " crest" + (Math.abs(e.d) === 1 ? "" : "s")}</div></div>`).join("") + `</div>`;
  }

  $("purse").innerHTML = html;
  $("purse").querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => spend(b.dataset.buy, +b.dataset.cost)));
  $("purse").querySelectorAll("[data-mq]").forEach(b => b.addEventListener("click", () => claimMoney(b.dataset.mq)));
  $("howMoney").addEventListener("click", () => {
    const earned = S.ledger.filter(e => e.k === "money");
    openSheet(`<div class="sheet-title">Money owed</div>` + (earned.length
      ? `<div class="card">` + earned.slice(0, 20).map(e => `<div class="led"><div class="led-n">${esc(e.n)}</div>
          <div class="led-d ${e.d >= 0 ? "up" : "down"}">${e.d >= 0 ? "+$" + e.d : "-$" + Math.abs(e.d)}</div></div>`).join("") + `</div>`
      : `<div class="tiny">Nothing yet. Claim a money quest below, or finish every job on the chart for $10.</div>`) +
      `<button class="btn btn-ghost btn-full" style="margin-top:12px" onclick="closeSheet()">Done</button>`);
  });
}

function p_lit() { return progress(S, KID.id, WEEK).lit; }

function buyRow(r, cost) {
  const ok = S.crests >= cost;
  return `<button class="buy" data-buy="${r.id}" data-cost="${cost}" ${ok ? "" : "disabled"}>
    <span class="quest-icon">${r.icon}</span><span class="buy-name">${esc(r.name)}</span>
    <span class="cost">${cost} ${CREST_MINI}</span></button>`;
}

function spend(id, cost) {
  const r = [...BONUS_TREATS, ...FAMILY_REWARDS].find(x => x.id === id);
  if (!r || S.crests < cost) return;
  ask({
    title: "Spend " + cost + " crests?",
    body: r.name + ". You'd have " + (S.crests - cost) + " left.",
    action: "Spend them",
    onYes: () => {
      S.crests -= cost;
      ledgerAdd(S, -cost, "Spent on " + r.name, "crest");
      persist();
      haptic(30);
      toast(r.name + " — claim it with a grown-up", true);
      renderPurse();
    },
  });
}

function claimMoney(id) {
  const q = MONEY_QUESTS.find(x => x.id === id);
  const wk = weekOf(S, WEEK);
  if (wk.claimed[id]) {
    ask({
      title: "Take this back off?",
      body: q.name + " — $" + q.amount + " comes back off what you're owed.",
      action: "Take it back",
      onYes: () => {
        delete wk.claimed[id];
        S.money -= q.amount;
        ledgerAdd(S, -q.amount, "Undid " + q.name, "money");
        persist();
        haptic(15);
        renderPurse();
        toast("Taken back off");
      },
    });
    return;
  }

  wk.claimed[id] = 1;
  S.money += q.amount;
  ledgerAdd(S, q.amount, q.name, "money");
  persist();
  haptic(25);
  toast("$" + q.amount + " added", true);
  renderPurse();
}

/* ── share screen ───────────────────────────────────────────── */

function renderShare() {
  const code = encodeCode(S, KID.id, WEEK);
  $("share").innerHTML = `
    <div class="sec">Your code</div>
    <div class="tiny" style="margin-bottom:11px">This is your week, squeezed into one line. Send it to a grown-up whenever they ask.</div>
    <div class="code-out" id="code">${code}</div>
    <div class="row" style="margin-top:11px">
      <button class="btn btn-house btn-full" id="copy">Copy code</button>
      <button class="btn btn-ghost" id="sendit">Send</button>
    </div>

    <div class="sec">A grown-up gave you a code</div>
    <div class="tiny" style="margin-bottom:11px">Paste it here to add or take away crests and dollars.</div>
    <textarea id="decree" placeholder="CQD.0.1.5.abcde.7x"></textarea>
    <button class="btn btn-gold btn-full" style="margin-top:9px" id="applydec">Apply the code</button>

    <div class="sec">Anything else</div>
    <div class="card">
      <div class="spread"><div><div class="led-n">Restore an earlier day</div>
        <div class="tiny">Puts everything back to how it was on a previous day.</div></div>
        <button class="btn btn-sm btn-ghost" id="restore">Restore</button></div>
    </div>`;

  $("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(code); toast("Code copied"); }
    catch (e) { window.getSelection().selectAllChildren($("code")); toast("Copy it from the box above"); }
  });
  $("sendit").addEventListener("click", () => {
    if (navigator.share) navigator.share({ text: kidName() + "'s quest code: " + code }).catch(() => {});
    else toast("Sharing isn't available here — copy the code instead");
  });
  $("applydec").addEventListener("click", applyDecree);
  $("restore").addEventListener("click", restorePrompt);
}

function applyDecree() {
  const raw = $("decree").value;
  if (!raw.trim()) { toast("Paste the code first"); return; }
  let d;
  try { d = decodeDecree(raw); } catch (e) { toast(e.message); return; }
  if (d.kid.id !== KID.id) { toast("That code is for " + nameOfId(d.kid.id) + ", not you"); return; }
  if (S.applied.includes(d.id)) { toast("That code has already been used"); return; }

  rememberApplied(S, d.id);
  if (d.crests) {
    S.crests = Math.max(0, S.crests + d.crests);
    ledgerAdd(S, d.crests, d.crests > 0 ? "A grown-up added crests" : "A grown-up took crests", "crest");
  }
  if (d.money) {
    S.money += d.money;
    ledgerAdd(S, d.money, d.money > 0 ? "A grown-up added money" : "Money paid out", "money");
  }
  persist();
  $("decree").value = "";
  toast("Applied", true);
  renderPurse();
  renderShare();
}

function restorePrompt() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(keyFor(KID.id) + "-snap") || "[]"); } catch (e) {}
  if (!list.length) { toast("There's nothing saved to go back to yet"); return; }

  openSheet(`<div class="sheet-title">Go back to an earlier day</div>
    <div class="tiny" style="margin-bottom:14px">Anything ticked since then is replaced.</div>
    ${list.map((snap, i) => `<button class="btn btn-full" style="margin-bottom:8px" data-snap="${i}">${esc(snap.d)}</button>`).join("")}
    <button class="btn btn-ghost btn-full" style="margin-top:6px" id="ask-no">Cancel</button>`);

  $("sheet-body").querySelectorAll("[data-snap]").forEach(b => b.addEventListener("click", () => {
    const snap = list[Number(b.dataset.snap)];
    try {
      S = Object.assign(blankState(KID.id), JSON.parse(snap.j));
      localStorage.setItem(keyFor(KID.id), JSON.stringify(S));
      closeSheet();
      renderAll();
      toast("Back to " + snap.d, true);
    } catch (e) { toast("That save is unreadable"); }
  }));
  $("ask-no").addEventListener("click", closeSheet);
}

/* ── the settings lock ──────────────────────────────────────── */

function renderLock(msg) {
  padEntry = "";
  $("grown").innerHTML = `
    <div class="lock">
      <div class="lock-icon">🔒</div>
      <div class="lock-title">Settings</div>
      <div class="lock-sub">${msg || "Enter the passcode to change names, chores or rewards."}</div>
      <div class="pips" id="pips">${[0,1,2,3].map(() => `<span class="pip"></span>`).join("")}</div>
      <div class="pad">
        ${[1,2,3,4,5,6,7,8,9].map(n => `<button class="key" data-pad="${n}">${n}</button>`).join("")}
        <span></span>
        <button class="key" data-pad="0">0</button>
        <button class="key key-del" data-pad="del" aria-label="Delete">⌫</button>
      </div>
    </div>`;

  $("grown").querySelectorAll("[data-pad]").forEach(b => b.addEventListener("click", () => {
    const v = b.dataset.pad;
    if (v === "del") padEntry = padEntry.slice(0, -1);
    else if (padEntry.length < 4) padEntry += v;
    haptic(8);
    drawPips();
    if (padEntry.length === 4) setTimeout(tryUnlock, 140);
  }));
  drawPips();
}

function drawPips() {
  const pips = $("pips");
  if (!pips) return;
  [...pips.children].forEach((p, i) => p.classList.toggle("on", i < padEntry.length));
}

function tryUnlock() {
  if (padEntry === passcode()) {
    UNLOCKED = true;
    haptic(30);
    renderGrown();
    return;
  }
  const pips = $("pips");
  if (pips) { pips.classList.add("wrong"); setTimeout(() => pips.classList.remove("wrong"), 420); }
  haptic(70);
  renderLock("That wasn't right. Try again.");
}

/* ── sheet ──────────────────────────────────────────────────── */

function openSheet(html) {
  $("sheet-body").innerHTML = html;
  $("sheet-ov").classList.add("open");
}
function closeSheet() {
  $("sheet-ov").classList.remove("open");
  /* Drop the old contents so nothing stale can be re-triggered. */
  setTimeout(() => { if (!$("sheet-ov").classList.contains("open")) $("sheet-body").innerHTML = ""; }, 240);
}

/* Native confirm() is unreliable in an installed app — browsers suppress
   dialogs in standalone mode and after a few in a row, and a suppressed
   confirm returns false, so the action silently does nothing. Everything
   destructive asks with a sheet instead. */
function ask(o) {
  openSheet(`<div class="sheet-title">${esc(o.title)}</div>
    ${o.body ? `<div class="tiny" style="margin-bottom:16px">${esc(o.body)}</div>` : ""}
    <button class="btn btn-full ${o.danger ? "btn-danger" : "btn-gold"}" id="ask-yes">${esc(o.action || "Yes")}</button>
    <button class="btn btn-ghost btn-full" style="margin-top:8px" id="ask-no">Cancel</button>`);
  $("ask-yes").addEventListener("click", () => { closeSheet(); o.onYes(); });
  $("ask-no").addEventListener("click", closeSheet);
}

/* ── grown-ups screen ───────────────────────────────────────── */

const SECTIONS = [
  { key: "fixed",    title: "Every day, everyone",  hint: "No rotation — all three do these, all seven days." },
  { key: "rotating", title: "Rotating jobs",        hint: "Split across Mon–Wed, Thu–Fri and Sat–Sun. Shifts one child every Monday." },
  { key: "extras",   title: "Weekend extras",       hint: "One day each. Set a child to “sits out” to give them a rest turn." },
  { key: "shared",   title: "All three together",   hint: "Everyone does these on the same day." },
];

function jobSummary(section, job) {
  const target = job.log && job.goal ? " · " + job.goal + " mins a week" : "";
  if (section === "fixed") return "Every day" + target;
  if (section === "rotating")
    return job.mode === "daily"
      ? "Changes daily · " + DAYS.map((d, n) => d + " " + shortName(dailyOwner(job, WEEK, n))).join("  ")
      : BLOCKS.map((b, i) => blockLabel(i) + " " + nameOf(job.base[i])).join(" · ");
  if (section === "extras")
    return KIDS.map((k, i) => nameOf(i) + " " + (job.slots[i] === null || job.slots[i] === undefined ? "sits out" : DAYS[job.slots[i]])).join(" · ");
  return DAY_LONG[job.day];
}
function blockLabel(i) { return ["Mon–Wed", "Thu–Fri", "Sat–Sun"][i]; }

function renderGrown() {
  S.custom = S.custom || {};

  const me = kidIndex(KID.id);

  let html = `<div class="spread" style="margin-bottom:4px">
      <span class="eyebrow">Settings · unlocked</span>
      <button class="btn btn-sm btn-ghost" id="relock">Lock again</button>
    </div>

    <div class="sec">Everyone's names</div>
    <div class="tiny" style="margin-bottom:11px">Put all three brothers in, and every list in the app will say who's
      doing what instead of “Child 2”. Names stay on this phone.</div>
    <div class="card">`;
  KIDS.forEach((k, i) => {
    html += `<div class="row" style="margin-bottom:${i === 2 ? 0 : 9}px">
      <span class="nameslot" data-house="${k.house}">${i === me ? "You" : "#" + (i + 1)}</span>
      <input type="text" data-name-slot="${i}" value="${esc(NAMES[i] || "")}" placeholder="${k.name}" maxlength="20"
        autocomplete="${i === me ? "given-name" : "off"}">
    </div>`;
  });
  html += `</div>

    <div class="sec">Just you</div>
    <div class="card">
      <div class="tiny" style="margin-bottom:6px">Book series for the $5 reading quest</div>
      <input type="text" id="cSeries" value="${esc(kidSeries())}" placeholder="leave empty if none">
    </div>
    <button class="btn btn-gold btn-full" style="margin-top:10px" id="saveWho">Save names</button>

    <div class="sec">Colour and symbol</div>
    <div class="tiny" style="margin-bottom:11px">Changes the whole app and the boss on your shield. Takes effect as you tap.</div>
    <div class="card" id="gPick">${pickerHtml()}</div>`;

  /* the editor */
  for (const sec of SECTIONS) {
    const jobs = PLAN[sec.key];
    html += `<div class="sec">${sec.title}</div>
      <div class="tiny" style="margin-bottom:11px">${sec.hint}</div>`;

    if (!jobs.length) html += `<div class="tiny" style="padding:6px 0 10px;color:var(--faint)">Nothing here yet.</div>`;

    jobs.forEach((job, i) => {
      const l = label(job);
      html += `<div class="edit-row">
        <div class="edit-tap" onclick="editJob('${sec.key}',${i})">
          <span class="quest-icon">${l.icon}</span>
          <span class="edit-main"><span class="edit-name">${esc(l.name)}</span>
            <span class="edit-sub">${esc(jobSummary(sec.key, job))}</span></span>
        </div>
        <div class="edit-tools">
          <button class="tool" onclick="moveJob('${sec.key}',${i},-1)" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
          <button class="tool" onclick="moveJob('${sec.key}',${i},1)" aria-label="Move down" ${i === jobs.length - 1 ? "disabled" : ""}>↓</button>
          <button class="tool" onclick="delJob('${sec.key}',${i})" aria-label="Remove">✕</button>
        </div></div>`;
    });

    html += `<button class="btn btn-full btn-sm" style="margin-top:4px" onclick="editJob('${sec.key}',-1)">＋ Add a job</button>`;
  }

  html += `<div class="sec">Keeping everyone in step</div>
    <div class="card">
      <div class="tiny">Your chore list is stamped <b style="color:var(--gold)">${planHash()}</b>. Every device has to
      match, or the codes can't be read properly. After changing anything, send this to the other phones and paste it in.</div>
      <div class="row" style="margin-top:12px">
        <button class="btn btn-sm btn-house btn-full" onclick="sharePlan()">Copy chore-list code</button>
        <button class="btn btn-sm btn-ghost" onclick="importPlanSheet()">Paste</button>
      </div>
    </div>
    <button class="btn btn-ghost btn-full" style="margin-top:9px" onclick="resetChores()">↺ Put the original chore list back</button>

    <div class="sec">Who has what this week</div>` + rosterHtml(WEEK) + `

    <div class="sec">Ticking rules</div>
    <div class="card"><div class="spread"><div><div class="led-n">Allow catching up</div>
      <div class="tiny">Off, a job can only be ticked on its own day. On, earlier days this week stay open.</div></div>
      <button class="btn btn-sm ${backfillOn() ? "btn-gold" : ""}" id="backfill">${backfillOn() ? "On" : "Off"}</button></div></div>

    <div class="sec">Which week</div>
    <div class="card"><div class="spread">
      <button class="btn btn-sm" id="wPrev">← Earlier</button>
      <div style="text-align:center"><div class="led-n">${prettyWeek(WEEK)}</div>
        <div class="tiny">${WEEK === currentWeek() ? "This week" : "Looking back"}</div></div>
      <button class="btn btn-sm" id="wNext" ${WEEK >= currentWeek() ? "disabled" : ""}>Later →</button>
    </div></div>

    ${document.body.dataset.kid ? "" : `<div class="sec">This isn't me</div>
    <div class="card"><div class="spread"><div><div class="led-n">Pick a different shield</div>
      <div class="tiny">Keeps everything already ticked. Only changes which chart this phone opens.</div></div>
      <button class="btn btn-sm btn-ghost" id="reident">Change</button></div></div>`}

    <div class="sec">Passcode</div>
    <div class="card">
      <div class="tiny" style="margin-bottom:9px">Four digits, needed to open Settings. It unlocks until the app is closed.</div>
      <div class="row">
        <input type="password" id="newPass" inputmode="numeric" maxlength="4" placeholder="New 4-digit code" style="letter-spacing:.3em">
        <button class="btn btn-sm btn-gold" id="savePass">Set</button>
      </div>
      <div class="tiny" style="margin-top:10px;color:var(--dim)">The code this app shipped with is readable by anyone who
        views the page source. Setting your own stores it on this phone instead, where it can't be looked up.</div>
    </div>

    <div class="sec">About</div>
    <div class="card">
      <div class="tiny">Family Quest · version ${APP_VERSION}<br>
      © ${new Date().getFullYear()}. All rights reserved. Not licensed for redistribution.<br><br>
      Everything you enter — names, ticks, crests — stays in this browser on this phone.
      Nothing is uploaded and there is no account.</div>
    </div>

    <div class="sec">Start over</div>
    <div class="card"><div class="spread"><div><div class="led-n">Wipe this child's data</div>
      <div class="tiny">Ticks, crests and dollars, all of it. Can't be undone.</div></div>
      <button class="btn btn-sm btn-ghost" id="wipe" style="color:var(--neg)">Wipe</button></div></div>`;

  $("grown").innerHTML = html;

  wirePicker($("gPick"), () => { renderChart(); renderPurse(); });
  $("relock").addEventListener("click", () => {
    UNLOCKED = false;
    renderLock();
    toast("Settings locked");
  });
  $("savePass").addEventListener("click", () => {
    const v = $("newPass").value.trim();
    if (!/^\d{4}$/.test(v)) { toast("The passcode has to be four digits"); return; }
    ask({
      title: "Change the passcode?",
      body: "You'll need " + v + " to open Settings from now on. Write it down somewhere — there's no way to recover it.",
      action: "Set it to " + v,
      onYes: () => {
        if (!setPasscode(v)) { toast("Couldn't save — this phone's storage is full"); return; }
        $("newPass").value = "";
        toast("Passcode changed", true);
      },
    });
  });
  $("saveWho").addEventListener("click", () => {
    $("grown").querySelectorAll("[data-name-slot]").forEach(inp => {
      NAMES[Number(inp.dataset.nameSlot)] = inp.value.trim().slice(0, 20);
    });
    saveNames();
    S.custom.series = $("cSeries").value.trim();
    persist();
    toast(anyNamesSet() ? "Saved" : "Saved — using the numbered names", true);
    renderAll();
  });
  const ri = $("grown").querySelector("#reident");
  if (ri) ri.addEventListener("click", () => ask({
    title: "Pick a different shield?",
    body: "Nothing already ticked is lost. This only changes which chart this phone opens.",
    action: "Pick again",
    onYes: () => {
      try { localStorage.removeItem(WHOAMI); } catch (e) {}
      KID = null;
      renderGate();
      go("chart");
    },
  }));
  $("backfill").addEventListener("click", () => {
    S.prefs = S.prefs || {};
    S.prefs.backfill = !backfillOn();
    persist();
    renderAll();
    toast(backfillOn() ? "Earlier days in this week can be ticked" : "Only today can be ticked");
  });
  $("wPrev").addEventListener("click", () => { WEEK--; VIEWING_PAST = true; renderAll(); });
  $("wNext").addEventListener("click", () => {
    if (WEEK < currentWeek()) { WEEK++; VIEWING_PAST = WEEK !== currentWeek(); renderAll(); }
  });
  $("wipe").addEventListener("click", () => ask({
    title: "Wipe " + kidName() + "'s data?",
    body: "Every tick, crest and dollar goes. This can't be undone.",
    action: "Wipe it all",
    danger: true,
    onYes: () => {
      S = blankState(KID.id);
      persist();
      WEEK = currentWeek();
      renderAll();
      toast("Wiped");
    },
  }));
}

/* Roster tables, shared by the editor. Daily jobs list seven owners. */
function rosterHtml(week) {
  let out = "";
  for (const r of rosterFor(week)) {
    out += `<div class="card" style="margin-bottom:8px"><div class="led-n" style="margin-bottom:9px">${esc(label(r.job).icon + " " + label(r.job).name)}</div>`;
    if (r.daily) {
      out += `<div class="daygrid">` + r.days.map(d =>
        `<div class="daycell"><span class="dc-day">${d.label}</span>
         <span class="dc-kid hn" data-house="${d.kid.house}">${esc(shortName(kidIndex(d.kid.id)))}</span></div>`).join("") + `</div>
        <div class="tiny" style="margin-top:9px">Changes every day, and shifts again on Monday.</div>`;
    } else {
      out += `<table class="rota">` + `<tr>` + r.blocks.map(b => `<th>${b.label}</th>`).join("") + `</tr><tr>` +
        r.blocks.map(b => `<td><span class="hn" data-house="${b.kid.house}">${esc(nameOfId(b.kid.id))}</span></td>`).join("") + `</tr></table>`;
    }
    out += `</div>`;
  }
  return out;
}

/* ── editing a job ──────────────────────────────────────────── */

function editJob(section, i) {
  const isNew = i < 0;
  const job = isNew ? newJobFor(section) : PLAN[section][i];
  const dayOpts = (sel, allowSkip) =>
    (allowSkip ? `<option value="">— sits out —</option>` : "") +
    DAYS.map((d, n) => `<option value="${n}" ${n === sel ? "selected" : ""}>${DAY_LONG[n]}</option>`).join("");

  let extra = "";
  if (section === "rotating") {
    const daily = job.mode === "daily";
    extra = `<div class="tiny" style="margin:14px 0 6px">How it rotates</div>
      <select class="sel" id="j-mode" onchange="editJobMode('${section}',${i},this.value)">
        <option value="daily" ${daily ? "selected" : ""}>A different child every day</option>
        <option value="block" ${daily ? "" : "selected"}>One child for Mon–Wed, Thu–Fri, Sat–Sun</option>
      </select>
      <div id="j-mode-body">` +
      (daily
        ? `<div class="tiny" style="margin:14px 0 6px">Who has it on Monday this week</div>
           <select class="sel" id="j-start">${KIDS.map((k, ki) =>
             `<option value="${ki}" ${ki === (job.start || 0) ? "selected" : ""}>${k.name}</option>`).join("")}</select>
           <div class="tiny" style="margin-top:8px">Then it walks on one child each day, and again every Monday.</div>`
        : `<div class="tiny" style="margin:14px 0 6px">Who has each block this week</div>` +
          BLOCKS.map((b, n) => `<div class="row" style="margin-bottom:7px">
            <span class="tiny" style="width:74px;flex:0 0 auto">${blockLabel(n)}</span>
            <select class="sel" id="jb-${n}">${KIDS.map((k, ki) =>
              `<option value="${ki}" ${ki === job.base[n] ? "selected" : ""}>${k.name}</option>`).join("")}</select>
          </div>`).join("")) + `</div>`;
  } else if (section === "extras") {
    extra = `<div class="tiny" style="margin:14px 0 6px">Which day each child gets, this week</div>` +
      KIDS.map((k, ki) => `<div class="row" style="margin-bottom:7px">
        <span class="tiny" style="width:74px;flex:0 0 auto">${k.name}</span>
        <select class="sel" id="js-${ki}">${dayOpts(job.slots[ki], true)}</select>
      </div>`).join("");
  } else if (section === "shared") {
    extra = `<div class="tiny" style="margin:14px 0 6px">Which day</div>
      <select class="sel" id="jd">${dayOpts(job.day, false)}</select>`;
  }

  openSheet(`<div class="sheet-title">${isNew ? "Add a job" : "Edit job"}</div>
    <div class="row" style="margin-bottom:9px">
      <input type="text" id="j-icon" value="${esc(job.icon)}" style="width:64px;text-align:center" aria-label="Emoji">
      <input type="text" id="j-name" value="${esc(job.name)}" placeholder="What is it?" aria-label="Job name">
    </div>
    ${extra}
    <div class="tiny" style="margin:14px 0 6px">Weekly minutes target</div>
    <div class="row">
      <input type="number" id="j-goal" min="0" max="1000" step="5" value="${job.log ? (job.goal || 0) : ""}"
        placeholder="none" style="width:96px;text-align:center">
      <span class="tiny">Leave empty for a plain tick. Any number turns it into a minutes box, like reading.</span>
    </div>
    <button class="btn btn-gold btn-full" style="margin-top:14px" onclick="saveJob('${section}',${i})">Save</button>
    <button class="btn btn-ghost btn-full" style="margin-top:8px" onclick="closeSheet()">Cancel</button>`);
  setTimeout(() => { const n = $("j-name"); if (n && isNew) n.focus(); }, 60);
}

/* Flipping the switch rebuilds the sheet without losing the name. */
function editJobMode(section, i, mode) {
  const name = $("j-name").value, icon = $("j-icon").value;
  const job = i < 0 ? newJobFor(section) : Object.assign({}, PLAN[section][i]);
  job.name = name; job.icon = icon; job.mode = mode;
  if (mode === "daily" && !Number.isInteger(job.start)) job.start = 0;
  if (mode === "block" && !Array.isArray(job.base)) job.base = [0, 1, 2];
  if (i < 0) { PENDING = job; editJobFrom(section, i, job); }
  else { PLAN[section][i] = job; savePlan(); editJob(section, i); }
}
let PENDING = null;
function editJobFrom(section, i, job) { PENDING = job; editJob(section, i); }

function newJobFor(section) {
  if (PENDING) { const p = PENDING; PENDING = null; return p; }
  const base = { id: "j" + Date.now().toString(36), icon: "⭐", name: "" };
  if (section === "rotating") { base.mode = "daily"; base.start = 0; }
  if (section === "extras") base.slots = [5, 6, null];
  if (section === "shared") base.day = 6;
  return base;
}

function saveJob(section, i) {
  const name = $("j-name").value.trim();
  if (!name) { toast("Give it a name"); return; }
  const isNew = i < 0;
  const job = isNew ? newJobFor(section) : Object.assign({}, PLAN[section][i]);
  job.name = name;
  job.icon = $("j-icon").value.trim() || "⭐";

  const goal = Number($("j-goal").value);
  if (goal > 0) { job.log = "minutes"; job.goal = Math.round(goal); }
  else { delete job.log; delete job.goal; }

  if (section === "rotating") {
    job.mode = $("j-mode").value;
    if (job.mode === "daily") {
      job.start = Number($("j-start").value);
      delete job.base;
    } else {
      job.base = BLOCKS.map((b, n) => Number($("jb-" + n).value));
      if (new Set(job.base).size !== 3) { toast("Give each block a different child"); return; }
      delete job.start;
    }
  } else if (section === "extras") {
    job.slots = KIDS.map((k, ki) => { const v = $("js-" + ki).value; return v === "" ? null : Number(v); });
  } else if (section === "shared") {
    job.day = Number($("jd").value);
  }

  if (isNew) PLAN[section].push(job); else PLAN[section][i] = job;
  savePlan();

  /* Wording overrides are keyed by job id, and the job now carries its own
     wording, so drop any stale override for it. */
  if (S.custom && S.custom.jobs) delete S.custom.jobs[job.id];
  persist();

  closeSheet();
  renderAll();
  toast("Saved", true);
}

function moveJob(section, i, dir) {
  const a = PLAN[section], j = i + dir;
  if (j < 0 || j >= a.length) return;
  const t = a[i]; a[i] = a[j]; a[j] = t;
  savePlan(); haptic(10); renderGrown();
}

function delJob(section, i) {
  const job = PLAN[section][i];
  ask({
    title: "Remove this job?",
    body: job.name + ". Ticks already made against it stay in the data but stop showing.",
    action: "Remove it",
    danger: true,
    onYes: () => {
      PLAN[section].splice(i, 1);
      savePlan();
      renderAll();
      toast("Removed");
    },
  });
}

function resetChores() {
  ask({
    title: "Restore the original chore list?",
    body: "Every change you've made to the jobs goes back to how it shipped. Ticks and crests are not touched.",
    action: "Restore it",
    onYes: () => { resetPlan(); renderAll(); toast("Chore list reset", true); },
  });
}

/* ── keeping devices in step ────────────────────────────────── */

async function sharePlan() {
  const code = encodePlan();
  try { await navigator.clipboard.writeText(code); toast("Chore-list code copied", true); }
  catch (e) {
    openSheet(`<div class="sheet-title">Chore-list code</div>
      <div class="tiny" style="margin-bottom:9px">Copy this and paste it into the other phones.</div>
      <div class="code-out">${esc(code)}</div>
      <button class="btn btn-ghost btn-full" style="margin-top:12px" onclick="closeSheet()">Done</button>`);
  }
}

function importPlanSheet() {
  openSheet(`<div class="sheet-title">Paste a chore-list code</div>
    <div class="tiny" style="margin-bottom:9px">This replaces the chore list on this phone. Ticks and crests are kept.</div>
    <textarea id="planIn" placeholder="CQP..."></textarea>
    <button class="btn btn-gold btn-full" style="margin-top:12px" onclick="applyPlan()">Use this list</button>
    <button class="btn btn-ghost btn-full" style="margin-top:8px" onclick="closeSheet()">Cancel</button>`);
}

function applyPlan() {
  let p;
  try { p = decodePlan($("planIn").value); } catch (e) { toast(e.message); return; }
  const incoming = p.__names;
  delete p.__names;
  PLAN = p;
  savePlan();

  /* A code from a phone that has everyone's names saves retyping them. */
  if (incoming && incoming.some(n => n && n.trim())) {
    NAMES = incoming.map(n => String(n || "").slice(0, 20));
    saveNames();
  }
  closeSheet();
  renderAll();
  toast(incoming && incoming.some(n => n && n.trim())
    ? "Chore list and names updated" : "Chore list updated — stamp " + planHash(), true);
}

/* ── chrome ─────────────────────────────────────────────────── */

function renderTop() {
  $("topname").textContent = kidName() + "'s quest";
  $("topweek").textContent = "Week of " + prettyWeek(WEEK) + (WEEK === currentWeek() ? "" : " · past week");
}

function renderAll() {
  applyHouse();
  renderTop(); renderChart(); renderPurse(); renderShare();
  if (UNLOCKED) renderGrown(); else renderLock();
}

function go(name) {
  if (name === "grown" && !UNLOCKED) renderLock();
  SCREEN = name;
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === name));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.go === name));
  window.scrollTo(0, 0);
  if (name === "share") renderShare();
}

let toastT = null;
function toast(msg, gold) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show" + (gold ? " gold" : "");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2800);
}

function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("confetti");
  const cols = ["#e3b23c", "#c8404f", "#4183d6", "#2fa077", "#f4ead4"];
  let h = "";
  for (let i = 0; i < 46; i++)
    h += `<i class="cf" style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-duration:${1.5 + Math.random() * 1.3}s;animation-delay:${Math.random() * .45}s"></i>`;
  c.innerHTML = h;
  setTimeout(() => c.innerHTML = "", 3300);
}

/* Colour swatches and emblem tiles, shared by first run and Grown-ups. */
function pickerHtml() {
  return `<div class="tiny" style="margin-bottom:7px">Your colour</div>
    <div class="swatches">${HOUSE_COLOURS.map(c =>
      `<button class="swatch${c.id === houseId() ? " on" : ""}" data-colour="${c.id}"
        style="--sw:${c.hex}" title="${c.name}" aria-label="${c.name}"></button>`).join("")}</div>
    <div class="tiny" style="margin:14px 0 7px">Your symbol</div>
    <div class="emblems">${EMBLEMS.map(e =>
      `<button class="emblem${e === emblem() ? " on" : ""}" data-emblem="${e}">${e}</button>`).join("")}</div>
    <div class="row" style="margin-top:9px">
      <span class="tiny" style="flex:0 0 auto">Or your own</span>
      <input type="text" id="ownEmblem" maxlength="4" value="${esc(emblem())}" style="width:70px;text-align:center">
    </div>`;
}

/* Wire a picker up wherever it was just drawn. Live preview, so a tap
   recolours the whole app straight away. */
function wirePicker(root, after) {
  root.querySelectorAll("[data-colour]").forEach(b => b.addEventListener("click", () => {
    S.custom = S.custom || {};
    S.custom.colour = b.dataset.colour;
    persist();
    haptic(10);
    applyHouse();
    root.querySelectorAll("[data-colour]").forEach(x => x.classList.toggle("on", x === b));
    if (after) after();
  }));
  root.querySelectorAll("[data-emblem]").forEach(b => b.addEventListener("click", () => {
    S.custom = S.custom || {};
    S.custom.emblem = b.dataset.emblem;
    persist();
    haptic(10);
    applyHouse();
    const own = root.querySelector("#ownEmblem");
    if (own) own.value = b.dataset.emblem;
    root.querySelectorAll("[data-emblem]").forEach(x => x.classList.toggle("on", x === b));
    if (after) after();
  }));
  const own = root.querySelector("#ownEmblem");
  if (own) own.addEventListener("change", () => {
    const v = own.value.trim();
    if (!v) { own.value = emblem(); return; }
    S.custom = S.custom || {};
    S.custom.emblem = v;
    persist();
    applyHouse();
    root.querySelectorAll("[data-emblem]").forEach(x => x.classList.toggle("on", x.dataset.emblem === v));
    if (after) after();
  });
}

/* ── first run ──────────────────────────────────────────────── */

/* Nobody has claimed this phone yet. */
function renderGate() {
  document.querySelector(".tabbar").style.display = "none";
  document.getElementById("topweek").textContent = "";
  document.getElementById("topname").textContent = "Family Quest";
  $("chart").innerHTML = `
    <div class="sec">Whose phone is this?</div>
    <div class="tiny" style="margin-bottom:14px">Pick a shield. You only do this once — the app remembers, and you can put your real name in next.</div>
    <div class="doors">
      ${KIDS.map(k => `<button class="door" data-house="${k.house}" data-pick="${k.id}" style="width:100%">
        <svg style="width:30px;height:36px" viewBox="0 0 240 292" aria-hidden="true">
          <path d="${SHIELD_PATH}" fill="${HOUSE_COLOURS.find(c => c.id === k.house).hex}" stroke="var(--gold)" stroke-width="14"/>
          <text x="120" y="150" text-anchor="middle" dominant-baseline="central" font-size="112">${DEFAULT_EMBLEM[k.id]}</text></svg>
        <div><div class="door-name">${k.name}</div><div class="door-sub">Pick your own colour next</div></div>
        <svg class="arrow" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>
      </button>`).join("")}
    </div>
    <div class="sec">Not a child?</div>
    <div class="card"><div class="spread"><div><div class="led-n">Open the Quest Hall</div>
      <div class="tiny">The grown-ups' view of all three charts.</div></div>
      <a class="btn btn-sm btn-gold" href="parent.html" style="text-decoration:none">Open</a></div></div>`;

  $("chart").querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => {
    try { localStorage.setItem(WHOAMI, b.dataset.pick); } catch (e) {}
    KID = KIDS.find(k => k.id === b.dataset.pick);
    start();
  }));
}

/* Claimed, but still going by "Child 2". */
function renderWelcome() {
  document.querySelector(".tabbar").style.display = "none";
  $("chart").innerHTML = `
    <div class="sec">What should we call you?</div>
    <div class="tiny" style="margin-bottom:14px">This is only stored on this phone. You can change it any time under Grown-ups.</div>
    <div class="card">
      <div class="tiny" style="margin-bottom:6px">Your name</div>
      <input type="text" id="wName" placeholder="${KID.name}" autocomplete="given-name">
      <div class="tiny" style="margin:14px 0 6px">A book series you're reading (you can leave this empty)</div>
      <input type="text" id="wSeries" placeholder="e.g. the series you're reading">
    </div>

    <div class="sec">Your brothers</div>
    <div class="tiny" style="margin-bottom:11px">Add them and the app will tell you who has which job each day. You can do this later instead.</div>
    <div class="card">${KIDS.map((k, i) => i === kidIndex(KID.id) ? "" :
      `<div class="row" style="margin-bottom:9px">
        <span class="nameslot" data-house="${k.house}">#${i + 1}</span>
        <input type="text" data-name-slot="${i}" value="${esc(NAMES[i] || "")}" placeholder="${k.name}" maxlength="20">
      </div>`).join("")}</div>
    <div class="card" style="margin-top:10px" id="wPick">${pickerHtml()}</div>
    <button class="btn btn-gold btn-full" style="margin-top:12px" id="wGo">That's me</button>
    <button class="btn btn-ghost btn-full" style="margin-top:9px" id="wSkip">Skip for now</button>`;

  const finish = () => {
    const n = $("wName").value.trim();
    const s = $("wSeries").value.trim();
    $("chart").querySelectorAll("[data-name-slot]").forEach(inp => {
      NAMES[Number(inp.dataset.nameSlot)] = inp.value.trim().slice(0, 20);
    });
    S.custom = S.custom || {};
    setOwnName(n);
    saveNames();
    if (s) S.custom.series = s;
    S.custom.named = 1;
    persist();
    run();
  };
  wirePicker($("wPick"));
  $("wGo").addEventListener("click", finish);
  $("wSkip").addEventListener("click", () => {
    S.custom = S.custom || {}; S.custom.named = 1; persist(); run();
  });
  $("wName").focus();
}

/* ── boot ───────────────────────────────────────────────────── */

function start() {
  S = loadState(KID.id);
  applyHouse();
  if (!S.custom || !S.custom.named) renderWelcome();
  else run();
}

function run() {
  document.querySelector(".tabbar").style.display = "";
  renderAll();
  go("chart");
}

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => go(t.dataset.go)));

KID = resolveKid();
if (KID) start();
else renderGate();

/* The week turns over at midnight on Monday. If the app was left open, catch up. */
/* If the app is left open across midnight — or the phone sleeps for a
   fortnight — move to the current week. Only jump forward, and never yank
   the view out from under a grown-up who has deliberately gone back. */
setInterval(() => {
  if (!KID || VIEWING_PAST) return;
  const w = currentWeek();
  if (w > WEEK) { WEEK = w; renderAll(); toast("A new week has started"); }
}, 60000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
