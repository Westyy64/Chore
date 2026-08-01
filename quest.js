"use strict";
/*! FAMILY QUEST — © 2026. All rights reserved.
 *  Personal family chore app. Not licensed for redistribution.
 *  Shared engine: rotation, storage, sealing, sync codes.
 */
/* ═══════════════════════════════════════════════════════════════
   FAMILY QUEST — shared engine
   Used by every child page and by the parent hall.

   Rotation model, straight from the paper charts:
     · 3 fixed daily jobs everyone does, every day
     · 3 rotating daily jobs, split across Mon–Wed / Thu–Fri / Sat–Sun
     · 3 weekend extras, one of which each child sits out each week
     · 2 shared Sunday jobs all three do together
   Everything shifts one child to the right each week.
   ═══════════════════════════════════════════════════════════════ */

const SCHEMA = 1;

/* Monday of the first paper chart. All rotation is measured from here. */
const ANCHOR = "2026-07-13";

const KIDS = [
  { id: "child1", name: "Child 1", house: "crimson", series: "" },
  { id: "child2", name: "Child 2", house: "azure",   series: "" },
  { id: "child3", name: "Child 3", house: "emerald", series: "" },
];

/* House colours a child can pick from, and the emblems for the shield boss.
   Both are stored per device in S.custom, so each phone keeps its own. */
const HOUSE_COLOURS = [
  { id: "crimson", name: "Crimson", hex: "#c8404f" },
  { id: "azure",   name: "Azure",   hex: "#4183d6" },
  { id: "emerald", name: "Emerald", hex: "#2fa077" },
  { id: "violet",  name: "Violet",  hex: "#8b5cf6" },
  { id: "amber",   name: "Amber",   hex: "#e08a2e" },
  { id: "rose",    name: "Rose",    hex: "#e0577f" },
  { id: "teal",    name: "Teal",    hex: "#2aa5b8" },
  { id: "gold",    name: "Gold",    hex: "#d9a520" },
];

const EMBLEMS = ["🦁","🐉","🦅","🐺","🦊","🐻","⚔️","🏹","⚡","🔥","🌙","⭐","🍀","🛡️","👑","🌊"];

const DEFAULT_EMBLEM = { child1: "🦁", child2: "🐉", child3: "🦅" };

/* ── who everyone is ─────────────────────────────────────────
   The three slots ship as Child 1/2/3 so no real name is in any file.
   Once installed, a grown-up types everyone's actual names in, and every
   roster on that device reads from here — so a child looking at Tuesday
   sees their brother's name, not a slot number.

   Stored under one key shared by all four pages on the device. Names are
   deliberately kept out of planHash(): renaming somebody must never make
   two phones look out of step, because it doesn't change any job. */

const NAMES_KEY = "quest-names-v1";
let NAMES = loadNames();

function loadNames() {
  try {
    const raw = JSON.parse(localStorage.getItem(NAMES_KEY));
    if (Array.isArray(raw) && raw.length === 3) return raw.map(n => String(n || "").slice(0, 20));
  } catch (e) {}
  return ["", "", ""];
}
function saveNames() {
  try { localStorage.setItem(NAMES_KEY, JSON.stringify(NAMES)); return true; } catch (e) { return false; }
}

/* The name to show for slot i — what was typed, or the shipped placeholder. */
function nameOf(i) {
  return (NAMES[i] && NAMES[i].trim()) || KIDS[i].name;
}
function nameOfId(id) {
  return nameOf(kidIndex(id));
}
/* A compact form for the seven-across daily grid. Cutting a name mid-word
   reads worse than shrinking the type, so the full first name is kept and
   the CSS scales it down; only something very long gets truncated. */
