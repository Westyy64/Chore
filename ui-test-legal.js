/* The copyright notice must be present everywhere and visible in the app.
   Run: node ui-test-legal.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const YEAR = new Date().getFullYear();

console.log("1. Every shipped page carries it in the source");
for (const f of ["index.html", "child1.html", "child2.html", "child3.html", "parent.html"]) {
  const s = fs.readFileSync(f, "utf8");
  ok(s.includes(`<!-- FAMILY QUEST — © ${YEAR}. All rights reserved.`), f + " should have the head comment");
  ok(s.includes("/*! FAMILY QUEST — ©"), f + " should have the script banner");
}
console.log("   head comment and script banner in all 5 pages ✓");

console.log("\n2. Source files and helpers carry it");
for (const f of ["quest.js", "app.js", "parent.js", "quest.css", "sw.js", "check-private.js"]) {
  ok(fs.readFileSync(f, "utf8").includes("FAMILY QUEST — ©"), f + " should carry a notice");
}
ok(fs.readFileSync("make_icons.py", "utf8").includes("FAMILY QUEST — ©"), "make_icons.py should too");
ok(fs.existsSync("LICENSE.txt"), "there should be a LICENSE.txt");
console.log("   all sources, the worker, both helpers, plus LICENSE.txt ✓");

console.log("\n3. Manifests carry it (JSON can't hold comments)");
for (const f of fs.readdirSync(".").filter(x => /^manifest.*\.json$/.test(x))) {
  ok(JSON.parse(fs.readFileSync(f, "utf8")).description.includes("All rights reserved"), f);
}
console.log("   all 5 manifests ✓");

console.log("\n4. It's visible to a person using the app");
const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/c.html", pretendToBeVisual: true });
dom.window.confirm = () => false; dom.window.scrollTo = () => {};
const $ = id => dom.window.document.getElementById(id);
$("wName").value = "Alex";
$("wGo").dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
[...dom.window.document.querySelectorAll(".tab")].find(t => t.dataset.go === "grown")
  .dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
const about = $("grown").textContent;
ok(about.includes("All rights reserved"), "Grown-ups should show the notice");
ok(about.includes(String(YEAR)), "with the year");
ok(/stays in this browser/.test(about), "and say the data stays local");
console.log("  ", (about.match(/© \d{4}[^E]*/) || ["?"])[0].trim().replace(/\s+/g, " ").slice(0, 76));

const hall = new JSDOM(fs.readFileSync("parent.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/p.html", pretendToBeVisual: true });
hall.window.confirm = () => false; hall.window.scrollTo = () => {};
ok(hall.window.document.getElementById("hall").textContent.includes("All rights reserved"),
   "the Hall should show it too");
console.log("   shown in the Hall as well ✓");

console.log("\n5. The notice contains nothing private");
/* Read the words from private-words.txt rather than naming anyone here —
   a test that hardcoded the names would itself be the leak. */
const priv = fs.existsSync("private-words.txt")
  ? fs.readFileSync("private-words.txt", "utf8").split("\n").map(w => w.trim()).filter(w => w && !w.startsWith("#"))
  : [];
const all = ["index.html", "parent.html", "LICENSE.txt"].map(f => fs.readFileSync(f, "utf8")).join("");
const found = priv.filter(w => new RegExp("\\b" + w + "\\b", "i").test(all));
ok(found.length === 0, "the notices should hold nothing private, found: " + found.join(", "));
console.log(priv.length
  ? `   checked against ${priv.length} private word(s) · clean ✓`
  : "   (no private-words.txt — run check-private.js for the full scan)");

console.log(fails ? `\n${fails} FAILURES` : "\nCopyright present everywhere.");
process.exit(fails ? 1 : 0);
