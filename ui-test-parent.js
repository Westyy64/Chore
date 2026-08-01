/* Drives the built parent.html in a real DOM. Run: node ui-test-parent.js */
const { JSDOM } = require("jsdom");
const fs = require("fs");
let fails = 0;
const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };

const dom = new JSDOM(fs.readFileSync("parent.html", "utf8"), {
  runScripts: "dangerously", url: "https://example.org/parent.html", pretendToBeVisual: true,
});
const { window } = dom;
window.confirm = () => true; window.scrollTo = () => {};
const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);

console.log("Quest Hall");
ok($("hall").textContent.includes("No codes yet"), "an empty hall should say so");

/* a child's code arrives */
const code = val('(function(){const st=blankState("child3");const w=currentWeek();' +
  'assignments("child3",w).forEach((a,i)=>{if(i%2)weekOf(st,w).ticks[a.key]=1});' +
  'st.crests=3;st.money=20;return encodeCode(st,"child3",w)})()');
$("inCode").value = code;
click($("readCode"));
let hall = $("hall").textContent;
ok(hall.includes("Child 3"), "the child should appear");
ok(hall.includes("$20"), "their money should show");
ok(!hall.includes("doesn't match yours"), "no mismatch warning when the lists agree");
console.log("  read a code ·", (hall.match(/\d+%/) || [])[0], "· crests and money shown");

/* now a child on a different chore list */
const otherCode = val('(function(){const keep=JSON.stringify(PLAN);PLAN.fixed.pop();' +
  'const st=blankState("child2");const w=currentWeek();' +
  'assignments("child2",w).forEach((a,i)=>{if(i%3)weekOf(st,w).ticks[a.key]=1});' +
  'const c=encodeCode(st,"child2",w);PLAN=JSON.parse(keep);return c})()');
$("inCode").value = otherCode;
click($("readCode"));
hall = $("hall").textContent;
ok(hall.includes("doesn't match yours"), "a different chore list should be flagged");
console.log("  mismatch flagged for the out-of-step phone");

/* adjustments */
click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "adjust"));
const minus = [...doc.querySelectorAll("#adjust [data-adj]")].find(b => b.dataset.adj === "c-1");
click(minus); click(minus);
ok($("adjust").textContent.includes("-2"), "docking two crests should show");
const decree = $("decOut").textContent;
const parsed = val("decodeDecree(" + JSON.stringify(decree) + ")");
ok(parsed.crests === -2, "the decree should carry -2 crests, got " + parsed.crests);
console.log("  decree built:", decree, "→", parsed.crests, "crests");

/* the wall */
click([...doc.querySelectorAll(".tab")].find(t => t.dataset.go === "wall"));
const wall = $("wall").textContent;
ok(wall.includes("Child 1") && wall.includes("Child 2") && wall.includes("Child 3"), "all three should be listed");
ok(wall.includes("Monday") && wall.includes("Sunday"), "every day should be listed");
console.log("  wall lists all three children, Monday to Sunday");

console.log(fails ? `\n${fails} FAILURES` : "\nAll hall checks passed.");
process.exit(fails ? 1 : 0);