function shortName(i) {
  const n = nameOf(i);
  if (!(NAMES[i] && NAMES[i].trim())) return "#" + (i + 1);
  const first = n.trim().split(/\s+/)[0];
  return first.length > 9 ? first.slice(0, 8) + "…" : first;
}
function anyNamesSet() {
  return NAMES.some(n => n && n.trim());
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/* The three day-blocks the rotating dailies are split across. */
const BLOCKS = [[0, 1, 2], [3, 4], [5, 6]];

/* ── the plan ────────────────────────────────────────────────
   The job list itself is editable. What ships here is the default,
   taken straight off the paper charts; a grown-up can change any of
   it in the editor, and the result is stored as PLAN.

   Because the sync codes are just a row of bits in plan order, every
   device has to agree on the plan. Each plan therefore has a short
   fingerprint that travels with the code, and the Hall says so when
   two devices disagree.
   ─────────────────────────────────────────────────────────── */

const DEFAULT_PLAN = {
  /* everyone, every day */
  fixed: [
    { id: "tidy",  icon: "🧸", name: "Tidy your space & pick up your things" },
    { id: "weeds", icon: "🌿", name: "Outside tidy: pull 3 weeds" },
    { id: "homework", icon: "✏️", name: "Homework" },
    { id: "read", icon: "📚", name: "Reading", log: "minutes", goal: 60 },
  ],
  /* Two ways a job can rotate.
       mode "daily" — a different child every single day. `start` is who has
                      the Monday of week 0; it walks on a day at a time.
       mode "block" — one child holds Mon–Wed, another Thu–Fri, another
                      Sat–Sun. `base[b]` is who holds block b in week 0.
     Either way the whole thing also shifts one child every Monday. */
  rotating: [
    { id: "dogbowl", icon: "🐕", name: "Fill the dog's food and water bowl", mode: "daily", start: 0 },
    { id: "rocks",   icon: "🪨", name: "Clear rocks off the path", mode: "daily", start: 1 },
    { id: "bedtime", icon: "🔒", name: "Bedtime check: blinds shut, doors locked", mode: "block", base: [2, 1, 0] },
  ],
  /* slots[i] = the day child i draws in week 0. null means they sit it out. */
  extras: [
    { id: "toys",       icon: "🧸", name: "Tidy the backyard toys",         slots: [4, 6, 5] },
    { id: "bathroom",   icon: "🪞", name: "Wipe the bathroom sink & mirror", slots: [5, null, 6] },
    { id: "dishwasher", icon: "🍽️", name: "Empty the dishwasher",           slots: [null, 6, 5] },
  ],
  /* all three, same day */
  shared: [
    { id: "dogpoo",  icon: "💩", name: "Pick up the dog poo", day: 6 },
    { id: "pigcage", icon: "🐖", name: "Clean the pig's cage", day: 6 },
  ],
};

const PLAN_KEY = "quest-plan-v1";
let PLAN = loadPlan();

function loadPlan() {
  try {
    const raw = JSON.parse(localStorage.getItem(PLAN_KEY));
    if (raw && raw.fixed && raw.rotating && raw.extras && raw.shared) return raw;
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_PLAN));
}
function savePlan() {
  try { localStorage.setItem(PLAN_KEY, JSON.stringify(PLAN)); return true; } catch (e) { return false; }
}
function resetPlan() {
  PLAN = JSON.parse(JSON.stringify(DEFAULT_PLAN));
  savePlan();
}

/* A short fingerprint of the plan. Anything that changes which jobs exist,
   or who does them when, changes this. */
function planHash() {
  const canon = JSON.stringify([
    PLAN.fixed.map(j => j.id),
    PLAN.rotating.map(j => [j.id, j.mode || "block", j.mode === "daily" ? j.start : j.base]),
    PLAN.extras.map(j => [j.id, j.slots]),
    PLAN.shared.map(j => [j.id, j.day]),
  ]);
  let h = 5381;
  for (let i = 0; i < canon.length; i++) h = ((h * 33) ^ canon.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 4);
}

/* Every job in the plan, whatever section it's in. */
function allJobs() {
  return [...PLAN.fixed, ...PLAN.rotating, ...PLAN.extras, ...PLAN.shared];
}

const BONUS_TREATS = [
  { id: "dessert",  icon: "🍪", name: "Choose dessert" },
  { id: "gamenight", icon: "📱", name: "Choose family game night" },
  { id: "movie",    icon: "🎬", name: "Pick the family movie at home" },
  { id: "latenight", icon: "🌙", name: "Stay up 30 minutes later" },
];

const FAMILY_REWARDS = [
  { id: "cinema",  icon: "🎬", name: "Family movie at the cinema" },
  { id: "dinner",  icon: "🍕", name: "Choose family dinner" },
  { id: "arcade",  icon: "🕹️", name: "Family arcade" },
  { id: "airport", icon: "✈️", name: "Trip to the airport" },
];

const TREAT_COST = 2;
const REWARD_COST = 4;

