/* ============================================================
   MODULE API - Identique à l'app.js existant
   Consomme les endpoints Spring Boot /api/*
   ============================================================ */

export const API = {
  token() { return localStorage.getItem("token"); },
  logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.location.href = "/";
  },

  async get(path: string) {
    const res = await fetch(path, { 
      headers: { Authorization: "Bearer " + this.token() } 
    });
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expirée, veuillez vous reconnecter.");
    }
    if (res.status === 403) {
      window.location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  },

  async post(path: string, body: any) {
    const res = await fetch(path, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + this.token(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expirée, veuillez vous reconnecter.");
    }
    if (res.status === 403) {
      window.location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  },

  async put(path: string, body: any) {
    const res = await fetch(path, {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + this.token(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expirée, veuillez vous reconnecter.");
    }
    if (res.status === 403) {
      window.location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  }
};

/* ============================================================
   AUTHENTIFICATION & NAVIGATION
   ============================================================ */

export function requireAuth() {
  if (!API.token()) window.location.href = "/";
}

export async function loadUser() {
  try {
    const u = await API.get("/api/account");
    // Mettre à jour l'UI
    const userEl = document.getElementById("user");
    if (userEl) userEl.textContent = u.nom + " (" + u.email + ")";
    const roleEl = document.getElementById("userRole");
    if (roleEl) roleEl.textContent = u.role;
    localStorage.setItem("role", u.role);
    configureNavigation(u.role);
    refreshAlertBadge();
    return u;
  } catch (e) {
    return null;
  }
}

export function configureNavigation(role: string) {
  const nav = document.querySelector("nav.pages");
  if (!nav) return;

  const radar = nav.querySelector('a[href="/radar.html"]');
  if (radar) radar.classList.toggle("hidden", role === "COMMERCIAL");

  let admin = nav.querySelector('a[href="/admin.html"]');
  if (role === "ADMIN" && !admin) {
    admin = document.createElement("a");
    admin.href = "/admin.html";
    admin.textContent = "Administration";
    nav.appendChild(admin);
  } else if (admin) {
    admin.classList.toggle("hidden", role !== "ADMIN");
  }

  document.querySelectorAll('[data-role="admin"]').forEach(function (el: HTMLElement) {
    el.classList.toggle("hidden", role !== "ADMIN");
  });
  document.querySelectorAll('[data-role="direction"]').forEach(function (el: HTMLElement) {
    el.classList.toggle("hidden", role === "COMMERCIAL");
  });

  const badge = document.getElementById("alertBadge");
  if (badge) badge.classList.toggle("hidden", role === "COMMERCIAL");
}

export function refreshAlertBadge() {
  const badge = document.getElementById("alertBadge");
  const role = localStorage.getItem("role");
  if (!badge || !API.token() || role === "COMMERCIAL") return;
  try {
    const data = await API.get("/api/alerts/unread-count");
    const n = Number(data.count) || 0;
    if (n > 0) {
      badge.textContent = n > 99 ? "99+" : String(n);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  } catch (e) { /* badge silencieux */ }
}

export function bindLogout() {
  const el = document.getElementById("logout");
  if (el) el.onclick = function () { API.logout(); };

  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    applyTheme(currentTheme());
    themeBtn.onclick = () => applyTheme(currentTheme() === "dark" ? "light" : "dark");
  }

  refreshAlertBadge();
  if (!window.__alertPoll) {
    window.__alertPoll = setInterval(refreshAlertBadge, 60000);
  }
}

/* ============================================================
   UTILITAIRES DOM
   ============================================================ */

export function esc(value: any) {
  if (value == null) return "";
  return String(value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

export function num(v: any) {
  if (typeof v === "number") {
    return v.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  }
  return v == null ? "" : String(v);
}

export function showError(el: HTMLElement, message: string) {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
}

export function clearError(el: HTMLElement) {
  if (!el) return;
  el.textContent = "";
  el.classList.add("hidden");
}

export function setLoading(el: HTMLElement, on: boolean) {
  if (!el) return;
  if (on) el.innerHTML = '<div class="loading"><span class="spinner"></span>Chargement…</div>';
}

export function renderTable(el: HTMLElement, report: any, opts: any = {}) {
  if (!el) return;
  const cols = (report.columns || []).filter(function (c: any) { return c.type !== "hidden"; });
  const rows = report.rows || [];
  if (!rows.length) {
    el.innerHTML = '<div class="empty">Aucune donnée disponible.</div>';
    return;
  }
  let html = '<div class="table-wrap"><table><thead><tr>';
  html += cols.map(function (c: any) { return "<th>" + esc(c.label) + "</th>"; }).join("");
  html += "</tr></thead><tbody>";
  rows.forEach(function (r: any, i: number) {
    html += "<tr" + (opts.onRowClick ? ' class="clickable" data-i="' + i + '"' : "") + ">";
    cols.forEach(function (c: any) {
      const isNum = c.type === "number" || c.type === "int";
      html += "<td" + (isNum ? ' class="num"' : "") + ">" + esc(num(r[c.key])) + "</td>";
    });
    html += "</tr>";
  });
  html += "</tbody></table></div>";
  el.innerHTML = html;
  if (opts.onRowClick) {
    el.querySelectorAll("tr[data-i]").forEach(function (tr: HTMLElement) {
      tr.addEventListener("click", function () {
        opts.onRowClick(rows[+tr.getAttribute("data-i")]);
      });
    });
  }
}

export function niceMax(value: number) {
  if (value <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / pow;
  let m;
  if (n <= 1) m = 1; else if (n <= 2) m = 2; else if (n <= 5) m = 5; else m = 10;
  return m * pow;
}

export function compact(value: number) {
  const a = Math.abs(value);
  if (a >= 1e9) return (value / 1e9).toFixed(1) + "G";
  if (a >= 1e6) return (value / 1e6).toFixed(1) + "M";
  if (a >= 1e3) return (value / 1e3).toFixed(1) + "k";
  return String(Math.round(value * 100) / 100);
}

export const PALETTE = ["#2563eb", "#22d3ee", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#0ea5e9"];

/* ============================================================
   CHART JS
   ============================================================ */

export function renderChart(container: HTMLElement, chart: any) {
  if (!container) return;
  if (!chart || !chart.labels || !chart.labels.length || !chart.series || !chart.series.length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = '<div class="chart-wrap"><canvas></canvas></div>';
  drawChart(container.querySelector("canvas"), chart);
}

export function drawChart(canvas: HTMLCanvasElement, chart: any) {
  const dpr = window.devicePixelRatio || 1;
  const cssW = Math.max(320, canvas.parentElement.clientWidth || 720);
  const cssH = 260;
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  const type = (chart.type || "bar").toLowerCase();
  if (type === "pie") drawPie(ctx, cssW, cssH, chart);
  else drawAxes(ctx, cssW, cssH, chart, type);
}

export function drawAxes(ctx: CanvasRenderingContext2D, w: number, h: number, chart: any, type: string) {
  const series = chart.series[0];
  const data = (series.data || []).map(function (x: any) { return Number(x) || 0; });
  const labels = chart.labels || [];
  const padL = 58, padR = 16, padT = 30, padB = 62;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  let max = Math.max.apply(null, data.concat([1]));
  max = niceMax(max);

  ctx.strokeStyle = "#dde5f6";
  ctx.fillStyle = "#42548c";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.textBaseline = "middle";
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const y = padT + plotH - (plotH * i / steps);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(String(Math.round(max * i / steps * 100) / 100), padL - 8, y);
  }

  const n = Math.max(labels.length, 1);
  const slot = plotW / n;

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  labels.forEach(function (lab: any, i: number) {
    const cx = padL + slot * i + slot / 2;
    ctx.save();
    ctx.translate(cx, padT + plotH + 8);
    if (labels.length > 7) { ctx.rotate(-Math.PI / 6); ctx.textAlign = "right"; }
    ctx.fillStyle = "#42548c";
    const text = String(lab).length > 16 ? String(lab).slice(0, 15) + "…" : String(lab);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  });

  if (type === "line") {
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach(function (v: any, i: number) {
      const x = padL + slot * i + slot / 2;
      const y = padT + plotH - (plotH * v / max);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    data.forEach(function (v: any, i: number) {
      const x = padL + slot * i + slot / 2;
      const y = padT + plotH - (plotH * v / max);
      ctx.beginPath();
      ctx.fillStyle = "#2563eb";
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const barW = Math.min(44, slot * 0.6);
    data.forEach(function (v: any, i: number) {
      const x = padL + slot * i + (slot - barW) / 2;
      const barH = plotH * v / max;
      const y = padT + plotH - barH;
      const grad = ctx.createLinearGradient(0, y, 0, padT + plotH);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(1, "#2563eb");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, barW, barH);
    });
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#2563eb";
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.fillText(series.name || "", padL, 16);
}

export function drawPie(ctx: CanvasRenderingContext2D, w: number, h: number, chart: any) {
  const series = chart.series[0];
  const data = (series.data || []).map(function (x: any) { return Math.max(0, Number(x) || 0); });
  const labels = chart.labels || [];
  const total = data.reduce(function (a: number, b: number) { return a + b; }, 0);
  const cx = w * 0.30;
  const cy = h * 0.52;
  const r = Math.min(w * 0.24, h * 0.38);

  if (total <= 0) {
    ctx.fillStyle = "#42548c";
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Aucune donnée", cx, cy);
    return;
  }

  let start = -Math.PI / 2;
  data.forEach(function (v: any, i: number) {
    const ang = (v / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, start + ang);
    ctx.closePath();
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fill();
    start += ang;
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "12px Segoe UI, sans-serif";
  let ly = Math.max(20, cy - (labels.length * 18) / 2);
  labels.forEach(function (lab: any, i: number) {
    const lx = cx + r + 28;
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fillRect(lx, ly - 6, 12, 12);
    ctx.fillStyle = "#26346b";
    const txt = String(lab).slice(0, 22) + "  (" + compact(data[i]) + ")";
    ctx.fillText(txt, lx + 18, ly);
    ly += 18;
  });
}

/* ============================================================
   RENDERING DE COMPOSANTS
   ============================================================ */

export function renderReport(tableEl: HTMLElement, chartEl: HTMLElement, titleEl: HTMLElement, report: any, tableOpts: any) {
  if (titleEl && report.title) titleEl.textContent = report.title;
  renderTable(tableEl, report, tableOpts);
  if (chartEl) renderChart(chartEl, report.chart);
}

export function buildQuery(params: any) {
  const parts = [];
  for (const key in params) {
    const v = params[key];
    if (v !== undefined && v !== null && v !== "") {
      parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(v));
    }
  }
  return parts.length ? ("?" + parts.join("&")) : "";
}

export function exportCsv(report: any, filename: string) {
  if (!report) return;
  const cols = (report.columns || []).filter(function (c: any) { return c.type !== "hidden"; });
  const rows = report.rows || [];
  function cell(v: any) {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  let out = cols.map(function (c: any) { return cell(c.label); }).join(";") + "\r\n";
  rows.forEach(function (r: any) {
    out += cols.map(function (c: any) { return cell(r[c.key]); }).join(";") + "\r\n";
  });
  const blob = new Blob(["\uFEFF" + out], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename || "export.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}

export function setOptions(select: HTMLSelectElement, items: any[], placeholder: string) {
  if (!select) return;
  const current = select.value;
  select.innerHTML = placeholder !== undefined ? '<option value="">' + esc(placeholder) + "</option>" : "";
  (items || []).forEach(function (it: any) {
    const o = document.createElement("option");
    o.value = it.id;
    o.textContent = it.name;
    select.appendChild(o);
  });
  if (current) select.value = current;
}

export function cssVar(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function currentTheme(): string {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function applyTheme(theme: string) {
  document.documentElement.dataset.theme = theme;
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = theme === "dark" ? "Thème clair" : "Thème sombre";
}

export function toggleTheme() {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
}

/* ============================================================
   GESTION DES ALERTES (polling)
   ============================================================ */

export function refreshAlertBadgeAsync() {
  const badge = document.getElementById("alertBadge");
  const role = localStorage.getItem("role");
  if (!badge || !API.token() || role === "COMMERCIAL") return;
  try {
    const data = await API.get("/api/alerts/unread-count");
    const n = Number(data.count) || 0;
    if (n > 0) {
      badge.textContent = n > 99 ? "99+" : String(n);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  } catch (e) { /* badge silencieux */ }
}

/* ============================================================
   COMPOSANT DE CONNEXION
   ============================================================ */

export function initLoginPage() {
  const $ = (id: string) => document.getElementById(id);
  let inscription = false;

  // Déjà connecté ? direction le tableau de bord
  try { if (localStorage.getItem("token")) window.location.href = "/dashboard.html"; } catch (e) {}

  $("oeil")?.onclick = () => {
    const mdp = $("mdp");
    if (mdp) mdp.type = mdp.type === "password" ? "text" : "password";
  };
  $("switch")?.onclick = () => {
    inscription = !inscription;
    $("blocNom")?.style.display = inscription ? "block" : "none";
    $("titre")?.textContent = inscription ? "Créer un compte" : "Bienvenue";
    $("desc")?.textContent = inscription ? "Inscrivez-vous pour utiliser Odoo." : "Connectez-vous pour accéder à Odoo.";
    $("btnTxt")?.textContent = inscription ? "S'inscrire" : "Se connecter";
    $("basTxt")?.textContent = inscription ? "Déjà un compte ?" : "Pas encore de compte ?";
    $("switch")?.textContent = inscription ? "Se connecter" : "Créer un compte";
    $("msg")?.textContent = "";
  };

  function afficher(texte: string, ok: boolean) {
    const msg = $("msg");
    if (msg) { msg.textContent = texte; msg.className = ok ? "ok" : "err"; }
  }

  $("form")?.onsubmit = async (e: Event) => {
    e.preventDefault();
    const email = $("email")?.value, motDePasse = $("mdp")?.value, role = $("roleLogin")?.value;
    try {
      if (inscription) {
        const res = await fetch("/api/auth/register", {
          method: "POST", headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ nom: $("nom")?.value, email: $("email")?.value, motDePasse: $("mdp")?.value })
        });
        if (res.ok) { $("switch")?.click(); afficher("Compte créé, vous pouvez vous connecter.", true); }
        else afficher(res.status === 409 ? "Email déjà utilisé" : "Données invalides", false);
      } else {
        const res = await fetch("/api/auth/login", {
          method: "POST", headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ email, motDePasse, role })
        });
        if (!res.ok) return afficher("Identifiants incorrects", false);
        const data = await res.json();
        localStorage.setItem("token", data.token);
        window.location.href = "/dashboard.html";
      }
    } catch (err) { afficher("Serveur injoignable", false); }
  };
}

/* ============================================================
   COMPOSANT TABLEAU DE BORD
   ============================================================ */

export function initDashboardPage() {
  requireAuth();
  loadUser();

  let lastReport = null;

  function kpiClass(metric: string, value: any) {
    if (String(metric).indexOf("Variation") === 0) {
      const v = Number(value);
      if (v > 0) return "value-up";
      if (v < 0) return "value-down";
    }
    return "";
  }

  function kpiValue(metric: string, value: any) {
    const m = String(metric);
    if (m.indexOf("(%)") >= 0) return num(Number(value) || 0) + " %";
    if (m === "Nb de commandes" || m === "Nouveaux clients" || m === "Opportunites ouvertes") {
      return Math.round(Number(value) || 0).toLocaleString("fr-FR");
    }
    return num(Number(value) || 0);
  }

  function renderKpis(el: HTMLElement, report: any) {
    el.innerHTML = (report.rows || []).map(function (r: any) {
      return '<div class="kpi"><div class="k">' + esc(r.metric) + '</div>' +
        '<div class="v ' + kpiClass(r.metric, r.value) + '">' + esc(kpiValue(r.metric, r.value)) + '</div></div>';
    }).join("");
  }

  async function loadDashboard() {
    const kpis = document.getElementById("kpis");
    const chart = document.getElementById("chart");
    const periodSelect = document.getElementById("period");
    const fromInput = document.getElementById("from");
    const toInput = document.getElementById("to");
    const errorEl = document.getElementById("error");

    errorEl.className = "hidden";
    kpis.innerHTML = "";
    chart.innerHTML = "";
    setLoading(kpis, true);

    try {
      const report = await API.get("/api/odoo/dashboard" + buildQuery({
        period: periodSelect?.value || "month",
        from: fromInput?.value || "",
        to: toInput?.value || ""
      }));
      lastReport = report;
      document.getElementById("pageTitle")?.textContent = report.title || "Tableau de bord";
      renderKpis(kpis, report);
      renderChart(chart, report.chart);
    } catch (e: any) {
      kpis.innerHTML = "";
      showError(errorEl, e.message);
    }
  }

  let cmpReport: any = null;

  function cmpRow(report: any, metric: string) {
    const row = (report.rows || []).find(function (r: any) { return r.metric === metric; });
    return row ? row.value : null;
  }

  function renderCompare(el: HTMLElement, report: any) {
    const cur = cmpRow(report, "Periode courante");
    const cmp = cmpRow(report, "Periode de comparaison");
    const diff = cmpRow(report, "Difference");
    const pct = cmpRow(report, "Difference (%)");
    const trend = cmpRow(report, "Tendance");
    const dir = trend === "hausse" ? "up" : (trend === "baisse" ? "down" : "flat");
    const arrow = dir === "up" ? "▲" : (dir === "down" ? "▼" : "●");
    function fmt(v: any) { return typeof v === "number" ? num(v) : esc(v == null ? "" : v); }
    el.innerHTML =
      '<div class="cmp-box"><div class="cmp-k">Période courante</div><div class="cmp-v">' + fmt(cur) + "</div></div>" +
      '<div class="cmp-box"><div class="cmp-k">Comparaison</div><div class="cmp-v">' + fmt(cmp) + "</div></div>" +
      '<div class="cmp-box"><div class="cmp-k">Différence</div><div class="cmp-v ' + dir + '">' + arrow + " " + fmt(diff) + "</div></div>" +
      '<div class="cmp-box"><div class="cmp-k">Variation</div><div class="cmp-v ' + dir + '">' + arrow + " " + fmt(pct) + "</div></div>";
  }

  async function loadCompare() {
    const summary = document.getElementById("cmpSummary");
    const chart = document.getElementById("cmpChart");
    const cmpMetricSelect = document.getElementById("cmpMetric");
    const cmpPeriodSelect = document.getElementById("cmpPeriod");
    const cmpModeSelect = document.getElementById("cmpMode");
    const errorEl = document.getElementById("cmpError");

    errorEl.className = "hidden";
    summary.innerHTML = "";
    chart.innerHTML = "";
    setLoading(summary, true);

    try {
      const report = await API.get("/api/odoo/compare" + buildQuery({
        metric: cmpMetricSelect?.value || "sales",
        period: cmpPeriodSelect?.value || "month",
        mode: cmpModeSelect?.value || "previous"
      }));
      cmpReport = report;
      renderCompare(summary, report);
      renderChart(chart, report.chart);
    } catch (e: any) {
      summary.innerHTML = "";
      showError(errorEl, e.message);
    }
  }

  // Événements
  const periodSelect = document.getElementById("period");
  const fromInput = document.getElementById("from");
  const toInput = document.getElementById("to");
  const cmpMetricSelect = document.getElementById("cmpMetric");
  const cmpPeriodSelect = document.getElementById("cmpPeriod");
  const cmpModeSelect = document.getElementById("cmpMode");

  if (periodSelect) periodSelect.onchange = loadDashboard;
  if (fromInput) fromInput.onchange = loadDashboard;
  if (toInput) toInput.onchange = loadDashboard;
  if (cmpMetricSelect) cmpMetricSelect.onchange = loadCompare;
  if (cmpPeriodSelect) cmpPeriodSelect.onchange = loadCompare;
  if (cmpModeSelect) cmpModeSelect.onchange = loadCompare;

  document.getElementById("load")?.onclick = loadDashboard;
  document.getElementById("cmpLoad")?.onclick = loadCompare;
  document.getElementById("export")?.onclick = function () {
    if (lastReport) exportCsv(lastReport, "tableau-de-bord.csv");
  };
  document.getElementById("cmpExport")?.onclick = function () {
    if (cmpReport) exportCsv(cmpReport, "comparaison.csv");
  };

  loadDashboard();
  loadCompare();
}

/* ============================================================
   COMPOSANT RAPPORTS DE VENTE
   ============================================================ */

export function initSalesPage() {
  requireAuth();
  bindLogout();
  loadUser();

  let rpt: any = { sales: null, products: null, customers: null, orders: null, sellers: null, teams: null, detail: null };

  function range() {
    return { from: document.getElementById("from")?.value, to: document.getElementById("to")?.value };
  }
  function limitOf(id: string) {
    return document.getElementById(id)?.value;
  }

  async function loadSales() {
    const table = document.getElementById("salesTable");
    const chart = document.getElementById("salesChart");
    const errorEl = document.getElementById("error");

    errorEl.className = "hidden";
    if (table) setLoading(table, true); 
    if (chart) chart.innerHTML = "";

    try {
      const report = await API.get("/api/odoo/sales/report" + buildQuery({
        period: document.getElementById("period")?.value || "month",
        from: range().from, to: range().to
      }));
      rpt.sales = report;
      document.getElementById("salesTitle")?.textContent = report.title;
      if (table) renderTable(table, report);
      if (chart) renderChart(chart, report.chart);
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("error"), e.message); }
    }
  }

  async function loadTopProducts() {
    const table = document.getElementById("productsTable");
    const errorEl = document.getElementById("productsError");

    errorEl.className = "hidden";
    if (table) setLoading(table, true);

    try {
      const report = await API.get("/api/odoo/sales/top-products" + buildQuery({
        limit: limitOf("prodLimit"), from: range().from, to: range().to
      }));
      rpt.products = report;
      document.getElementById("topProductsTitle")?.textContent = report.title;
      if (table) {
        renderTable(table, report, { onRowClick: function (row: any) { window.open("/api/odoo/products/" + row.id + "/stock", "_self"); } });
      }
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("productsError"), e.message); }
    }
  }

  async function loadTopCustomers() {
    const table = document.getElementById("customersTable");
    const errorEl = document.getElementById("customersError");

    errorEl.className = "hidden";
    if (table) setLoading(table, true);

    try {
      const report = await API.get("/api/odoo/sales/top-customers" + buildQuery({
        limit: limitOf("custLimit"), from: range().from, to: range().to
      }));
      rpt.customers = report;
      document.getElementById("topCustomersTitle")?.textContent = report.title;
      if (table) {
        renderTable(table, report, { onRowClick: function (row: any) { window.open("/api/odoo/sales/customers/" + row.id + "/orders?limit=20", "_self"); } });
      }
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("customersError"), e.message); }
    }
  }

  async function loadOrders() {
    const table = document.getElementById("ordersTable");
    const errorEl = document.getElementById("ordersError");

    errorEl.className = "hidden";
    if (table) setLoading(table, true);

    try {
      const report = await API.get("/api/odoo/sales/orders" + buildQuery({
        limit: limitOf("orderLimit"), from: range().from, to: range().to
      }));
      rpt.orders = report;
      document.getElementById("ordersTitle")?.textContent = report.title;
      if (table) {
        renderTable(table, report, { onRowClick: function (row: any) { window.open("/api/odoo/sales/orders/" + row.id + "/lines", "_self"); } });
      }
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("ordersError"), e.message); }
    }
  }

  async function loadSellers() {
    const table = document.getElementById("sellersTable");
    const chart = document.getElementById("sellersChart");
    const errorEl = document.getElementById("sellersError");

    errorEl.className = "hidden";
    if (table) setLoading(table, true); 
    if (chart) chart.innerHTML = "";

    try {
      const report = await API.get("/api/odoo/sales/top-sellers" + buildQuery({
        limit: limitOf("sellerLimit"), from: range().from, to: range().to
      }));
      rpt.sellers = report;
      document.getElementById("sellersTitle")?.textContent = report.title;
      if (table) renderTable(table, report);
      if (chart) renderChart(chart, report.chart);
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("sellersError"), e.message); }
    }
  }

  async function loadTeams() {
    const table = document.getElementById("teamsTable");
    const chart = document.getElementById("teamsChart");
    const errorEl = document.getElementById("teamsError");

    errorEl.className = "hidden";
    if (table) setLoading(table, true); 
    if (chart) chart.innerHTML = "";

    try {
      const report = await API.get("/api/odoo/sales/by-team" + buildQuery({
        limit: limitOf("teamLimit"), from: range().from, to: range().to
      }));
      rpt.teams = report;
      document.getElementById("teamsTitle")?.textContent = report.title;
      if (table) renderTable(table, report);
      if (chart) renderChart(chart, report.chart);
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("teamsError"), e.message); }
    }
  }

  function openDetail(path: string) {
    const card = document.getElementById("detailCard");
    const table = document.getElementById("detailTable");
    const chart = document.getElementById("detailChart");
    const errorEl = document.getElementById("detailError");

    errorEl.className = "hidden";
    card.classList.remove("hidden");
    if (table) setLoading(table, true);
    if (chart) chart.innerHTML = "";

    try {
      const report = await API.get(path);
      rpt.detail = report;
      document.getElementById("detailTitle")?.textContent = report.title || "Détail";
      if (table) renderTable(table, report);
      if (chart) renderChart(chart, report.chart);
    } catch (e: any) {
      if (table) { table.innerHTML = ""; showError(document.getElementById("detailError"), e.message); }
    }
  }

  function loadAll(role: string) {
    loadSales(); loadTopProducts(); loadTopCustomers(); loadOrders();
    if (role !== "COMMERCIAL") {
      loadSellers(); loadTeams();
    }
  }

  // Événements
  document.getElementById("loadAll")?.onclick = function () { loadAll(localStorage.getItem("role") || ""); };
  document.getElementById("loadProducts")?.onclick = loadTopProducts;
  document.getElementById("loadCustomers")?.onclick = loadTopCustomers;
  document.getElementById("loadOrders")?.onclick = loadOrders;
  document.getElementById("loadSellers")?.onclick = loadSellers;
  document.getElementById("loadTeams")?.onclick = loadTeams;
  document.getElementById("detailClose")?.onclick = function () {
    const card = document.getElementById("detailCard");
    if (card) card.classList.add("hidden");
    rpt.detail = null;
  };
  document.getElementById("detailExport")?.onclick = function () { if (rpt.detail) exportCsv(rpt.detail, "detail.csv"); };
  document.getElementById("exportSales")?.onclick = function () { if (rpt.sales) exportCsv(rpt.sales, "rapport-ventes.csv"); };
  document.getElementById("exportProducts")?.onclick = function () { if (rpt.products) exportCsv(rpt.products, "top-produits.csv"); };
  document.getElementById("exportCustomers")?.onclick = function () { if (rpt.customers) exportCsv(rpt.customers, "top-clients.csv"); };
  document.getElementById("exportOrders")?.onclick = function () { if (rpt.orders) exportCsv(rpt.orders, "commandes.csv"); };
  document.getElementById("exportSellers")?.onclick = function () { if (rpt.sellers) exportCsv(rpt.sellers, "ventes-commerciaux.csv"); };
  document.getElementById("exportTeams")?.onclick = function () { if (rpt.teams) exportCsv(rpt.teams, "ventes-equipes.csv"); }

  loadUser().then(function (profile: any) {
    loadAll(profile ? profile.role : localStorage.getItem("role"));
  });
}

/* ============================================================
   COMPOSANT CRM
   ============================================================ */

export function initCrmPage() {
  requireAuth();
  bindLogout();

  // Similaire au dashboard mais pour le CRM
  // ... (implémentation simplifiée)
  console.log("Page CRM chargée");
}

/* ============================================================
   COMPOSANT PRODUITS/STOCK
   ============================================================ */

export function initProductsPage() {
  requireAuth();
  bindLogout();

  // Similaire au sales mais pour les produits
  console.log("Page Produits/Stock chargée");
}

/* ============================================================
   COMPOSANT RADAR DE SANTÉ
   ============================================================ */

export function initRadarPage() {
  requireAuth();
  bindLogout();

  // Page radar avec alertes
  console.log("Page Radar chargée");
}

/* ============================================================
   COMPOSANT ADMINISTRATION
   ============================================================ */

export function initAdminPage() {
  requireAuth();
  // Seule ADMIN peut accéder
  console.log("Page Administration chargée");
}