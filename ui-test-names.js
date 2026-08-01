/* Naming all three children, and the names reaching every roster.
   Run: node ui-test-names.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const mk = file => {
  const d = new JSDOM(fs.readFileSync(file, "utf8"),
    { runScripts: "dangerously", url: "https://e.org/x.html", pretendToBeVisual: true });
  d.window.confirm = () => false; d.window.scrollTo = () => {};
  return d;
};
const dom = mk("child1.html"), { window } = dom;
const $ = id => window.document.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
/* Settings is passcode-locked; ui-test-lock.js covers the keypad itself. */
const unlock = () => window.eval("UNLOCKED=true;renderGrown()");
const tab = n => click([...window.document.querySelectorAll(".tab")].find(t => t.dataset.go === n));

console.log("1. First run offers all three names");
ok($("chart").textContent.includes("Your brothers"), "the welcome step should ask about brothers");
const slots = [...window.document.querySelectorAll("#chart [data-name-slot]")];
ok(slots.length === 2, "two brother fields for a three-child family, got " + slots.length);
$("wName").value = "Alex";
slots.forEach(s => { s.value = s.dataset.nameSlot === "1" ? "Bailey" : "Casey"; });
click($("wGo"));
ok(val("NAMES").join(",") === "Alex,Bailey,Casey", "all three should be stored, got " + val("NAMES").join(","));
console.log("   stored:", val("NAMES").join(" · "));

console.log("\n2. Real names replace slot numbers everywhere");
ok($("topname").textContent.includes("Alex"), "the header should use it");
tab("grown"); unlock();
const grown = $("grown").textContent;
ok(grown.includes("Bailey") && grown.includes("Casey"), "the roster should name the brothers");
/* Placeholders and the explanatory sentence legitimately mention the slots;
   what matters is that no roster or table still says "Child N". */
const rosterOnly = $("grown").innerHTML
  .replace(/placeholder="Child \d"/g, "")
  .replace(/<div class="tiny"[\s\S]*?<\/div>/g, "");
ok(!/Child [123]/.test(rosterOnly), "no slot numbers should be left in the rosters");
const rot = $("grown").innerHTML;
ok(/Bailey|Casey|Alex/.test(rot), "rotation tables should carry names");
console.log("   Settings roster names everyone ✓");

console.log("\n3. The daily grid shows who has it each day");
const grid = ($("grown").innerHTML.match(/<div class="daygrid">[\s\S]*?<\/div>\s*<\/div>/) || [""])[0];
ok(/Alex|Bailey|Casey/.test(grid), "the seven-day grid should use short names, got: " + grid.slice(0, 120));
console.log("  ", (grid.match(/>(\w{2,6})</g) || []).slice(0, 10).join(" ").replace(/[><]/g, " ").trim());

console.log("\n4. Renaming later updates everything");
tab("grown"); unlock();
const inputs = [...window.document.querySelectorAll("#grown [data-name-slot]")];
ok(inputs.length === 3, "Settings should list all three, got " + inputs.length);
inputs.find(i => i.dataset.nameSlot === "2").value = "Casey";
click($("saveWho"));
ok(val("NAMES")[2] === "Casey", "the rename should stick");
ok($("grown").textContent.includes("Casey"), "and show immediately");
console.log("   renamed slot 3 → Casey, roster updated ✓");

console.log("\n5. Names travel with the chore-list code");
const code = val("encodePlan()");
const other = mk("child2.html");
const ov = e => other.window.eval(e);
const o$ = id => other.window.document.getElementById(id);
o$("wName").value = "Someone";
o$("wGo").dispatchEvent(new other.window.MouseEvent("click", { bubbles: true }));
console.log("   fresh phone before:", JSON.stringify(ov("NAMES")));
ov("importPlanSheet()");
o$("planIn").value = code;
ov("applyPlan()");
ok(ov("NAMES").join(",") === "Alex,Bailey,Casey", "names should arrive with the code, got " + ov("NAMES").join(","));
console.log("   after pasting the code:", ov("NAMES").join(" · "), "✓");

console.log("\n6. Renaming must not look like a chore-list mismatch");
const hashBefore = val("planHash()");
val('NAMES[0]="Completely Different";saveNames()');
ok(val("planHash()") === hashBefore, "the stamp must not change when a name changes");
console.log("   stamp stayed", hashBefore, "✓");

console.log("\n7. The Hall names everyone too");
const hall = mk("parent.html");
const hv = e => hall.window.eval(e);
const h$ = id => hall.window.document.getElementById(id);
const hInputs = [...hall.window.document.querySelectorAll("#hall [data-name-slot]")];
ok(hInputs.length === 3, "the Hall should have a names editor, got " + hInputs.length);
hInputs[0].value = "Alex"; hInputs[1].value = "Bailey"; hInputs[2].value = "Casey";
h$("saveNames").dispatchEvent(new hall.window.MouseEvent("click", { bubbles: true }));
ok(h$("hall").textContent.includes("Alex"), "hall cards should use real names");
hv("renderAdjust()");
ok(h$("adjust").textContent.includes("Bailey"), "the adjust picker should too");
hv("renderWall()");
ok(h$("wall").textContent.includes("Casey"), "and the wall");
console.log("   hall, adjust and wall all named ✓");

console.log("\n8. Empty names fall back safely");
hv('NAMES=["","",""];saveNames();renderHall()');
ok(h$("hall").textContent.includes("Child 1"), "blank names should fall back to the slot label");
console.log("   blank → 'Child 1' ✓");

console.log(fails ? `\n${fails} FAILURES` : "\nAll naming checks passed.");
process.exit(fails ? 1 : 0);