/* A week seals at 90% of that child's assigned jobs — but 90% of ~33 jobs
   leaves only 3 spare, and a single busy Sunday can be 7 or 9 of them. So a
   week also seals on six of the seven day-plates being lit: one whole day
   off is forgiven, a scattering of missed jobs is not. Whichever comes
   first wins. */
const SEAL_AT = 0.9;
const SEAL_PLATES = 6;

const MONEY_QUESTS = [
  { id: "series",  amount: 5,  name: "Read a whole book and tell a grown-up about it", perKid: true },
  { id: "bigbook", amount: 10, name: "Finish a big book (100+ pages)" },
  { id: "summary", amount: 5,  name: "Write a short summary of a book you read" },
  { id: "allweek", amount: 10, name: "Complete every job on the chart", auto: true },
];

/* ── dates ───────────────────────────────────────────────────── */

function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const shift = (x.getDay() + 6) % 7;          // Sunday is 0 in JS; we want Monday first
  x.setDate(x.getDate() - shift);
  return x;
}
function ymd(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function parseYmd(s) {
  const p = s.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function weekIndexOf(mondayStr) {
  return Math.round((parseYmd(mondayStr) - parseYmd(ANCHOR)) / 604800000);
}
function mondayForWeek(w) {
  const d = parseYmd(ANCHOR);
  d.setDate(d.getDate() + w * 7);
  return ymd(d);
}
function currentWeek() {
  return weekIndexOf(ymd(mondayOf(new Date())));
}
function todayIndex() {
  return (new Date().getDay() + 6) % 7;
}
function prettyWeek(w) {
  const d = parseYmd(mondayForWeek(w));
  const e = new Date(d); e.setDate(e.getDate() + 6);
  const f = x => x.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return f(d) + " – " + f(e);
}

/* ── the rotation ────────────────────────────────────────────── */

function kidIndex(kidId) {
  return KIDS.findIndex(k => k.id === kidId);
}

/* Every job this child is on the hook for in a given week.
   Order is deterministic — the sync code depends on it. */
function assignments(kidId, week) {
  const i = kidIndex(kidId);
  const out = [];

  for (const job of PLAN.fixed)
    for (let d = 0; d < 7; d++)
      out.push({ key: job.id + ":" + d, job, day: d, kind: "daily" });

  for (const job of PLAN.rotating) {
    if (job.mode === "daily") {
      for (let d = 0; d < 7; d++)
        if (dailyOwner(job, week, d) === i)
          out.push({ key: job.id + ":" + d, job, day: d, kind: "rotating" });
    } else {
      BLOCKS.forEach((block, b) => {
        if ((job.base[b] + week) % 3 !== i) return;
        for (const d of block) out.push({ key: job.id + ":" + d, job, day: d, kind: "rotating" });
      });
    }
  }

  for (const job of PLAN.extras) {
    const day = job.slots[(i + week) % 3];
    if (day === null || day === undefined) continue;   // this child's turn to sit out
    out.push({ key: job.id + ":" + day, job, day, kind: "extra" });
  }

  for (const job of PLAN.shared)
    out.push({ key: job.id + ":" + job.day, job, day: job.day, kind: "shared" });

  out.sort((a, b) => a.day - b.day || a.key.localeCompare(b.key));
  return out;
}

/* Which extra is this child skipping this week? Worth saying out loud. */
function restingExtra(kidId, week) {
  const i = kidIndex(kidId);
  return PLAN.extras.find(job => job.slots[(i + week) % 3] === null) || null;
}

/* Which child owns a daily-rotating job on a given day. */
function dailyOwner(job, week, day) {
  return (job.start + day + week) % 3;
}

/* Who has each rotating job, for the roster tables. Daily jobs report seven
   owners, block jobs report three. */
function rosterFor(week) {
  return PLAN.rotating.map(job => job.mode === "daily"
    ? { job, daily: true, days: DAYS.map((label, d) => ({ label, kid: KIDS[dailyOwner(job, week, d)] })) }
    : {
        job, daily: false,
        blocks: BLOCKS.map((block, b) => ({
          label: b === 0 ? "Mon–Wed" : b === 1 ? "Thu–Fri" : "Sat–Sun",
          kid: KIDS[(job.base[b] + week) % 3],
        })),
      });
}

/* ── logged values ───────────────────────────────────────────
   Some jobs record a number as well as a tick — reading is minutes, with a
   weekly target rather than a daily one. Values live in wk.log, keyed the
   same way as ticks, so a deleted job's numbers are simply ignored. */

function loggedJobs() {
  return allJobs().filter(j => j.log);
}

function logTotal(state, week, jobId) {
  const wk = state.weeks[week];
  if (!wk || !wk.log) return 0;
  let n = 0;
  for (const k in wk.log) if (k.slice(0, k.indexOf(":")) === jobId) n += Number(wk.log[k]) || 0;
  return n;
}

function logFor(state, week, key) {
  const wk = state.weeks[week];
  return (wk && wk.log && Number(wk.log[key])) || 0;
}

/* Returns the minutes actually stored, after clamping. */
function setLog(state, week, key, value) {
  const wk = weekOf(state, week);
  wk.log = wk.log || {};
  const n = Math.max(0, Math.min(600, Math.round(Number(value) || 0)));
  if (n === 0) { delete wk.log[key]; delete wk.ticks[key]; }
  else { wk.log[key] = n; wk.ticks[key] = 1; }   // logging time is the tick
  return n;
}

/* Is this particular job-day satisfied?

   For a job with a weekly target, hitting the target settles the whole week:
   60 minutes of reading done across three evenings shouldn't leave four days
   looking missed. Otherwise it's just the tick. */
function isDone(state, week, a) {
  const wk = state.weeks[week];
  if (!wk) return false;
  if (a.job.log && a.job.goal && logTotal(state, week, a.job.id) >= a.job.goal) return true;
  return !!wk.ticks[a.key];
}

/* ── what's tickable ─────────────────────────────────────────
   A job can only be ticked on its own day. Future days are always shut;
   earlier days in this week are shut too unless a grown-up has turned on
   catching up. Past weeks are read-only. */

function dayState(week, day, allowBackfill) {
  if (week !== currentWeek()) return "closed";
  const t = todayIndex();
  if (day > t) return "future";
  if (day < t) return allowBackfill ? "open" : "missed";
  return "open";
}

/* ── store ───────────────────────────────────────────────────── */

function blankState(kidId) {
  return { v: SCHEMA, kid: kidId, weeks: {}, crests: 0, money: 0, ledger: [], applied: [] };
}
function blankWeek() {
  return { ticks: {}, log: {}, sealed: false, claimed: {} };
}
function keyFor(kidId) { return "quest-" + kidId + "-v1"; }

function loadState(kidId) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor(kidId)));
    if (raw && raw.v === SCHEMA) return Object.assign(blankState(kidId), raw);
  } catch (e) { /* corrupt or empty — start clean */ }
  return blankState(kidId);
}

