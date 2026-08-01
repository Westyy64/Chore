"use strict";
/*! FAMILY QUEST — © 2026. All rights reserved.
 *  Personal family chore app. Not licensed for redistribution.
 *  The Quest Hall: reading codes, adjustments, rosters.
 */
/* ═══════════════════════════════════════════════════════════════
   FAMILY QUEST — the parent hall
   Reads the codes the children send you. Nothing syncs by itself.
   ═══════════════════════════════════════════════════════════════ */

const PKEY = "quest-parent-v1";
const $ = id => document.getElementById(id);

let P = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(PKEY)); if (d && d.reports) return d; } catch (e) {}
  return { reports: {} };
}
function save() { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch (e) { toast("Couldn't save — storage is full"); } }

const SHIELD_PATH = "M20,10 L220,10 L220,150 C220,205 175,245 120,272 C65,245 20,205 20,150 Z";

/* ── hall ───────────────────────────────────────────────────── */

function renderHall() {
  const week = currentWeek();
  let html = `<div class="sec">This week · ${prettyWeek(week)}</div>`;

  const any = KIDS.some(k => P.reports[k.id]);
  if (!any) {
    html += `<div class="empty"><span class="eyebrow">No codes yet</span>
      Ask each child to open <b>Share</b> on their page and send you their code, then paste it below.</div>`;
  }

  for (const k of KIDS) {
    const r = P.reports[k.id];
    const total = assignments(k.id, week).length;

    if (!r) {
      html += `<div class="hall-kid" data-house="${k.house}">
        <div class="hall-name">${esc(nameOf(KIDS.indexOf(k)))}</div>
        <div class="tiny" style="margin-top:6px">Nothing received yet.</div></div>`;
      continue;
    }

    const stale = r.week !== week;
    const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
    const colour = k.house === "crimson" ? "#c8404f" : k.house === "azure" ? "#4183d6" : "#2fa077";
    const ago = timeAgo(r.at);

    html += `<div class="hall-kid" data-house="${k.house}">
      <div class="spread"><div class="hall-name">${esc(nameOf(KIDS.indexOf(k)))}</div>
        <div class="tiny">${pct}%${pct >= 90 ? " · sealed" : ""}</div></div>
      <div class="bar"><i style="width:${pct}%;background:${colour}"></i></div>
      <div class="hall-stats">
        <div class="hall-stat"><b>${r.done}/${r.total}</b>jobs done</div>
        <div class="hall-stat"><b>${pct >= 90 ? "✦" : Math.max(0, Math.ceil(r.total * 0.9) - r.done)}</b>${pct >= 90 ? "sealed" : "to seal"}</div>
        <div class="hall-stat"><b>${r.crests}</b>crests</div>
        <div class="hall-stat"><b>$${r.money}</b>owed</div>
      </div>
      ${(r.logs || []).filter(L => L.goal).map(L => `<div class="hall-log${L.met ? " met" : ""}">
        ${esc(L.name)}: <b>${L.done}/${L.goal} mins</b>${L.met ? " ✓" : ""}</div>`).join("")}
      <div class="stale">${stale ? "⚠️ This code is from " + prettyWeek(r.week) + ", not this week. Ask for a fresh one." : "Sent " + ago}</div>
      ${r.sameList === false ? `<div class="mismatch">Their chore list (<b>${esc(r.theirHash)}</b>) doesn't match yours (<b>${planHash()}</b>),
        so the totals are right but the individual jobs can't be matched up. Send them your chore-list code from below.</div>` : ""}
    </div>`;
  }

  html += `<div class="sec">Paste a code</div>
    <div class="tiny" style="margin-bottom:11px">Any child's code — it knows who it belongs to.</div>
    <textarea id="inCode" placeholder="CQ1.0.3.1f9k2z.5.25.7x"></textarea>
    <button class="btn btn-gold btn-full" style="margin-top:9px" id="readCode">Read the code</button>`;

  html += `<div class="sec">Everyone's names</div>
    <div class="tiny" style="margin-bottom:11px">Used across this Hall. Send the chore-list code below to put the same
      names on the children's phones.</div>
    <div class="card">${KIDS.map((k, i) => `<div class="row" style="margin-bottom:${i === 2 ? 0 : 9}px">
      <span class="nameslot" data-house="${k.house}">#${i + 1}</span>
      <input type="text" data-name-slot="${i}" value="${esc(NAMES[i] || "")}" placeholder="${k.name}" maxlength="20">
    </div>`).join("")}
    <button class="btn btn-gold btn-full" style="margin-top:12px" id="saveNames">Save names</button></div>`;

  html += `<div class="sec">The chore list</div>
    <div class="card">
      <div class="tiny">Yours is stamped <b style="color:var(--gold)">${planHash()}</b>. Every phone has to match for the
      codes to line up job by job.</div>
      <div class="row" style="margin-top:12px">
        <button class="btn btn-sm btn-gold btn-full" onclick="sharePlan()">Copy chore-list code</button>
        <button class="btn btn-sm btn-ghost" onclick="importPlanSheet()">Paste</button>
      </div>
    </div>`;

  html += `<div class="sec">About</div>
    <div class="card"><div class="tiny">Family Quest · Quest Hall<br>
      © ${new Date().getFullYear()}. All rights reserved. Not licensed for redistribution.<br><br>
      Codes are read on this device only. Nothing is uploaded.</div></div>`;

  html += `<div class="sec">Who has what this week</div>`;
  for (const r of rosterFor(week)) {
    html += `<div class="card" style="margin-bottom:8px"><div class="led-n" style="margin-bottom:9px">${esc(r.job.icon + " " + r.job.name)}</div>`;
    if (r.daily) {
      html += `<div class="daygrid">` + r.days.map(d =>
        `<div class="daycell"><span class="dc-day">${d.label}</span>
         <span class="dc-kid hn" data-house="${d.kid.house}">${esc(shortName(kidIndex(d.kid.id)))}</span></div>`).join("") + `</div>
        <div class="tiny" style="margin-top:9px">Changes every day, and shifts again on Monday.</div>`;
    } else {
      html += `<table class="rota"><tr>` + r.blocks.map(b => `<th>${b.label}</th>`).join("") + `</tr><tr>` +
        r.blocks.map(b => `<td><span class="hn" data-house="${b.kid.house}">${esc(nameOfId(b.kid.id))}</span></td>`).join("") + `</tr></table>`;
    }
    html += `</div>`;
  }

  html += `<div class="card" style="margin-top:10px"><table class="rota">
    <tr><th>Weekend extra</th>${KIDS.map((k, i) => `<th>${esc(nameOf(i))}</th>`).join("")}</tr>`;
  for (const job of PLAN.extras) {
    html += `<tr><td>${esc(job.icon + " " + job.name)}</td>` + KIDS.map((k, i) => {
      const slot = job.slots[(i + week) % 3];
      return `<td>${slot === null ? `<span style="color:var(--dim)">sitting out</span>` : DAYS[slot]}</td>`;
    }).join("") + `</tr>`;
  }
  html += `</table><div class="tiny" style="margin-top:12px">Sunday's dog poo and pig cage are all three of them, every week.</div></div>`;

  $("hall").innerHTML = html;
  $("readCode").addEventListener("click", readCode);
  $("saveNames").addEventListener("click", () => {
    $("hall").querySelectorAll("[data-name-slot]").forEach(inp => {
      NAMES[Number(inp.dataset.nameSlot)] = inp.value.trim().slice(0, 20);
    });
    saveNames();
    renderHall(); renderAdjust(); renderWall();
    toast("Saved", true);
  });
}

function readCode() {
  const raw = $("inCode").value;
  if (!raw.trim()) { toast("Paste a code first"); return; }
  let d;
  try { d = decodeCode(raw); } catch (e) { toast(e.message); return; }
  const prev = P.reports[d.kid.id];
  const store = () => {
    P.reports[d.kid.id] = { week: d.week, done: d.done, total: d.total, crests: d.crests,
                            money: d.money, at: Date.now(), sameList: d.sameList, theirHash: d.theirHash,
                            logs: d.logs.map(L => ({ id: L.job.id, name: L.job.name, done: L.done, goal: L.goal, met: L.met })) };
    save();
    $("inCode").value = "";
    toast(nameOfId(d.kid.id) + "'s week is in", true);
    renderHall();
  };

  /* An older code pasted after a newer one would quietly wind their progress
     back, and it looks identical to a fresh paste. Ask first. */
  const goesBackwards = prev && (d.week < prev.week || (d.week === prev.week && d.done < prev.done));
  if (goesBackwards) {
    ask({
      title: "That code is older",
      body: `You already have ${nameOfId(d.kid.id)} at ${prev.done}/${prev.total} for ${prettyWeek(prev.week)}. `
          + `This one says ${d.done}/${d.total} for ${prettyWeek(d.week)}. Using it will replace what you have.`,
      action: "Use the older one",
      onYes: store,
    });
    return;
  }
  store();
}

/* ── adjustments ────────────────────────────────────────────── */

let adjKid = KIDS[0].id, adjCrests = 0, adjMoney = 0;

function renderAdjust() {
  const r = P.reports[adjKid];
  let html = `<div class="sec">Add or take away</div>
    <div class="tiny" style="margin-bottom:12px">This makes a short code. Give it to the child and they paste it into their Share screen — that's what actually moves their crests and dollars.</div>
    <div class="card">
      <div class="tiny" style="margin-bottom:8px">Who</div>
      <div class="row" style="flex-wrap:wrap">${KIDS.map((k, ki) =>
        `<button class="btn btn-sm ${k.id === adjKid ? "btn-gold" : ""}" data-kid="${k.id}">${esc(nameOf(ki))}</button>`).join("")}</div>

      <div class="tiny" style="margin:16px 0 8px">Crests ${r ? `· they have ${r.crests}` : ""}</div>
      <div class="spread">
        <button class="btn btn-sm" data-adj="c-1">−1</button>
        <div style="font-family:var(--display);font-size:26px;font-weight:700;color:${adjCrests < 0 ? "var(--neg)" : adjCrests > 0 ? "var(--pos)" : "var(--dim)"}">${adjCrests > 0 ? "+" : ""}${adjCrests}</div>
        <button class="btn btn-sm" data-adj="c+1">+1</button>
      </div>

      <div class="tiny" style="margin:16px 0 8px">Dollars ${r ? `· $${r.money} owed` : ""}</div>
      <div class="spread">
        <button class="btn btn-sm" data-adj="m-5">−$5</button>
        <div style="font-family:var(--display);font-size:26px;font-weight:700;color:${adjMoney < 0 ? "var(--neg)" : adjMoney > 0 ? "var(--pos)" : "var(--dim)"}">${adjMoney > 0 ? "+" : ""}$${Math.abs(adjMoney)}</div>
        <button class="btn btn-sm" data-adj="m+5">+$5</button>
      </div>
      ${r && r.money > 0 ? `<button class="btn btn-sm btn-full btn-ghost" style="margin-top:12px" data-adj="payout">Pay out all $${r.money}</button>` : ""}
    </div>`;

  if (adjCrests || adjMoney) {
    const code = encodeDecree(adjKid, adjCrests, adjMoney);
    html += `<div class="sec">The code</div>
      <div class="code-out" id="decOut">${code}</div>
      <div class="row" style="margin-top:11px">
        <button class="btn btn-house btn-full" id="copyDec">Copy code</button>
        <button class="btn btn-ghost" id="clearDec">Clear</button>
      </div>
      <div class="tiny" style="margin-top:10px">Each code works once. Make a new one for the next change.</div>`;
  }

  $("adjust").innerHTML = html;

  $("adjust").querySelectorAll("[data-kid]").forEach(b => b.addEventListener("click", () => {
    adjKid = b.dataset.kid; adjCrests = 0; adjMoney = 0; renderAdjust();
  }));
  $("adjust").querySelectorAll("[data-adj]").forEach(b => b.addEventListener("click", () => {
    const a = b.dataset.adj;
    if (a === "c+1") adjCrests++;
    else if (a === "c-1") adjCrests--;
    else if (a === "m+5") adjMoney += 5;
    else if (a === "m-5") adjMoney -= 5;
    else if (a === "payout") adjMoney = -(P.reports[adjKid].money);
    renderAdjust();
  }));
  const cd = $("copyDec");
  if (cd) {
    cd.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($("decOut").textContent); toast("Code copied"); }
      catch (e) { toast("Copy it from the box above"); }
    });
    $("clearDec").addEventListener("click", () => { adjCrests = 0; adjMoney = 0; renderAdjust(); });
  }
}

