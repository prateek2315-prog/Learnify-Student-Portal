/* =========================================================
   Learnify Student Portal — script.js
   Front-end logic: login, dashboard, courses, enrollment
   and placements. Course data comes from the server
   (GET /api/catalog) and progress is saved with
   PUT /api/progress/:roll (plus a copy in localStorage).
   ========================================================= */

// ---------- Data loaded from the server ----------
let BR = {};        // branches  { CSE: {n, c}, ... }
let COMMON = [];    // semester 1 and 2 subjects (all branches)
let S = {};         // semester 3–8 subjects per branch
let ADD = [];       // add-on placement courses
let CO = [];        // companies
let ALL = [];       // branch codes

// ---------- Small helpers ----------
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const yt = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
const key = (b, s, n) => b + "|" + s + "|" + n;

// Subjects of a branch + semester, with credits (first 3 = 4 credits, rest = 3, projects = 6)
const subjects = (b, s) =>
  (s <= 2 ? COMMON[s - 1] : S[b][s - 3]).map((n, i) => ({ n, cr: /Project/.test(n) ? 6 : i < 3 ? 4 : 3 }));

// ---------- App state ----------
let st = { user: null, done: {}, sems: [], add: [] };
let vb = "CSE", vs = 1, skill = null, typ = "All"; // current view selections

function loadLocal() {
  try {
    const x = JSON.parse(localStorage.getItem("learnify") || "null");
    if (x) st = Object.assign(st, x);
  } catch (e) { /* storage blocked – ignore */ }
}

function saveLocal() {
  try { localStorage.setItem("learnify", JSON.stringify(st)); } catch (e) { /* ignore */ }
}

// Save locally and send to the server
function save() {
  saveLocal();
  if (!st.user) return;
  fetch("/api/progress/" + encodeURIComponent(st.user.roll), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user: st.user, done: st.done, sems: st.sems, add: st.add }),
  }).catch(() => console.warn("Could not save progress to the server"));
}

// Returns saved progress for a roll number, or null if there is none
async function loadProgress(roll) {
  try {
    const r = await fetch("/api/progress/" + encodeURIComponent(roll));
    if (r.ok) return await r.json();
  } catch (e) { /* server not reachable */ }
  return null;
}

// ---------- Login / logout ----------
function fillLoginForm() {
  $("fBranch").innerHTML = ALL.map((k) => `<option value="${k}">${k} · ${BR[k].n}</option>`).join("");
  $("fSem").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option>${n}</option>`).join("");
}

function start() {
  $("login").style.display = "none";
  $("app").style.display = "block";
  vb = st.user.branch;
  vs = +st.user.sem;
  if (!st.sems.length) { st.sems = [vs]; save(); }
  $("av").textContent = st.user.name.trim().charAt(0).toUpperCase() || "S";
  route();
}

$("lf").addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = {
    name: $("fName").value.trim(),
    roll: $("fRoll").value.trim().toUpperCase(),
    branch: $("fBranch").value,
    sem: $("fSem").value,
  };
  if (!/^[A-Za-z0-9]{3,20}$/.test(user.roll)) {
    alert("Roll number should be 3–20 letters or digits, e.g. 01FE25BEC029");
    return;
  }
  // Load this student's saved progress (or start fresh)
  const saved = await loadProgress(user.roll);
  st = { user, done: {}, sems: [], add: [] };
  if (saved) { st.done = saved.done || {}; st.sems = saved.sems || []; st.add = saved.add || []; }
  save();
  start();
});

$("out").addEventListener("click", () => {
  st.user = null;
  saveLocal();
  $("app").style.display = "none";
  $("login").style.display = "grid";
  location.hash = "";
});

// ---------- Progress ----------
function prog(b, s) {
  const L = subjects(b, s);
  const d = L.filter((x) => st.done[key(b, s, x.n)]).length;
  return [d, L.length];
}

// ---------- Dashboard view ----------
function home() {
  const u = st.user, b = u.branch;
  $("hSub").textContent = `${u.roll} · ${BR[b].n} · Semester ${u.sem}`;
  $("hHi").textContent = `Hi ${u.name.split(" ")[0]}, keep the streak going!`;

  let d = 0, t = 0;
  st.sems.forEach((s) => { const p = prog(b, s); d += p[0]; t += p[1]; });
  const pc = t ? Math.round((d / t) * 100) : 0;

  $("hMsg").textContent = t
    ? `You've completed ${d} of ${t} subjects across ${st.sems.length} enrolled semester${st.sems.length > 1 ? "s" : ""}.`
    : "Enroll in a semester to start tracking progress.";
  $("pct").textContent = pc + "%";
  requestAnimationFrame(() => ($("arc").style.strokeDashoffset = 314 - (314 * pc) / 100));

  const open = CO.filter((c) => c.b.includes(b)).length;
  $("stats").innerHTML = [
    [st.sems.length, "Semesters enrolled"],
    [d, "Subjects completed"],
    [st.add.length, "Add-on courses"],
    [open, "Companies hiring " + b],
  ].map((x) => `<div class="card stat"><b>${x[0]}</b><span class="mute small">${x[1]}</span></div>`).join("");

  const s = +u.sem;
  const L = subjects(b, s).filter((x) => !st.done[key(b, s, x.n)]).slice(0, 4);
  $("next").innerHTML = L.length
    ? L.map((x) => `<a class="card" style="border-top:5px solid ${BR[b].c}" href="#courses"><b>${esc(x.n)}</b><div class="mute small">Semester ${s} · ${x.cr} credits</div></a>`).join("")
    : `<div class="card">All subjects in semester ${s} are done. Brilliant work!</div>`;
}