/* Three dated snapshots, so a bad week or a mis-tap is always recoverable. */
function snapshot(kidId) {
  try {
    const cur = localStorage.getItem(keyFor(kidId)) || "";
    if (cur.length < 120) return;
    const snapKey = keyFor(kidId) + "-snap";
    const list = JSON.parse(localStorage.getItem(snapKey) || "[]");
    const stamp = ymd(new Date());
    if (list.length && list[list.length - 1].d === stamp) return;
    list.push({ d: stamp, j: cur });
    while (list.length > 3) list.shift();
    localStorage.setItem(snapKey, JSON.stringify(list));
  } catch (e) { /* storage full — the save below will report it */ }
}

function saveState(state) {
  snapshot(state.kid);
  try {
    localStorage.setItem(keyFor(state.kid), JSON.stringify(state));
    return true;
  } catch (e) { return false; }
}

function weekOf(state, w) {
  if (!state.weeks[w]) state.weeks[w] = blankWeek();
  return state.weeks[w];
}

/* ── progress ────────────────────────────────────────────────── */

function progress(state, kidId, week) {
  const list = assignments(kidId, week);
  const wk = state.weeks[week] || blankWeek();
  const done = list.filter(a => isDone(state, week, a)).length;

  const plates = DAYS.map((_, d) => {
    const forDay = list.filter(a => a.day === d);
    return { day: d, total: forDay.length, done: forDay.filter(a => isDone(state, week, a)).length };
  });

  return {
    total: list.length,
    done,
    pct: list.length ? done / list.length : 0,
    plates,
    lit: plates.filter(p => p.total > 0 && p.done === p.total).length,
    perfect: done === list.length && list.length > 0,
    logs: loggedJobs().map(j => ({
      job: j,
      done: logTotal(state, week, j.id),
      goal: j.goal || 0,
      met: !j.goal || logTotal(state, week, j.id) >= j.goal,
    })),
    jobsToSeal: Math.max(0, Math.ceil(list.length * SEAL_AT) - done),
    platesToSeal: Math.max(0, SEAL_PLATES - plates.filter(p => p.total > 0 && p.done === p.total).length),
  };
}

