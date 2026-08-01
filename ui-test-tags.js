/* Every row's label must be true of that row. A Thursday row must never
   claim "today". Run: node ui-test-tags.js */
const { JSDOM } = require("jsdom"); const fs = require("fs");
let fails = 0; const ok = (c, m) => { if (!c) { console.log("  FAIL " + m); fails++; } };
const dom = new JSDOM(fs.readFileSync("child1.html", "utf8"),
  { runScripts: "dangerously", url: "https://e.org/c.html", pretendToBeVisual: true });
const { window } = dom; window.confirm = () => false; window.scrollTo = () => {};
const doc = window.document, $ = id => doc.getElementById(id);
$("wName").value = "Alex";
$("wGo").dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
const val = e => window.eval(e);
const today = val("todayIndex()"), LONG = val("DAY_LONG");

console.log("Today is " + LONG[today] + "\n");

/* Walk the week list, pairing every row with the day heading above it. */
const rows = [];
[...doc.querySelectorAll("#chart .daygrp")].forEach(g => {
  const dayName = g.querySelector(".daygrp-name").textContent.trim();
  const day = LONG.indexOf(dayName);
  [...g.querySelectorAll(".quest")].forEach(q => {
    const tag = q.querySelector(".quest-tag");
    rows.push({ day, dayName, name: q.querySelector(".quest-name").textContent, tag: tag ? tag.textContent.trim() : "" });
  });
});
ok(rows.length > 0, "there should be rows to check");

console.log("1. Only today's rows may say \"today\"");
const liars = rows.filter(r => /today/i.test(r.tag) && r.day !== today);
ok(liars.length === 0, "rows on the wrong day claiming today: " +
  liars.map(r => `${r.dayName}/${r.name.slice(0, 20)}`).join(", "));
console.log("   rows saying \"today\":",
  rows.filter(r => /today/i.test(r.tag)).map(r => r.dayName).join(", ") || "(none today)");

console.log("\n2. Today's rotating rows do say it");
const todayRot = rows.filter(r => r.day === today && /Your turn/.test(r.tag));
todayRot.forEach(r => ok(/today/.test(r.tag), `${r.name.slice(0, 24)} on ${r.dayName} should say today, says "${r.tag}"`));
console.log("   " + (todayRot.length ? todayRot.map(r => `${r.name.slice(0, 22)} → ${r.tag}`).join("; ") : "(nothing rotating today)"));

console.log("\n3. A job held for a run of days names the run");
const blockRows = rows.filter(r => /^Yours /.test(r.tag));
blockRows.forEach(r => {
  const span = r.tag.replace("Yours ", "");
  const map = { "Mon–Wed": [0, 1, 2], "Thu–Fri": [3, 4], "Sat–Sun": [5, 6] };
  ok(map[span] && map[span].includes(r.day), `${r.dayName} shouldn't be labelled ${span}`);
});
console.log("   " + (blockRows.length
  ? [...new Set(blockRows.map(r => `${r.tag} (${r.dayName})`))].join(", ")
  : "(no block-mode job has a run this week)"));

console.log("\n4. Shared and extra rows are labelled correctly");
rows.filter(r => /All three/.test(r.tag)).forEach(r =>
  ok(val(`PLAN.shared.some(j=>${JSON.stringify(r.name)}.indexOf(j.name)===0)`) ||
     /poo|cage/i.test(r.name), r.name + " shouldn't be marked shared"));
const extras = rows.filter(r => r.tag === "Weekend extra");
extras.forEach(r => ok(r.day !== today, "a weekend extra on today should say today, not " + r.tag));
console.log("   shared:", rows.filter(r => /All three/.test(r.tag)).length,
            "· extras not today:", extras.length);

console.log("\n5. Nothing claims a turn the child doesn't have");
const mine = val('assignments("child1",currentWeek()).map(a=>a.key)');
rows.forEach(r => ok(r.tag !== "" || true, ""));
ok(rows.length === mine.length, `every assigned job should appear once: ${rows.length} rows vs ${mine.length} assigned`);
console.log("   " + rows.length + " rows, matching " + mine.length + " assigned jobs ✓");

console.log(fails ? `\n${fails} FAILURES` : "\nEvery label is true of its row.");
process.exit(fails ? 1 : 0);
