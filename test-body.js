let fails = 0;
function ok(cond, msg) { if (!cond) { console.log("  FAIL " + msg); fails++; } }

/* ── week 0 must match the docx exactly ─────────────────────── */
/* Bedtime still holds a block of days, as printed. Dog bowl and rocks now
   change hands every day, so their expected days are the daily walk. */
const EXPECTED = {
  child1: { bedtime: [5,6],   dogbowl: [0,3,6], rocks: [2,5],   toys: 4, bathroom: 5, dishwasher: null },
  child2: { bedtime: [3,4],   dogbowl: [1,4],   rocks: [0,3,6], toys: 6, bathroom: null, dishwasher: 6 },
  child3: { bedtime: [0,1,2], dogbowl: [2,5],   rocks: [1,4],   toys: 5, bathroom: 6, dishwasher: 5 },
};

console.log("Week 0 vs the paper charts");
for (const kid of KIDS) {
  const a = assignments(kid.id, 0);
  const days = id => a.filter(x => x.job.id === id).map(x => x.day).sort((p, q) => p - q);
  const e = EXPECTED[kid.id];

  for (const job of ["bedtime", "dogbowl", "rocks"])
    ok(JSON.stringify(days(job)) === JSON.stringify(e[job]),
       `${kid.name} ${job}: got ${days(job)}, chart says ${e[job]}`);

  for (const job of ["toys", "bathroom", "dishwasher"]) {
    const got = days(job);
    if (e[job] === null) ok(got.length === 0, `${kid.name} should be sitting out ${job}`);
    else ok(got.length === 1 && got[0] === e[job], `${kid.name} ${job}: got ${got}, chart says ${e[job]}`);
  }

  ok(days("tidy").length === 7 && days("weeds").length === 7 && days("read").length === 7,
     `${kid.name} should have all three fixed dailies every day`);
  ok(days("dogpoo").join() === "6" && days("pigcage").join() === "6",
     `${kid.name} shares the Sunday jobs`);
  console.log(`  ${kid.name}: ${a.length} jobs, sitting out "${(restingExtra(kid.id, 0) || {}).name}"`);
}

/* ── the rotation must stay fair over time ──────────────────── */
console.log("\nFairness over 12 weeks");
for (let w = 0; w < 12; w++) {
  for (const job of PLAN.rotating) {
    const owners = KIDS.map(k => assignments(k.id, w).filter(a => a.job.id === job.id).length);
    ok(owners.filter(n => n > 0).length === 3, `week ${w} ${job.id}: every child should get a turn`);
    ok(owners.reduce((a, b) => a + b, 0) === 7, `week ${w} ${job.id}: all 7 days covered exactly once`);
    ok(Math.max(...owners) - Math.min(...owners) <= 1, `week ${w} ${job.id}: turns ${owners} should be even`);

    /* a daily job should never give the same child two days running */
    if (job.mode === "daily") {
      const byDay = [];
      for (let d = 0; d < 7; d++)
        byDay.push(KIDS.findIndex(k => assignments(k.id, w).some(a => a.job.id === job.id && a.day === d)));
      for (let d = 1; d < 7; d++)
        ok(byDay[d] !== byDay[d - 1], `week ${w} ${job.id}: ${DAYS[d - 1]} and ${DAYS[d]} both went to the same child`);
    }
  }
  for (const job of PLAN.extras) {
    const resting = KIDS.filter((k, i) => job.slots[(i + w) % 3] === null).length;
    const expected = job.slots.filter(s => s === null).length;   // toys has no rest turn
    ok(resting === expected, `week ${w} ${job.id}: ${expected} child(ren) should sit out, got ${resting}`);
  }
  const loads = KIDS.map(k => assignments(k.id, w).length);
  ok(Math.max(...loads) - Math.min(...loads) <= 1, `week ${w}: loads ${loads} should be within one job of each other`);
}
console.log("  loads per week:", [0,1,2,3].map(w => KIDS.map(k => assignments(k.id, w).length).join("/")).join("  "));

/* every child returns to their starting jobs after 3 weeks */
ok(JSON.stringify(assignments("child1", 0).map(a => a.key)) ===
   JSON.stringify(assignments("child1", 3).map(a => a.key)), "rotation should repeat every 3 weeks");
console.log("  cycle length: 3 weeks ✓");