/* Decree ids are remembered so a code can't be used twice. Keep the list
   from growing without limit. */
function rememberApplied(state, id) {
  state.applied.push(id);
  while (state.applied.length > 200) state.applied.shift();
}

function ledgerAdd(state, delta, note, kind) {
  state.ledger.unshift({ t: Date.now(), d: delta, n: note, k: kind });
  while (state.ledger.length > 120) state.ledger.pop();
}

/* Called after every tick. Seals the week the moment it crosses 90%. */
function reconcile(state, kidId, week) {
  const wk = weekOf(state, week);
  const p = progress(state, kidId, week);
  const events = [];

  if (!wk.sealed && (p.pct >= SEAL_AT || p.lit >= SEAL_PLATES)) {
    wk.sealed = true;
    state.crests += 1;
    ledgerAdd(state, 1, "Shield sealed — " + prettyWeek(week), "crest");
    events.push("sealed");
  }

  if (p.perfect && !wk.claimed.allweek) {
    wk.claimed.allweek = true;
    const q = MONEY_QUESTS.find(x => x.id === "allweek");
    state.money += q.amount;
    ledgerAdd(state, q.amount, q.name, "money");
    events.push("perfect");
  }

  return events;
}

/* ── sync codes ──────────────────────────────────────────────── */
/* A whole week compressed to something short enough to text.
   Shape: CQ1.<kid>.<week>.<ticks in base36>.<crests>.<dollars>.<check> */

function encodeCode(state, kidId, week) {
  const list = assignments(kidId, week);
  const wk = state.weeks[week] || blankWeek();
  let bits = "";
  for (const a of list) bits += wk.ticks[a.key] ? "1" : "0";

  let packed = "";
  for (let i = 0; i < bits.length; i += 5)
    packed += parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2).toString(32);

  /* Logged values ride as a compact list so the Hall can show reading too. */
  const logs = loggedJobs().map(j => logTotal(state, week, j.id)).join("-") || "0";
  const parts = ["CQ3", kidIndex(kidId), week, packed, state.crests, Math.round(state.money), logs, planHash()];
  return parts.join(".") + "." + checksum(parts.join("."));
}

function decodeCode(code) {
  const raw = String(code).trim().replace(/\s+/g, "");
  const parts = raw.split(".");
  if (parts.length !== 9 || parts[0] !== "CQ3") throw new Error("That doesn't look like a quest code.");
  if (checksum(parts.slice(0, 8).join(".")) !== parts[8]) throw new Error("That code is missing a character or two — ask for it again.");

  const kid = KIDS[Number(parts[1])];
  if (!kid) throw new Error("That code names a child this app doesn't know.");
  const week = Number(parts[2]);
  const theirHash = parts[7];
  const logged = String(parts[6]).split("-").map(Number);

  /* If their chore list differs from ours the bits mean different jobs,
     so report the totals but don't pretend to know which ones. */
  const sameList = theirHash === planHash();
  const list = sameList ? assignments(kid.id, week) : [];

  let bits = "";
  for (const ch of parts[3]) bits += parseInt(ch, 32).toString(2).padStart(5, "0");

  const ticks = {};
  if (sameList) list.forEach((a, i) => { if (bits[i] === "1") ticks[a.key] = 1; });

  const done = sameList ? Object.keys(ticks).length : bits.split("").filter(b => b === "1").length;
  const total = sameList ? list.length : bits.replace(/0+$/, "").length;

  const logs = loggedJobs().map((j, i) => ({ job: j, done: logged[i] || 0, goal: j.goal || 0,
                                             met: !j.goal || (logged[i] || 0) >= j.goal }));
  return { kid, week, ticks, crests: Number(parts[4]), money: Number(parts[5]),
           total, done, sameList, theirHash, logs };
}

/* A grown-up's adjustment, sent back the other way.
   Shape: CQD.<kid>.<crest delta>.<dollar delta>.<id>.<check> */