/* ── chart of the whole family ──────────────────────────────── */

function renderWall() {
  const week = currentWeek();
  let html = `<div class="sec">Every job, every child</div>
    <div class="tiny" style="margin-bottom:14px">The full week as the rotation has set it. Handy for printing or settling an argument.</div>`;

  for (const k of KIDS) {
    const list = assignments(k.id, week);
    const rest = restingExtra(k.id, week);
    html += `<div class="hall-kid" data-house="${k.house}">
      <div class="hall-name">${esc(nameOf(KIDS.indexOf(k)))}</div>
      <div class="tiny" style="margin:4px 0 10px">${list.length} jobs this week${rest ? ` · sitting out ${esc(rest.name.toLowerCase())}` : ""}</div>`;
    DAYS.forEach((d, di) => {
      const forDay = list.filter(a => a.day === di);
      if (!forDay.length) return;
      html += `<div style="margin-bottom:9px"><div class="daygrp-name" style="font-size:11px;color:var(--muted)">${DAY_LONG[di]}</div>
        <div class="tiny" style="color:var(--vellum);margin-top:3px">${forDay.map(a => esc(a.job.icon + " " + a.job.name)).join("<br>")}</div></div>`;
    });
    html += `</div>`;
  }

  html += `<div class="sec">Print</div>
    <div class="card"><div class="spread"><div><div class="led-n">Print this week's charts</div>
      <div class="tiny">One page per child, ready for the fridge.</div></div>
      <button class="btn btn-sm btn-gold" id="doPrint">Print</button></div></div>`;

  $("wall").innerHTML = html;
  $("doPrint").addEventListener("click", () => window.print());
}