// ---------- Courses view ----------
function courses() {
  $("v-courses").style.setProperty("--c", BR[vb].c);
  $("brs").innerHTML = ALL.map((k) => `<button class="bt${k === vb ? " on" : ""}" style="--c:${BR[k].c}" data-b="${k}">${k}</button>`).join("");
  $("sems").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
    `<button class="sm${n === vs ? " on" : ""}" data-s="${n}" aria-label="Semester ${n}"><small>Sem</small>${n}${st.user.branch === vb && st.sems.includes(n) ? "<i title='Enrolled'></i>" : ""}</button>`
  ).join("");

  const L = subjects(vb, vs), [d, t] = prog(vb, vs);
  $("semT").textContent = `${BR[vb].n} · Semester ${vs}`;
  $("semS").textContent = `${t} subjects · ${L.reduce((a, x) => a + x.cr, 0)} credits · ${d} completed${vs <= 2 ? " · common first-year subjects" : ""}`;
  $("semP").style.width = (d / t) * 100 + "%";

  $("subs").innerHTML = L.map((x) => {
    const k = key(vb, vs, x.n);
    return `<div class="card sub">
      <div class="top"><h3>${esc(x.n)}</h3><span class="tag">${x.cr} credits</span></div>
      <div class="vids">
        <a href="${yt(x.n + " NPTEL lectures")}" target="_blank" rel="noopener"><span class="play"></span>NPTEL lecture series</a>
        <a href="${yt(x.n + " one shot revision")}" target="_blank" rel="noopener"><span class="play"></span>One-shot quick revision</a>
        <a href="${yt(x.n + " full course for engineering")}" target="_blank" rel="noopener"><span class="play"></span>Full course playlist</a>
      </div>
      <label class="done"><input type="checkbox" data-k="${esc(k)}"${st.done[k] ? " checked" : ""}>Mark as completed</label>
    </div>`;
  }).join("");
}

$("brs").addEventListener("click", (e) => { const b = e.target.closest("[data-b]"); if (b) { vb = b.dataset.b; courses(); } });
$("sems").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) { vs = +b.dataset.s; courses(); } });
$("subs").addEventListener("change", (e) => {
  const k = e.target.dataset.k;
  if (!k) return;
  if (e.target.checked) st.done[k] = 1; else delete st.done[k];
  save();
  courses();
});

// ---------- Enrollment view ----------
function enroll() {
  const b = st.user.branch;
  $("eSub").textContent = `Branch: ${BR[b].n}. Enroll in semesters to add them to your dashboard progress.`;
  $("eSems").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
    const on = st.sems.includes(n), L = subjects(b, n);
    return `<div class="card ec" style="--c:${BR[b].c}"><span class="big">S${n}</span><b>Semester ${n}</b>
      <span class="mute small">${L.length} subjects · ${L.reduce((a, x) => a + x.cr, 0)} credits</span>
      <button class="btn${on ? " on" : ""}" data-e="${n}">${on ? "✓ Enrolled" : "Enroll"}</button></div>`;
  }).join("");
  $("eAdd").innerHTML = ADD.map((a, i) => {
    const on = st.add.includes(a.n);
    return `<div class="card ec addon" style="--c:${a.c}"><b>${esc(a.n)}</b><span class="mute small">${esc(a.d)}</span>
      <span class="tag">${esc(a.w)}</span>
      <button class="btn${on ? " on" : ""}" data-a="${i}">${on ? "✓ Enrolled" : "Enroll"}</button></div>`;
  }).join("");
}

