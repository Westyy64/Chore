/* Loads the real built child1.html in a real DOM and drives it like a user.
   Run: node ui-test.js */
const { JSDOM } = require("jsdom");
const fs = require("fs");

let fails = 0;
const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };

const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"), {
  runScripts: "dangerously", url: "https://example.org/child1.html", pretendToBeVisual: true,
});
const { window } = dom;
/* jsdom leaves these unimplemented; the app uses them for destructive steps. */
window.confirm = () => true;
window.alert = () => {};
window.scrollTo = () => {};
const doc = window.document;
const $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
/* let/const at the top of a classic script are lexical globals, so they never
   land on `window` — reach them by evaluating inside the page instead. */
const val = expr => window.eval(expr);
/* Settings is passcode-locked; ui-test-lock.js covers the keypad itself. */
const unlock = () => window.eval("UNLOCKED=true;renderGrown()");
/* Destructive actions ask with an in-app sheet now, so answer it. */
const confirmSheet = () => {
  ok($("sheet-ov").classList.contains("open"), "a confirmation sheet should be open");
  click($("ask-yes"));
};
const call = (fn, ...args) => window.eval(`(${fn})(${args.map(a => JSON.stringify(a)).join(",")})`);
const text = () => $("chart").textContent;

console.log("Loading the built page in a real DOM");
ok(!window.__err, "page should load without throwing");

/* ── first run ─────────────────────────────────────────────── */
console.log("\nFirst run");
ok(text().includes("What should we call you"), "a fresh install should ask for a name");
$("wName").value = "Alex";
$("wSeries").value = "Some Series";
click($("wGo"));
ok($("topname").textContent.includes("Alex"), "the header should use the typed name, got " + $("topname").textContent);
console.log("  named:", $("topname").textContent, "·", $("topweek").textContent);

/* ── ticking is bound to the day ───────────────────────────── */
console.log("\nTicking");
const today = val("todayIndex()");
const rows = () => [...doc.querySelectorAll("#chart .quest")];
const rowFor = pred => rows().find(r => pred(Number(r.dataset.day)));
const ticked = () => Object.keys(val("S").weeks[val("currentWeek()")].ticks).length;

const future = rowFor(d => d > today);
if (future) {
  click(future);
  ok(ticked() === 0, "a future day must not tick");
  ok($("toast").textContent.includes("isn't here yet"), "should say why, got: " + $("toast").textContent);
  console.log("  future day refused:", $("toast").textContent);
}

const past = rowFor(d => d < today);
if (past) {
  click(past);
  ok(ticked() === 0, "an earlier day must not tick by default");
  console.log("  earlier day refused:", $("toast").textContent);
}

const todayRow = rowFor(d => d === today);
click(todayRow);
ok(ticked() === 1, "today should tick, got " + ticked());
click(rows().find(r => r.dataset.key === todayRow.dataset.key));
ok(ticked() === 0, "tapping again should untick with no confirmation");
console.log("  today ticks and unticks freely");

/* ── catching up ───────────────────────────────────────────── */
if (past) {
  console.log("\nCatching up");
  click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "grown")); unlock();
  click($("backfill"));
  ok(val("S").prefs.backfill === true, "the switch should turn on");
  click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "chart"));
  const past2 = rowFor(d => d < today);
  click(past2);
  ok(ticked() === 1, "an earlier day should now tick, got " + ticked());
  console.log("  earlier days open when the switch is on");
  click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "grown")); unlock();
  click($("backfill"));
}

/* ── the editor ────────────────────────────────────────────── */
console.log("\nEditor");
const startStamp = val("planHash()");
const rot = () => val("PLAN").rotating;

call("editJob", "rotating", -1);
$("j-name").value = "Take the bins out";
$("j-icon").value = "🗑️";
$("j-mode").value = "daily";
$("j-start").value = "2";
call("saveJob", "rotating", -1);
const added = rot()[rot().length - 1];
ok(added && added.name === "Take the bins out", "the job should be added");
ok(added.mode === "daily" && added.start === 2, "it should be daily starting with child 3");
console.log("  added a daily job ·", val('DAYS.map((d,n)=>KIDS[dailyOwner(PLAN.rotating[PLAN.rotating.length-1],currentWeek(),n)].name.replace("Child ","#")).join(" ")'));