/* ── sheet and chore list ──────────────────────────────────── */

function openSheet(html) { $("sheet-body").innerHTML = html; $("sheet-ov").classList.add("open"); }
/* Same reasoning as the child app: native dialogs are unreliable once
   installed, so confirmations live in the sheet. */
function ask(o) {
  openSheet(`<div class="sheet-title">${esc(o.title)}</div>
    ${o.body ? `<div class="tiny" style="margin-bottom:16px">${esc(o.body)}</div>` : ""}
    <button class="btn btn-full ${o.danger ? "btn-danger" : "btn-gold"}" id="ask-yes">${esc(o.action || "Yes")}</button>
    <button class="btn btn-ghost btn-full" style="margin-top:8px" id="ask-no">Cancel</button>`);
  $("ask-yes").addEventListener("click", () => { closeSheet(); o.onYes(); });
  $("ask-no").addEventListener("click", closeSheet);
}

function closeSheet() {
  $("sheet-ov").classList.remove("open");
  /* Drop the old contents so nothing stale can be re-triggered. */
  setTimeout(() => { if (!$("sheet-ov").classList.contains("open")) $("sheet-body").innerHTML = ""; }, 240);
}

async function sharePlan() {
  const code = encodePlan();
  try { await navigator.clipboard.writeText(code); toast("Chore-list code copied", true); }
  catch (e) {
    openSheet(`<div class="sheet-title">Chore-list code</div>
      <div class="tiny" style="margin-bottom:9px">Copy this and paste it into each child's Grown-ups screen.</div>
      <div class="code-out">${esc(code)}</div>
      <button class="btn btn-ghost btn-full" style="margin-top:12px" onclick="closeSheet()">Done</button>`);
  }
}