function encodeDecree(kidId, crestDelta, moneyDelta) {
  const id = Math.random().toString(36).slice(2, 7);
  const parts = ["CQD", kidIndex(kidId), crestDelta, moneyDelta, id];
  return parts.join(".") + "." + checksum(parts.join("."));
}

function decodeDecree(code) {
  const parts = String(code).trim().replace(/\s+/g, "").split(".");
  if (parts.length !== 6 || parts[0] !== "CQD") throw new Error("That isn't a grown-up code.");
  if (checksum(parts.slice(0, 5).join(".")) !== parts[5]) throw new Error("That code is missing a character or two.");
  const kid = KIDS[Number(parts[1])];
  if (!kid) throw new Error("That code names a child this app doesn't know.");
  return { kid, crests: Number(parts[2]), money: Number(parts[3]), id: parts[4] };
}

function checksum(s) {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1296;
  return h.toString(36).padStart(2, "0");
}

/* ── plan codes ──────────────────────────────────────────────
   Longer than a week code because they carry the whole chore list.
   Used to put every device back in step after an edit. */

function encodePlan() {
  /* Packed as bare arrays rather than objects — the key names would be
     two thirds of the code otherwise. */
  /* [id, icon, name, log, goal] — the last two are what makes reading a
     minutes box rather than a tick, so they have to travel too. */
  const compact = [
    PLAN.fixed.map(j => [j.id, j.icon, j.name, j.log || 0, j.goal || 0]),
    PLAN.rotating.map(j => [j.id, j.icon, j.name, j.mode || "block", j.mode === "daily" ? j.start : j.base]),
    PLAN.extras.map(j => [j.id, j.icon, j.name, j.slots]),
    PLAN.shared.map(j => [j.id, j.icon, j.name, j.day]),
  ];
  /* Names ride along so one paste sets a phone up completely, but they sit
     outside the hash — see the note by NAMES. */
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify([compact, NAMES]))))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return "CQP." + planHash() + "." + b64;
}

function decodePlan(code) {
  const raw = String(code).trim().replace(/\s+/g, "");
  if (!raw.startsWith("CQP.")) throw new Error("That isn't a chore-list code.");
  const parts = raw.split(".");
  if (parts.length !== 3) throw new Error("That chore-list code looks incomplete.");

  let c, names = null;
  try {
    const b64 = parts[2].replace(/-/g, "+").replace(/_/g, "/");
    const outer = JSON.parse(decodeURIComponent(escape(atob(b64))));
    /* Newer codes are [plan, names]; older ones are just the plan. */
    if (Array.isArray(outer) && outer.length === 2 && Array.isArray(outer[1]) && outer[1].length === 3) {
      c = outer[0]; names = outer[1];
    } else c = outer;
  } catch (e) { throw new Error("That chore-list code couldn't be read."); }
  if (!Array.isArray(c) || c.length !== 4) throw new Error("That chore-list code is missing some jobs.");

  const plan = {
    fixed:    c[0].map(a => {
      const j = { id: a[0], icon: a[1], name: a[2] };
      if (a[3]) { j.log = a[3]; if (a[4]) j.goal = a[4]; }
      return j;
    }),
    rotating: c[1].map(a => a[3] === "daily"
      ? { id: a[0], icon: a[1], name: a[2], mode: "daily", start: a[4] }
      : { id: a[0], icon: a[1], name: a[2], mode: "block", base: a[4] }),
    extras:   c[2].map(a => ({ id: a[0], icon: a[1], name: a[2], slots: a[3] })),
    shared:   c[3].map(a => ({ id: a[0], icon: a[1], name: a[2], day: a[3] })),
  };
  for (const j of plan.rotating) {
    const ok = j.mode === "daily" ? Number.isInteger(j.start) : (Array.isArray(j.base) && j.base.length === 3);
    if (!ok) throw new Error("A rotating job in that code is set up wrongly.");
  }
  for (const j of plan.extras)
    if (!Array.isArray(j.slots) || j.slots.length !== 3) throw new Error("A weekend extra in that code is set up wrongly.");
  /* Names ride along for the caller to pick off, but must never end up in
     PLAN itself — non-enumerable keeps them out of JSON.stringify, so a
     saved plan and a hashed plan stay exactly what they were. */
  Object.defineProperty(plan, "__names", { value: names, enumerable: false, writable: true, configurable: true });
  return plan;
}

/* ── misc ────────────────────────────────────────────────────── */

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function haptic(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
