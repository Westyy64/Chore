/* Names must live only in this browser. Nothing typed in should be able to
   reach a file, a URL, or the network. Run: node ui-test-privacy.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };

const SECRET = "Zzyzxqvarn";          // a string that appears nowhere else

const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/child1.html", pretendToBeVisual: true });
const { window } = dom;
window.confirm = () => false; window.scrollTo = () => {};

/* Trap anything that would leave the device. */
const sent = [];
window.fetch = (...a) => { sent.push("fetch " + a[0]); return Promise.reject(new Error("blocked")); };
window.XMLHttpRequest = function () { sent.push("xhr"); this.open = () => {}; this.send = () => {}; };
window.navigator.sendBeacon = (...a) => { sent.push("beacon " + a[0]); return false; };

const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);

console.log("1. A name typed in goes nowhere off the device");
$("wName").value = SECRET;
[...doc.querySelectorAll("#chart [data-name-slot]")].forEach(s => { s.value = SECRET + "2"; });
click($("wGo"));
ok(val("NAMES").some(n => n.includes(SECRET)), "the name should be stored");
ok(sent.length === 0, "nothing should have been sent: " + sent.join(", "));
console.log("   stored locally · network calls made:", sent.length);

console.log("\n2. It lives in localStorage and nowhere else");
const keys = Object.keys(window.localStorage);
const holding = keys.filter(k => (window.localStorage.getItem(k) || "").includes(SECRET));
ok(holding.length > 0, "it should be in localStorage");
ok(holding.every(k => k.startsWith("quest-")), "only under this app's own keys, got " + holding.join(", "));
console.log("   found only in:", holding.join(", "));

console.log("\n3. It never reaches the address bar");
ok(!window.location.href.includes(SECRET), "the URL must stay clean");
ok(!doc.cookie.includes(SECRET), "and no cookie should hold it");
console.log("   url:", window.location.href, "· cookies:", JSON.stringify(doc.cookie));

console.log("\n4. The weekly sync code carries no name");
const week = val('encodeCode(S,"child1",currentWeek())');
ok(!week.includes(SECRET), "the week code must not contain a name");
console.log("   code:", week, "— ticks and totals only");

console.log("\n5. The chore-list code does carry names, by design");
const plan = val("encodePlan()");
const decoded = Buffer.from(plan.split(".")[2].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
ok(decoded.includes(SECRET), "names should be in the chore-list code so one paste sets up a phone");
console.log("   present — this code is only ever pasted phone to phone, never uploaded");

console.log("\n6. Nothing shipped to GitHub contains a typed name");
const deployed = fs.readdirSync(".").filter(f => /\.(html|js|css|json|md)$/.test(f) && !f.startsWith("ui-test"));
const leaked = deployed.filter(f => fs.readFileSync(f, "utf8").includes(SECRET));
ok(leaked.length === 0, "no shipped file should hold it, found in " + leaked.join(", "));
console.log("   checked", deployed.length, "deployable files · clean");

console.log(fails ? `\n${fails} FAILURES` : "\nNames stay on the device.");
process.exit(fails ? 1 : 0);
