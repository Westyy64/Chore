/* Regression tests for everything the review turned up.
   Run: node ui-test-review.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const boot = () => {
  const d = new JSDOM(fs.readFileSync("child1.html", "utf8"),
    { runScripts: "dangerously", url: "https://e.org/c.html", pretendToBeVisual: true });
  d.window.confirm = () => false; d.window.scrollTo = () => {};
  const $ = id => d.window.document.getElementById(id);
  $("wName").value = "G";
  $("wGo").dispatchEvent(new d.window.MouseEvent("click", { bubbles: true }));
  return d;
};
const dom = boot(), { window } = dom;
const $ = id => window.document.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);

console.log("1. Missing one whole day should still seal");
val('(function(){const w=currentWeek();const list=assignments("child1",w);' +
    'const heaviest=DAYS.map((_,d)=>list.filter(a=>a.day===d).length).indexOf(Math.max(...DAYS.map((_,d)=>list.filter(a=>a.day===d).length)));' +
    'list.filter(a=>a.day!==heaviest).forEach(a=>weekOf(S,w).ticks[a.key]=1);reconcile(S,"child1",w);persist()})()');
const p = val('progress(S,"child1",currentWeek())');
ok(val("S").weeks[val("currentWeek()")].sealed, `six full days should seal — got ${p.lit} plates, ${Math.round(p.pct*100)}%`);
ok(val("S").crests === 1, "and pay one crest, got " + val("S").crests);
console.log(`   skipped the heaviest day · ${p.lit}/7 plates · ${Math.round(p.pct*100)}% · sealed ✓`);

console.log("\n2. Scattered misses should NOT seal");
const d2 = boot(); const v2 = e => d2.window.eval(e);
v2('(function(){const w=currentWeek();const list=assignments("child1",w);' +
   'list.forEach((a,i)=>{if(i%6!==0)weekOf(S,w).ticks[a.key]=1});reconcile(S,"child1",w)})()');
const p2 = v2('progress(S,"child1",currentWeek())');
ok(!d2.window.eval("S").weeks[d2.window.eval("currentWeek()")].sealed,
   `scattered misses shouldn't seal — ${p2.lit} plates, ${Math.round(p2.pct*100)}%`);
console.log(`   missed one job in six · ${p2.lit}/7 plates · ${Math.round(p2.pct*100)}% · not sealed ✓`);

console.log("\n3. A full storage must not fail silently");
const d3 = boot(); const $3 = id => d3.window.document.getElementById(id);
/* Patch the Storage prototype, not the instance — jsdom routes calls past an
   instance-level override, which would make this test pass for the wrong reason. */
const proto = Object.getPrototypeOf(d3.window.localStorage);
const realSet = proto.setItem;
proto.setItem = function () { throw new Error("QuotaExceededError"); };
$3("toast").textContent = "";
d3.window.eval('(function(){const t=todayIndex();const a=assignments("child1",currentWeek()).find(x=>x.day===t);tick(a.key,t)})()');
ok(/storage is full/i.test($3("toast").textContent), "the user should be told, got: " + JSON.stringify($3("toast").textContent));
console.log("   told:", $3("toast").textContent.slice(0, 46) + "…");
proto.setItem = realSet;

console.log("\n4. A finished week must be read-only in the purse");
val("WEEK=currentWeek()-1;VIEWING_PAST=true;renderPurse()");
const mqBtns = [...window.document.querySelectorAll("#purse [data-mq]")];
ok(mqBtns.length > 0 && mqBtns.every(b => b.disabled), "money quests should be disabled on a past week");
ok($("purse").textContent.includes("that week is finished".replace("that", "That")) ||
   /finished, so these can't be changed/.test($("purse").textContent), "and say why");
console.log("   past week: all", mqBtns.length, "quest buttons disabled ✓");
val("WEEK=currentWeek();VIEWING_PAST=false;renderAll()");

console.log("\n5. The shield should say what's needed next");
const d5 = boot(); const v5 = e => d5.window.eval(e);
const cap = d5.window.document.getElementById("chart").textContent;
ok(/seals it|to seal/.test(cap), "the caption should name what's left, got: " + (cap.match(/[^·]*plates lit[^·]*·[^·]*/) || ["?"])[0]);
console.log("  ", (cap.match(/No plates lit[^A-Z]*/) || cap.match(/\d of 7 plates lit · [^A-Z]*/) || ["?"])[0].trim());

console.log("\n6. Decree ids shouldn't grow without limit");
ok(val("(function(){for(let i=0;i<400;i++)rememberApplied(S,'x'+i);return S.applied.length})()") === 200,
   "the applied list should cap at 200");
console.log("   capped at 200 ✓");

console.log("\n7. A long sleep should still roll the week over");
ok(/w > WEEK/.test(fs.readFileSync("app.js", "utf8")), "rollover should handle any gap, not just one week");
console.log("   any forward gap now rolls over ✓");

/* ── the Hall ── */
const hall = new JSDOM(fs.readFileSync("parent.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/p.html", pretendToBeVisual: true });
hall.window.confirm = () => false; hall.window.scrollTo = () => {};
const H = id => hall.window.document.getElementById(id);
const hv = e => hall.window.eval(e);
const hclick = el => el.dispatchEvent(new hall.window.MouseEvent("click", { bubbles: true }));

console.log("\n8. A stale code must not silently overwrite fresher data");
const fresh = hv('(function(){const st=blankState("child1");const w=currentWeek();assignments("child1",w).forEach(a=>weekOf(st,w).ticks[a.key]=1);st.crests=5;return encodeCode(st,"child1",w)})()');
const stale = hv('(function(){const st=blankState("child1");const w=currentWeek();weekOf(st,w).ticks[assignments("child1",w)[0].key]=1;return encodeCode(st,"child1",w)})()');
H("inCode").value = fresh; hclick(H("readCode"));
const good = hv("P").reports.child1.done;
H("inCode").value = stale; hclick(H("readCode"));
ok(hv("P").reports.child1.done === good, "the stale paste should not have applied yet");
ok(H("sheet-ov").classList.contains("open"), "it should ask first");
console.log("   asked before winding back:", H("sheet-body").textContent.slice(0, 40) + "…");
hclick(H("ask-no"));
ok(hv("P").reports.child1.done === good, "cancelling should keep the good data, got " + hv("P").reports.child1.done);
console.log("   cancelled · still", hv("P").reports.child1.done + "/" + hv("P").reports.child1.total, "✓");

console.log(fails ? `\n${fails} FAILURES` : "\nAll review fixes verified.");
process.exit(fails ? 1 : 0);