function importPlanSheet() {
  openSheet(`<div class="sheet-title">Paste a chore-list code</div>
    <div class="tiny" style="margin-bottom:9px">Replaces the chore list this Hall uses to read codes.</div>
    <textarea id="planIn" placeholder="CQP..."></textarea>
    <button class="btn btn-gold btn-full" style="margin-top:12px" onclick="applyPlan()">Use this list</button>
    <button class="btn btn-ghost btn-full" style="margin-top:8px" onclick="closeSheet()">Cancel</button>`);
}

function applyPlan() {
  let p;
  try { p = decodePlan($("planIn").value); } catch (e) { toast(e.message); return; }
  const incoming = p.__names;
  delete p.__names;
  PLAN = p; savePlan();
  if (incoming && incoming.some(n => n && n.trim())) { NAMES = incoming.map(n => String(n || "").slice(0, 20)); saveNames(); }
  closeSheet(); renderHall(); renderAdjust(); renderWall();
  toast("Chore list updated — stamp " + planHash(), true);
}

/* ── chrome ─────────────────────────────────────────────────── */

function timeAgo(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 2) return "just now";
  if (m < 60) return m + " minutes ago";
  const h = Math.round(m / 60);
  if (h < 24) return h + " hour" + (h === 1 ? "" : "s") + " ago";
  const d = Math.round(h / 24);
  return d + " day" + (d === 1 ? "" : "s") + " ago";
}

let toastT = null;
function toast(msg, gold) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast show" + (gold ? " gold" : "");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2800);
}

function go(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === name));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.go === name));
  window.scrollTo(0, 0);
  if (name === "hall") renderHall();
  if (name === "adjust") renderAdjust();
}

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => go(t.dataset.go)));
$("topweek").textContent = "Week of " + prettyWeek(currentWeek());
renderHall(); renderAdjust(); renderWall();
go("hall");

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
