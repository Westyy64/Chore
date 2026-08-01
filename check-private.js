/*! FAMILY QUEST — © 2026. All rights reserved. Not licensed for redistribution. */
/* ═══════════════════════════════════════════════════════════════
   Run this before every push.

       node check-private.js

   It reads the words in private-words.txt and fails if any of them
   appear in the files that get uploaded. Nothing in this repo should
   contain a real name — the app asks for names once it's installed
   and keeps them in the browser on that phone.

   private-words.txt is listed in .gitignore, so the list of words
   you are checking for never gets uploaded either.
   ═══════════════════════════════════════════════════════════════ */
const fs = require("fs");
const path = require("path");

/* Everything that would be served from GitHub Pages. */
const DEPLOYED = /\.(html|js|css|json|md|webmanifest)$/i;
const SKIP = new Set(["node_modules", ".git", "private-words.txt", "check-private.js"]);

function words() {
  if (!fs.existsSync("private-words.txt")) {
    console.log("No private-words.txt found. Create one with a name per line:\n");
    console.log("    Ada\n    Kwame\n    Yuki\n");
    console.log("Then run this again. It is gitignored, so it stays on your machine.");
    process.exit(0);
  }
  return fs.readFileSync("private-words.txt", "utf8")
    .split("\n").map(w => w.trim()).filter(w => w && !w.startsWith("#"));
}

function files(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) files(full, out);
    else if (DEPLOYED.test(name)) out.push(full);
  }
  return out;
}

const list = words();
const hits = [];

for (const file of files(".")) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const w of list) {
      /* Whole words only, so "Sam" doesn't fire on "same". */
      if (new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(line))
        hits.push({ file, line: i + 1, word: w, text: line.trim().slice(0, 90) });
    }
  });
}

if (!hits.length) {
  console.log(`Checked ${files(".").length} files against ${list.length} private word(s).`);
  console.log("Clean — nothing private is in anything that would be uploaded.");
  process.exit(0);
}

console.log(`FOUND ${hits.length} thing(s) that should not be published:\n`);
for (const h of hits) console.log(`  ${h.file}:${h.line}  "${h.word}"\n    ${h.text}\n`);
console.log("Remove these before pushing.");
process.exit(1);
