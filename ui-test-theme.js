/* Colour and symbol picking. Run: node ui-test-theme.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/child1.html", pretendToBeVisual: true });
const { window } = dom;
window.confirm = () => false; window.scrollTo = () => {};
const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
/* Settings is passcode-locked; ui-test-lock.js covers the keypad itself. */
const unlock = () => window.eval("UNLOCKED=true;renderGrown()");
const tab = n => click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === n));
const houseVar = () => doc.body.style.getPropertyValue("--house").trim();

console.log("First run");
ok($("chart").textContent.includes("Your colour"), "the welcome step should offer a colour");
ok($("chart").textContent.includes("Your symbol"), "and a symbol");
ok(doc.querySelectorAll("#wPick [data-colour]").length === 8, "eight colours offered");
ok(doc.querySelectorAll("#wPick [data-emblem]").length === 16, "sixteen symbols offered");
console.log("  picker shown before the app even starts");

/* pick a colour that isn't one of the three that shipped */
click([...doc.querySelectorAll("#wPick [data-colour]")].find(b => b.dataset.colour === "violet"));
ok(houseVar() === "#8b5cf6", "violet should apply live, got '" + houseVar() + "'");
click([...doc.querySelectorAll("#wPick [data-emblem]")].find(b => b.dataset.emblem === "🐺"));
ok(val("emblem()") === "🐺", "the wolf should be chosen, got " + val("emblem()"));
console.log("  chose violet + 🐺 before finishing setup");

$("wName").value = "Alex";
click($("wGo"));
ok(houseVar() === "#8b5cf6", "the choice should survive into the app");
ok(val("S").custom.colour === "violet" && val("S").custom.emblem === "🐺", "and be saved");
console.log("  survived into the app ·", houseVar(), val("emblem()"));

console.log("\nOn the shield");
ok($("chart").innerHTML.includes("🐺"), "the emblem should sit on the shield boss");
ok($("sigil").innerHTML.includes("🐺"), "and in the header sigil");
console.log("  shield boss and header sigil both carry it");

console.log("\nChanging it later");
tab("grown"); unlock();
ok(!!$("gPick"), "Settings should hold a picker");
click([...doc.querySelectorAll("#gPick [data-colour]")].find(b => b.dataset.colour === "teal"));
ok(houseVar() === "#2aa5b8", "teal should apply, got '" + houseVar() + "'");
$("ownEmblem").value = "🦖";
$("ownEmblem").dispatchEvent(new window.Event("change", { bubbles: true }));
ok(val("emblem()") === "🦖", "a typed symbol should take, got " + val("emblem()"));
tab("chart");
ok($("chart").innerHTML.includes("🦖"), "and reach the shield");
console.log("  changed to teal + a typed 🦖, shield updated");

console.log("\nAfter a reload");
const dom2 = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/child1.html", pretendToBeVisual: true,
    beforeParse(w) { w.localStorage.setItem("quest-child1-v1", window.localStorage.getItem("quest-child1-v1")); } });
dom2.window.confirm = () => false; dom2.window.scrollTo = () => {};
ok(dom2.window.document.body.style.getPropertyValue("--house").trim() === "#2aa5b8", "the colour should persist");
ok(dom2.window.document.getElementById("chart").innerHTML.includes("🦖"), "and so should the symbol");
console.log("  both persisted across a restart");

console.log(fails ? `\n${fails} FAILURES` : "\nAll theme checks passed.");
process.exit(fails ? 1 : 0);
