/* Builds standalone single-file pages — CSS and JS inlined, the way Forge is.
   Every output opens on its own with no other file needed.
   Run: node build_pages.js */
const fs = require("fs");

/* Rolls over on its own each year, so the notice never goes stale. */
const YEAR = new Date().getFullYear();

const BANNER = `/*! FAMILY QUEST — © ${YEAR}. All rights reserved.
 *  Personal family chore app. Not licensed for redistribution.
 *  Everything a child enters stays in their own browser. */`;

const css = fs.readFileSync("quest.css", "utf8");
const engine = fs.readFileSync("quest.js", "utf8");
const appJs = fs.readFileSync("app.js", "utf8");
const parentJs = fs.readFileSync("parent.js", "utf8");

const KIDS = [
  { id: "child1", name: "Child 1", house: "crimson" },
  { id: "child2", name: "Child 2", house: "azure" },
  { id: "child3", name: "Child 3", house: "emerald" },
];

const SHIELD = "M20,10 L220,10 L220,150 C220,205 175,245 120,272 C65,245 20,205 20,150 Z";

/* Everything is inlined, so the CSP allows inline script and style.
   Nothing loads from anywhere except this file and Google Fonts. */
const head = (title, icon, manifest, appleTitle) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<!-- FAMILY QUEST — © ${YEAR}. All rights reserved. Personal family chore app. Not licensed for redistribution. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="${appleTitle}">
<meta name="theme-color" content="#141126">
<title>${title}</title>
<link rel="manifest" href="${manifest}">
<link rel="icon" type="image/png" sizes="192x192" href="${icon}-192.png">
<link rel="apple-touch-icon" href="${icon}-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
/*! FAMILY QUEST — © ${YEAR}. All rights reserved. Not licensed for redistribution. */
${css}</style>
</head>`;

const TABS = `<nav class="tabbar">
  <button class="tab on" data-go="chart">
    <svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.4-3.2 8.1-8 9-4.8-.9-8-4.6-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>
    <span>Chart</span></button>
  <button class="tab" data-go="purse">
    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h5M9.5 14h5"/></svg>
    <span>Purse</span></button>
  <button class="tab" data-go="share">
    <svg viewBox="0 0 24 24"><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/><path d="M12 3v13M8 7l4-4 4 4"/></svg>
    <span>Share</span></button>
  <button class="tab" data-go="grown">
    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2v.2a2 2 0 11-4 0v-.1A1.7 1.7 0 005 19.4l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 002.6 15H2.4a2 2 0 110-4h.1A1.7 1.7 0 004.6 9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 009 4.6V4.4a2 2 0 114 0v.1A1.7 1.7 0 0015 6.6l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9h.2a2 2 0 110 4h-.1z"/></svg>
    <span>Grown-ups</span></button>
</nav>`;

/* The child app. A null kid means the app asks who's using the phone. */
const childPage = (kid) => `${head(
  kid ? kid.name + "'s Quest" : "Family Quest",
  kid ? "icon-" + kid.id : "icon-app",
  kid ? "manifest-" + kid.id + ".json" : "manifest.json",
  kid ? kid.name : "Family Quest")}
<body${kid ? ` data-kid="${kid.id}"` : ""}>

<div id="app">
  <header class="topbar">
    <svg class="sigil" id="sigil" viewBox="0 0 240 292" aria-hidden="true">
      <path d="${SHIELD}" fill="var(--house)" stroke="var(--gold)" stroke-width="12"/>
    </svg>
    <div class="grow">
      <div class="topname" id="topname">Family Quest</div>
      <div class="topweek" id="topweek"></div>
    </div>
  </header>

  <main class="wrap">
    <section class="screen on" id="chart"></section>
    <section class="screen" id="purse"></section>
    <section class="screen" id="share"></section>
    <section class="screen" id="grown"></section>
  </main>
</div>

${TABS}

<div class="sheet-ov" id="sheet-ov" onclick="if(event.target===this)closeSheet()">
  <div class="sheet"><div class="sheet-grip"></div><div id="sheet-body"></div></div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div id="confetti" aria-hidden="true"></div>

<script>
${BANNER}
${engine}
${appJs}</script>
</body>
</html>
`;

const parentPage = () => `${head("Quest Hall", "icon-parent", "manifest-parent.json", "Quest Hall")}
<style>
@media print{
  .tabbar,.topbar,#toast{display:none}
  body{background:#fff;color:#000}
  .screen{display:none!important}
  #wall{display:block!important}
  .hall-kid{page-break-after:always;border:1px solid #999;color:#000}
  .hall-name,.tiny,.daygrp-name{color:#000!important}
}
</style>
<body>

<div id="app">
  <header class="topbar">
    <svg class="sigil" viewBox="0 0 240 292" aria-hidden="true">
      <path d="${SHIELD}" fill="var(--gold)" stroke="#f4ead4" stroke-width="12"/>
    </svg>
    <div class="grow">
      <div class="topname">Quest Hall</div>
      <div class="topweek" id="topweek"></div>
    </div>
  </header>

  <main class="wrap">
    <section class="screen on" id="hall"></section>
    <section class="screen" id="adjust"></section>
    <section class="screen" id="wall"></section>
  </main>
</div>

<nav class="tabbar">
  <button class="tab on" data-go="hall">
    <svg viewBox="0 0 24 24"><path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-7h6v7"/></svg>
    <span>Hall</span></button>
  <button class="tab" data-go="adjust">
    <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
    <span>Adjust</span></button>
  <button class="tab" data-go="wall">
    <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/></svg>
    <span>The wall</span></button>
</nav>

<div class="sheet-ov" id="sheet-ov" onclick="if(event.target===this)closeSheet()">
  <div class="sheet"><div class="sheet-grip"></div><div id="sheet-body"></div></div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script>
${BANNER}
${engine}
${parentJs}</script>
</body>
</html>
`;

const manifest = (name, shortName, start, icon) => JSON.stringify({
  id: "./" + start,
  name,
  short_name: shortName,
  description: `Family chore chart. © ${YEAR}. All rights reserved. Not licensed for redistribution.`,
  start_url: "./" + start,
  scope: "./",
  display: "standalone",
  display_override: ["standalone", "minimal-ui"],
  orientation: "portrait",
  background_color: "#141126",
  theme_color: "#141126",
  icons: [
    { src: icon + "-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: icon + "-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: icon + "-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2);

/* index.html is the app itself — it asks who's using the phone on first open. */
fs.writeFileSync("index.html", childPage(null));
fs.writeFileSync("manifest.json", manifest("Family Quest", "Quest", "index.html", "icon-app"));

for (const k of KIDS) {
  fs.writeFileSync(k.id + ".html", childPage(k));
  fs.writeFileSync("manifest-" + k.id + ".json",
    manifest(k.name + "'s Quest", k.name, k.id + ".html", "icon-" + k.id));
}

fs.writeFileSync("parent.html", parentPage());
fs.writeFileSync("manifest-parent.json", manifest("Quest Hall", "Quest Hall", "parent.html", "icon-parent"));

for (const f of ["index.html", ...KIDS.map(k => k.id + ".html"), "parent.html"])
  console.log(f.padEnd(14), (fs.statSync(f).size / 1024).toFixed(0) + " KB");