/* ── daily rotation over a fortnight ────────────────────────── */
console.log("\nDaily rotation");
for (const job of PLAN.rotating.filter(j => j.mode === "daily")) {
  const rows = [];
  for (let w = 0; w < 3; w++)
    rows.push(DAYS.map((_, d) => KIDS[dailyOwner(job, w, d)].name.replace("Child ", "#")).join(" "));
  console.log("  " + job.name);
  rows.forEach((r, w) => console.log("    week " + w + ":  " + r));
  /* over three weeks every child should get each weekday once */
  for (let d = 0; d < 7; d++) {
    const set = new Set([0, 1, 2].map(w => dailyOwner(job, w, d)));
    ok(set.size === 3, `${job.id}: ${DAYS[d]} should reach all three children across 3 weeks`);
  }
}

/* ── day locking ────────────────────────────────────────────── */
console.log("\nDay locking");
const now = currentWeek(), t = todayIndex();
ok(dayState(now, t, false) === "open", "today should be open");
if (t < 6) ok(dayState(now, t + 1, false) === "future", "tomorrow should be shut");
if (t > 0) {
  ok(dayState(now, t - 1, false) === "missed", "yesterday should be shut by default");
  ok(dayState(now, t - 1, true) === "open", "yesterday should open when catching up is allowed");
}
ok(dayState(now - 1, 0, true) === "closed", "past weeks should stay read-only even when catching up");
console.log(`  today is ${DAY_LONG[t]} · open`);

/* ── codes ──────────────────────────────────────────────────── */
console.log("\nSync codes");
const st = blankState("child2");
const list = assignments("child2", 5);
const wk = (st.weeks[5] = blankWeek());
list.forEach((a, i) => { if (i % 3 !== 0) wk.ticks[a.key] = 1; });
st.crests = 7; st.money = 45;

const code = encodeCode(st, "child2", 5);
const back = decodeCode(code);
console.log("  code:", code, `(${code.length} chars)`);
ok(back.kid.id === "child2" && back.week === 5, "code should name the right child and week");
ok(back.crests === 7 && back.money === 45, "crests and dollars should survive");
ok(back.done === Object.keys(wk.ticks).length, `ticks should survive: got ${back.done}, sent ${Object.keys(wk.ticks).length}`);
ok(JSON.stringify(Object.keys(back.ticks).sort()) === JSON.stringify(Object.keys(wk.ticks).sort()), "the same jobs should come back ticked");

const bad = code.split(".");
bad[3] = bad[3].slice(0, -1) + (bad[3].slice(-1) === "a" ? "b" : "a");   // one mistyped character
try { decodeCode(bad.join(".")); ok(false, "a mistyped code should be rejected"); }
catch (e) { console.log("  mistyped code rejected:", e.message); }

const dec = encodeDecree("child3", -2, 15);
const d2 = decodeDecree(dec);
ok(d2.kid.id === "child3" && d2.crests === -2 && d2.money === 15, "decree should survive the trip");
console.log("  decree:", dec);

/* ── sealing ────────────────────────────────────────────────── */
console.log("\nSealing");
const s2 = blankState("child1");
const l2 = assignments("child1", 0);
let sealedAt = null;
l2.forEach((a, i) => {
  weekOf(s2, 0).ticks[a.key] = 1;
  const ev = reconcile(s2, "child1", 0);
  if (ev.includes("sealed") && sealedAt === null) sealedAt = i + 1;
});
ok(sealedAt <= Math.ceil(l2.length * 0.9), `should seal by 90% at the latest, sealed at ${sealedAt}/${l2.length}`);
ok(s2.crests === 1, "sealing should award exactly one crest, got " + s2.crests);
ok(s2.money === 10, "a perfect week should add $10, got $" + s2.money);
console.log(`  sealed at ${sealedAt}/${l2.length} jobs · 1 crest · $${s2.money} for the clean sweep`);

/* ── dates ──────────────────────────────────────────────────── */
console.log("\nDates");
ok(weekIndexOf("2026-07-13") === 0, "the anchor week is week 0");
ok(weekIndexOf("2026-07-20") === 1, "the next Monday is week 1");
ok(mondayForWeek(3) === "2026-08-03", "week 3 should start 3 Aug, got " + mondayForWeek(3));
console.log("  this week is #" + currentWeek() + " (" + prettyWeek(currentWeek()) + ")");

console.log(fails ? `\n${fails} FAILURES` : "\nAll checks passed.");
process.exit(fails ? 1 : 0);