/* switch that job to block mode through the sheet */
const idx = rot().length - 1;
call("editJob", "rotating", idx);
call("editJobMode", "rotating", idx, "block");
ok(!!$("jb-0"), "block mode should show three block pickers");
$("jb-0").value = "0"; $("jb-1").value = "1"; $("jb-2").value = "2";
call("saveJob", "rotating", idx);
ok(rot()[idx].mode === "block", "mode should now be block, got " + rot()[idx].mode);
ok(JSON.stringify(rot()[idx].base) === "[0,1,2]", "base should be [0,1,2], got " + JSON.stringify(rot()[idx].base));
ok(rot()[idx].start === undefined, "the daily start should be dropped");
console.log("  switched daily → block, base", JSON.stringify(rot()[idx].base));

/* the same child in two blocks must be refused */
call("editJob", "rotating", idx);
$("jb-0").value = "1"; $("jb-1").value = "1"; $("jb-2").value = "1";
$("toast").textContent = "";
call("saveJob", "rotating", idx);
ok($("toast").textContent.includes("different child"), "duplicate blocks should be refused, got: " + $("toast").textContent);
ok(JSON.stringify(rot()[idx].base) === "[0,1,2]", "and nothing should be saved");
console.log("  duplicate blocks refused:", $("toast").textContent);
call("closeSheet");

/* reorder and delete */
const before = val("PLAN").fixed.map(j => j.id).join(",");
call("moveJob", "fixed", 0, 1);
ok(val("PLAN").fixed.map(j => j.id).join(",") !== before, "reorder should change the order");
console.log("  reorder", before, "→", val("PLAN").fixed.map(j => j.id).join(","));
const loadBefore = val('assignments("child1",currentWeek()).length');
call("delJob", "fixed", 0); confirmSheet();
const loadAfter = val('assignments("child1",currentWeek()).length');
ok(loadAfter === loadBefore - 7, `deleting a daily job should drop 7 jobs, went ${loadBefore} → ${loadAfter}`);
console.log("  deleted a daily job ·", loadBefore, "→", loadAfter, "jobs a week");

/* ── plan codes ────────────────────────────────────────────── */
console.log("\nChore-list codes");
const code = val("encodePlan()");
const back = window.eval("decodePlan(" + JSON.stringify(code) + ")");
ok(JSON.stringify(back) === JSON.stringify(val("PLAN")), "a plan should survive the round trip");
console.log("  code is", code.length, "chars and round-trips");

const weekCode = window.eval('encodeCode(S,"child1",currentWeek())');
call("resetChores"); confirmSheet();
const read = window.eval("decodeCode(" + JSON.stringify(weekCode) + ")");
ok(read.sameList === false, "a stock device should notice the lists differ");
console.log("  mismatch spotted · theirs", read.theirHash, "ours", val("planHash()"));
ok(val("planHash()") === startStamp, "reset should restore the original list");
console.log("  reset restored stamp", val("planHash()"));

/* ── purse ─────────────────────────────────────────────────── */
console.log("\nPurse");
click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "purse"));
const purse = $("purse").textContent;
ok(purse.includes("Crests to spend"), "the crest card should be there");
ok(purse.includes("Money owed to you"), "money should have its own card");
ok(!/shields sealed · \d+ week streak/.test(purse), "shields and streak should not be crammed under money");
ok(purse.includes("plates lit") && purse.includes("week streak"), "the stat strip should carry those instead");
ok(purse.includes("Seal a shield to earn your first one"), "an empty purse should say something useful");
console.log("  crest card, money card and stat strip all separate");

console.log(fails ? `\n${fails} FAILURES` : "\nAll UI checks passed.");
process.exit(fails ? 1 : 0);
