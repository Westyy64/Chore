/* The Settings passcode. Run: node ui-test-lock.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const boot = () => {
  const d = new JSDOM(fs.readFileSync("child1.html", "utf8"),
    { runScripts: "dangerously", url: "https://e.org/c.html", pretendToBeVisual: true });
  d.window.confirm = () => false; d.window.scrollTo = () => {};
  const g = id => d.window.document.getElementById(id);
  g("wName").value = "Alex";
  g("wGo").dispatchEvent(new d.window.MouseEvent("click", { bubbles: true }));
  return d;
};
const dom = boot(), { window } = dom;
const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
/* A wrong code swaps the sub-heading, so test for the keypad, not the prompt. */
const isLocked = () => !!doc.querySelector("#grown [data-pad]") && !/Everyone's names/.test($("grown").textContent);
const tab = n => click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === n));
/* The fourth digit unlocks after a short pause so the last pip is visible,
   so every check has to wait for it. */
const wait = ms => new Promise(r => setTimeout(r, ms));
const type = async code => {
  for (const c of code) click([...doc.querySelectorAll("#grown [data-pad]")].find(b => b.dataset.pad === c));
  await wait(220);
};

(async () => {
console.log("1. The tab is called Settings");
ok(/Settings/.test(doc.querySelector(".tabbar").textContent), "the tab should read Settings");
ok(!/Grown-ups/.test(doc.querySelector(".tabbar").textContent), "and not Grown-ups");
console.log("   tabs:", [...doc.querySelectorAll(".tab span")].map(s => s.textContent).join(" · "));

console.log("\n2. It opens locked");
tab("grown");
ok(isLocked(), "a locked screen should show");
ok(!/Everyone's names/.test($("grown").textContent), "and no settings should be visible");
ok(doc.querySelectorAll("#grown [data-pad]").length === 11, "with a keypad, got " + doc.querySelectorAll("#grown [data-pad]").length);
console.log("   locked, keypad shown ✓");

console.log("\n3. A wrong code is refused");
await type("1234");
ok(isLocked(), "still locked");
ok(/wasn't right/.test($("grown").textContent), "and says so");
console.log("   message:", ($("grown").textContent.match(/That wasn't right\. Try again\./) || ["?"])[0]);

console.log("\n4. 9876 unlocks it");
await type("9876");
ok(/Everyone's names/.test($("grown").textContent), "settings should open");
ok(/unlocked/i.test($("grown").textContent), "and say it's unlocked");
console.log("   unlocked with 9876 ✓");

console.log("\n5. Lock again works");
click($("relock"));
ok(isLocked(), "it should relock");
console.log("   relocked ✓");

console.log("\n6. A fresh start is locked again");
const d2 = boot();
d2.window.eval("go('grown')");
ok(!!d2.window.document.querySelector("#grown [data-pad]"), "a restart should not stay unlocked");
console.log("   unlock lasts the session only ✓");

console.log("\n7. The passcode can be changed, and the new one sticks");
await type("9876");
$("newPass").value = "2468";
click($("savePass"));
ok($("sheet-ov").classList.contains("open"), "it should confirm first");
click($("ask-yes"));
ok(val("passcode()") === "2468", "the new code should be saved, got " + val("passcode()"));
click($("relock"));
await type("9876");
ok(isLocked(), "the old code should no longer work");
await type("2468");
ok(/Everyone's names/.test($("grown").textContent), "the new one should");
console.log("   changed to a custom code · old one rejected ✓");

console.log("\n8. A bad new code is refused");
$("newPass").value = "12";
$("toast").textContent = "";
click($("savePass"));
ok(/four digits/.test($("toast").textContent), "should ask for four digits, got: " + $("toast").textContent);
console.log("  ", $("toast").textContent);

console.log("\n9. The chart and purse stay reachable while locked");
click($("relock"));
tab("chart");
ok($("chart").innerHTML.includes("shield-svg"), "the chart should still work");
tab("purse");
ok($("purse").textContent.includes("Crests"), "and the purse");
console.log("   only Settings is gated ✓");

console.log(fails ? `\n${fails} FAILURES` : "\nLock checks passed.");
process.exit(fails ? 1 : 0);
})();
