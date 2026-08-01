/* Every destructive action must work with native dialogs suppressed —
   which is what an installed PWA does. window.confirm/prompt are forced
   to the "blocked" answer throughout. Run: node ui-test-dialogs.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };

const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/child1.html", pretendToBeVisual: true });
const { window } = dom;
window.confirm = () => false;                 // a suppressed dialog
window.prompt = () => null;
window.scrollTo = () => {};
const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
/* Settings is passcode-locked; ui-test-lock.js covers the keypad itself. */
const unlock = () => window.eval("UNLOCKED=true;renderGrown()");
const tab = n => click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === n));
const sheetOpen = () => $("sheet-ov").classList.contains("open");
const yes = () => { ok(sheetOpen(), "a sheet should have opened to ask"); click($("ask-yes")); };

$("wName").value = "Alex"; click($("wGo"));
console.log("Dialogs suppressed — every confirm() would return false");

/* ── money quest undo, the reported bug ────────────────────── */
console.log("\nMoney quests");
tab("purse");
const mq = id => [...doc.querySelectorAll("#purse [data-mq]")].find(b => b.dataset.mq === id);
click(mq("bigbook"));
ok(val("S").money === 10, "claiming should add $10, got " + val("S").money);
ok(mq("bigbook").textContent === "Undo", "the button should now say Undo");
click(mq("bigbook"));
yes();
ok(val("S").money === 0, "undo should take it back off, got $" + val("S").money);
ok(!val("S").weeks[val("currentWeek()")].claimed.bigbook, "the claim flag should clear");
console.log("  claim $10 → undo → $" + val("S").money + " ✓");

/* cancelling really should cancel */
click(mq("summary"));
click(mq("summary"));
ok(sheetOpen(), "the sheet should be open");
click($("ask-no"));
ok(val("S").money === 5, "cancelling undo should leave the money, got $" + val("S").money);
console.log("  cancel leaves it alone ✓");
click(mq("summary")); yes();

/* ── spending crests ───────────────────────────────────────── */
console.log("\nSpending");
val("S.crests=4;saveState(S);renderPurse()");
const buy = id => [...doc.querySelectorAll("#purse [data-buy]")].find(b => b.dataset.buy === id);
click(buy("dessert")); yes();
ok(val("S").crests === 2, "a treat should cost 2 crests, left " + val("S").crests);
ok(buy("cinema").disabled, "a 4-crest reward should be disabled at 2 crests");
click(buy("cinema"));
ok(!sheetOpen(), "and clicking it should do nothing");
ok(val("S").crests === 2, "crests should be untouched, got " + val("S").crests);
console.log("  4 crests → treat → " + val("S").crests + " left ✓");

/* ── editor ────────────────────────────────────────────────── */
console.log("\nEditor");
tab("grown"); unlock();
const before = val("PLAN").fixed.length;
val('delJob("fixed",0)'); yes();
ok(val("PLAN").fixed.length === before - 1, "delete should work, " + before + " → " + val("PLAN").fixed.length);
console.log("  delete a job: " + before + " → " + val("PLAN").fixed.length + " ✓");

val("resetChores()"); yes();
ok(val("PLAN").fixed.length === before, "reset should restore, got " + val("PLAN").fixed.length);
console.log("  reset restores: " + val("PLAN").fixed.length + " ✓");

/* ── wipe ──────────────────────────────────────────────────── */
console.log("\nWipe");
tab("grown"); unlock();
click($("wipe")); yes();
ok(val("S").money === 0 && val("S").crests === 0, "wipe should clear everything");
console.log("  wiped to $0 / 0 crests ✓");

console.log(fails ? `\n${fails} FAILURES` : "\nAll actions work with dialogs suppressed.");
process.exit(fails ? 1 : 0);
