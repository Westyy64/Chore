/* Reading minutes, the split from homework, and the shield reveal.
   Run: node ui-test-reading.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/c.html", pretendToBeVisual: true });
const { window } = dom; window.confirm = () => false; window.scrollTo = () => {};
const doc = window.document, $ = id => doc.getElementById(id);
const click = el => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
$("wName").value = "Alex"; click($("wGo"));
const today = val("todayIndex()");

console.log("1. Homework and reading are separate jobs");
const ids = val("PLAN.fixed.map(j=>j.id)");
ok(ids.includes("homework") && ids.includes("read"), "both should exist, got " + ids.join(","));
ok(!/Homework \+ read/.test($("chart").innerHTML), "the old combined row should be gone");
console.log("   fixed jobs:", val("PLAN.fixed.map(j=>j.icon+' '+j.name).join(' · ')"));

console.log("\n2. Reading has a minutes box, not a tick circle");
const readRow = [...doc.querySelectorAll("#chart .quest-log")].find(r => /Reading/.test(r.textContent));
ok(!!readRow, "there should be a reading row");
ok(!!readRow.querySelector(".mininput"), "with a number input");
ok(!readRow.querySelector(".check"), "and no tick circle");
console.log("   minutes box present ✓");

console.log("\n3. Typing minutes ticks the day");
const input = [...doc.querySelectorAll(`#chart [data-log$=":${today}"]`)][0];
input.value = "25";
input.dispatchEvent(new window.Event("change", { bubbles: true }));
ok(val("logTotal(S,currentWeek(),'read')") === 25, "25 mins should be stored, got " + val("logTotal(S,currentWeek(),'read')"));
ok(val(`S.weeks[currentWeek()].ticks["read:${today}"]`) === 1, "and the day should count as done");
console.log("   25 mins logged, day ticked ✓");

console.log("\n4. The +/- steppers work");
click([...doc.querySelectorAll(`#chart [data-log-step$=":${today}"]`)].find(b => b.dataset.by === "5"));
ok(val("logTotal(S,currentWeek(),'read')") === 30, "should be 30, got " + val("logTotal(S,currentWeek(),'read')"));
console.log("   +5 → 30 mins ✓");

console.log("\n5. The weekly meter shows progress to 60");
ok(/30 \/ 60 mins/.test($("chart").textContent), "the meter should read 30 / 60");
ok(/30 minutes to go/.test($("chart").textContent), "and say what's left");
console.log("  ", ($("chart").textContent.match(/\d+ minutes to go[^A-Z]*/) || ["?"])[0].trim());

console.log("\n6. Hitting 60 across a few days settles all seven reading rows");
val(`(function(){const w=currentWeek();setLog(S,w,"read:${today}",60);persist()})()`);
const doneRead = val('assignments("child1",currentWeek()).filter(a=>a.job.id==="read"&&isDone(S,currentWeek(),a)).length');
ok(doneRead === 7, "all 7 reading days should count once the target is met, got " + doneRead);
val("renderChart()");
ok(/Target reached/.test($("chart").textContent), "the meter should say so");
console.log("   60 mins on one day → all 7 reading rows satisfied ✓");

console.log("\n7. Minutes obey the same day lock");
const futureInput = [...doc.querySelectorAll("#chart [data-log]")].find(i => Number(i.dataset.log.split(":")[1]) > today);
if (futureInput) {
  ok(futureInput.disabled, "a future day's box should be disabled");
  console.log("   future days disabled ✓");
} else console.log("   (today is Sunday — no future day to check)");

console.log("\n8. The shield uses the emblem as its whole face");
const svg = $("chart").innerHTML;
ok(/font-size="188"/.test(svg), "the emblem should be drawn large");
ok(/feColorMatrix type="saturate" values="0"/.test(svg), "with a grey version underneath");
ok((svg.match(/class="cover"/g) || []).length === 7, "and seven covers, one per day");
let covers = [...svg.matchAll(/class="cover"[^>]*opacity="([\d.]+)"/g)].map(m => Number(m[1]));
ok(covers.every(o => o > 0), "with no day finished, every day should still be covered");
console.log("   before:", covers.map(c => c.toFixed(2)).join(" "));

/* Finish today outright and its plate should lift completely. */
val('(function(){const w=currentWeek();const t=todayIndex();' +
    'assignments("child1",w).filter(a=>a.day===t).forEach(a=>{S.weeks[w].ticks[a.key]=1});' +
    'persist();renderChart()})()');
covers = [...$("chart").innerHTML.matchAll(/class="cover"[^>]*opacity="([\d.]+)"/g)].map(m => Number(m[1]));
ok(covers[today] === 0, "finishing a day should clear its cover, got " + covers[today]);
console.log("   after finishing today:", covers.map(c => c.toFixed(2)).join(" "), "(0 = revealed)");

console.log("\n9. Minutes travel to the Hall");
const code = val('encodeCode(S,"child1",currentWeek())');
const back = val("decodeCode(" + JSON.stringify(code) + ")");
ok(back.logs[0].done === 60, "the code should carry 60 mins, got " + back.logs[0].done);
ok(back.logs[0].met === true, "and mark the target met");
console.log("   code:", code, "→", back.logs[0].done, "mins ✓");

console.log(fails ? `\n${fails} FAILURES` : "\nReading and shield checks passed.");
process.exit(fails ? 1 : 0);
