const $ = (id) => document.getElementById(id);

const state = { headers: [{k:"Accept", v:"application/json"}], presets: [] };
let es = null;

function escapeHtml(s){ return (s||"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"); }

function renderHeaders(){
  const host = $("headers");
  host.innerHTML = "";
  state.headers.forEach((h, idx) => {
    const row = document.createElement("div");
    row.className = "kvRow";
    row.innerHTML = `
      <input class="input" placeholder="Header" value="${escapeHtml(h.k)}" data-idx="${idx}" data-kind="k">
      <input class="input" placeholder="Value" value="${escapeHtml(h.v)}" data-idx="${idx}" data-kind="v">
      <button class="btn ghost small" data-idx="${idx}">Del</button>
    `;
    host.appendChild(row);
  });

  host.querySelectorAll("input").forEach(inp => {
    inp.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      const kind = e.target.dataset.kind;
      state.headers[i][kind] = e.target.value;
    });
  });
  host.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.target.dataset.idx);
      state.headers.splice(i, 1);
      if (state.headers.length === 0) state.headers = [{k:"Accept", v:"application/json"}];
      renderHeaders();
    });
  });
}

function collectHeaders(){
  const out = {};
  state.headers.forEach(({k,v}) => {
    const kk = (k||"").trim();
    if (!kk) return;
    out[kk] = v ?? "";
  });

  const authMode = $("authMode").value;
  const authValue = $("authValue").value.trim();
  const authKey = $("authKey").value.trim();

  if (authMode === "bearer" && authValue) out["Authorization"] = authValue.startsWith("Bearer ") ? authValue : ("Bearer " + authValue);
  if (authMode === "header" && authKey && authValue) out[authKey] = authValue;

  return out;
}

function prettyBody(body, headers){
  const ct = (headers && (headers["Content-Type"] || headers["content-type"])) || "";
  const b = body || "";
  if (ct.toLowerCase().includes("application/json")) { try { return JSON.stringify(JSON.parse(b), null, 2);} catch(e){} }
  try { return JSON.stringify(JSON.parse(b), null, 2);} catch(e) {}
  return b;
}

async function send(){
  $("respMeta").textContent = "Sending...";
  $("respHeaders").textContent = "";
  $("respBody").textContent = "";

  const req = {
    method: $("method").value,
    url: $("url").value.trim(),
    headers: collectHeaders(),
    body: $("body").value,
    timeoutMs: 20000,
  };

  const res = await fetch("/api/send", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(req) });
  if (!res.ok) { $("respMeta").textContent = "Error: " + await res.text(); return; }
  const data = await res.json();

  if (!data.ok) { $("respMeta").textContent = "Error: " + (data.error || "unknown"); return; }
  $("respMeta").textContent = `${data.status} • ${data.durationMs}ms`;
  $("respHeaders").textContent = JSON.stringify(data.headers, null, 2);
  $("respBody").textContent = prettyBody(data.body, data.headers);
}

// Presets
function shorten(s){ return !s ? "" : (s.length > 42 ? s.slice(0,39) + "…" : s); }

async function loadPresets(){
  const res = await fetch("/api/presets");
  state.presets = await res.json();
  const sel = $("presetSelect");
  sel.innerHTML = '<option value="">Load preset…</option>';
  state.presets.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.method} ${shorten(p.url)})`;
    sel.appendChild(opt);
  });
}

function applyPreset(p){
  $("method").value = p.method || "GET";
  $("url").value = p.url || "";
  $("body").value = p.body || "";
  $("authMode").value = p.authMode || "none";
  $("authKey").value = p.authKey || "";
  $("authValue").value = p.authValue || "";
  state.headers = Object.entries(p.headers || {}).map(([k,v]) => ({k, v}));
  if (state.headers.length === 0) state.headers = [{k:"Accept", v:"application/json"}];
  renderHeaders();
}

async function savePreset(){
  const name = prompt("Preset name?", "Default");
  if (!name) return;
  const payload = {
    name,
    method: $("method").value,
    url: $("url").value.trim(),
    headers: collectHeaders(),
    body: $("body").value,
    authMode: $("authMode").value,
    authKey: $("authKey").value,
    authValue: $("authValue").value,
  };
  const res = await fetch("/api/presets", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(payload) });
  if (!res.ok) { alert(await res.text()); return; }
  await res.json();
  await loadPresets();
  alert("Saved.");
}

// Discover modal
function openModal(){ $("modal").classList.remove("hidden"); if (!es) startSSE(); }
function closeModal(){ $("modal").classList.add("hidden"); }

function addFeed(kind, message, meta){
  const row = document.createElement("div");
  row.className = "feedRow";
  row.innerHTML = `<div class="pill">${escapeHtml(kind)}</div><div><div>${escapeHtml(message)}</div>${meta?`<div class="meta">${escapeHtml(JSON.stringify(meta))}</div>`:""}</div>`;
  $("discoverFeed").prepend(row);
}

function addChip(label, onClick){
  const chip = document.createElement("button");
  chip.className = "chip";
  chip.textContent = label;
  chip.addEventListener("click", onClick);
  $("chips").appendChild(chip);
}

function startSSE(){
  es = new EventSource("/api/discover/events");
  es.onmessage = (m) => {
    const ev = JSON.parse(m.data);
    addFeed(ev.kind, ev.message, ev.meta);
    if (ev.kind === "suggestion" && ev.meta) {
      $("chips").innerHTML = "";
      if (ev.meta.api_base) addChip("Use API base", () => { $("url").value = ev.meta.api_base; closeModal(); });
      if (ev.meta.docs_url) addChip("Open docs", () => window.open(ev.meta.docs_url, "_blank"));
      if (ev.meta.auth) addChip("Set Bearer", () => { $("authMode").value = "bearer"; closeModal(); });
      if (ev.meta.openapi_source) addChip("Copy OpenAPI source", () => navigator.clipboard.writeText(ev.meta.openapi_source));
      if (ev.meta.openapi_url) addChip("Copy OpenAPI URL", () => navigator.clipboard.writeText(ev.meta.openapi_url));
    }
  };
}

async function startDiscover(){
  $("discoverFeed").innerHTML = ""; $("chips").innerHTML = "";
  const target = $("discoverTarget").value.trim();
  const res = await fetch("/api/discover/start", { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({target}) });
  if (!res.ok) addFeed("error", await res.text());
}
async function stopDiscover(){ await fetch("/api/discover/stop", {method:"POST"}); }

$("btnAddHeader").addEventListener("click", () => { state.headers.push({k:"", v:""}); renderHeaders(); });
$("btnSend").addEventListener("click", send);
$("btnSavePreset").addEventListener("click", savePreset);
$("presetSelect").addEventListener("change", () => { const id = $("presetSelect").value; const p = state.presets.find(x => x.id === id); if (p) applyPreset(p); });
$("btnDiscover").addEventListener("click", openModal);
$("btnClose").addEventListener("click", closeModal);
$("btnStartDiscover").addEventListener("click", startDiscover);
$("btnStopDiscover").addEventListener("click", stopDiscover);

renderHeaders();
loadPresets();