$("v-enroll").addEventListener("click", (e) => {
  const s = e.target.closest("[data-e]"), a = e.target.closest("[data-a]");
  if (s) {
    const n = +s.dataset.e;
    st.sems = st.sems.includes(n) ? st.sems.filter((x) => x !== n) : [...st.sems, n].sort((x, y) => x - y);
  } else if (a) {
    const n = ADD[+a.dataset.a].n;
    st.add = st.add.includes(n) ? st.add.filter((x) => x !== n) : [...st.add, n];
  } else return;
  save();
  enroll();
});

// ---------- Placements view ----------
function placements() {
  // Count how many companies ask for each skill
  const cnt = {};
  CO.forEach((c) => c.s.forEach((s) => (cnt[s] = (cnt[s] || 0) + 1)));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 9), mx = top[0][1];

  $("dem").innerHTML = `<b>Most requested skills (out of ${CO.length} companies)</b>` +
    top.map(([k, v]) => `<button data-k="${esc(k)}" class="${k === skill ? "on" : ""}" aria-pressed="${k === skill}">
      <span>${esc(k)}</span><span class="tr"><i style="width:${(v / mx) * 100}%"></i></span><span>${v}</span></button>`).join("");

  $("types").innerHTML = ["All", "Product", "Service", "Core", "Consulting"]
    .map((t) => `<button class="bt${t === typ ? " on" : ""}" style="--c:var(--blue)" data-t="${t}">${t}</button>`).join("");

  const q = $("q").value.trim().toLowerCase(), mine = st.user.branch;
  const L = CO.filter((c) =>
      (typ === "All" || c.t === typ) &&
      (!skill || c.s.includes(skill)) &&
      (!q || c.n.toLowerCase().includes(q) || c.s.some((s) => s.toLowerCase().includes(q))))
    .sort((a, b) => b.b.includes(mine) - a.b.includes(mine));

  $("pcount").textContent = `${L.length} compan${L.length === 1 ? "y" : "ies"}${skill ? ` asking for ${skill}` : ""} · ones hiring your branch (${mine}) come first`;

  $("cos").innerHTML = L.length
    ? L.map((c) => `<div class="card co">${c.b.includes(mine) ? '<span class="yours">Hires ' + mine + "</span>" : ""}
        <div class="hd"><div class="mono" style="background:${c.c}">${esc(c.n.replace(/[^A-Z]/g, "").slice(0, 2) || c.n[0])}</div>
          <div><h3>${esc(c.n)}</h3><span class="mute small">${c.t} · ${c.b.length === 6 ? "All branches" : c.b.join(", ")}</span></div></div>
        <div><b class="small">Preferred skills</b><div class="sk">${c.s.map((s) => `<span class="${s === skill || (q && s.toLowerCase().includes(q)) ? "hit" : ""}">${esc(s)}</span>`).join("")}</div></div>
        <p class="rounds"><b>Typical process:</b> ${esc(c.r)}</p></div>`).join("")
    : `<div class="card">No companies match. Try clearing the search or skill filter.</div>`;
}

$("dem").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { skill = skill === b.dataset.k ? null : b.dataset.k; placements(); } });
$("types").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) { typ = b.dataset.t; placements(); } });
$("q").addEventListener("input", placements);

// ---------- Simple hash router ----------
function route() {
  if (!st.user) return;
  const v = (location.hash || "#home").slice(1);
  const ok = ["home", "courses", "enroll", "placements"].includes(v) ? v : "home";
  document.querySelectorAll(".view").forEach((x) => x.classList.toggle("on", x.id === "v-" + ok));
  document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + ok));
  ({ home, courses, enroll, placements })[ok]();
  scrollTo(0, 0);
}
addEventListener("hashchange", route);

// ---------- Start-up: load course data from the server ----------
async function init() {
  try {
    const r = await fetch("/api/catalog");
    if (!r.ok) throw new Error("HTTP " + r.status);
    const data = await r.json();
    BR = data.branches; COMMON = data.common; S = data.subjects; ADD = data.addons; CO = data.companies;
    ALL = Object.keys(BR);
  } catch (e) {
    $("srvNote").innerHTML = "<b>Server not running.</b> Open a terminal in this folder, run <code>node server.js</code>, then visit http://localhost:3000";
    $("srvNote").style.color = "var(--coral)";
    return;
  }
  $("srvNote").textContent = "Demo login: any details work. Your progress is saved on the Learnify server.";
  fillLoginForm();
  loadLocal();
  if (st.user) start();
}

init();
