(function initThemeEarly() {
  try {
    var stored = localStorage.getItem("theme");
    if (stored) document.documentElement.dataset.theme = stored;
  } catch (e) { /* stockage indisponible */ }
})();

const API = {
  token() { return localStorage.getItem("token"); },
  logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    location.href = "/index.html";
  },
  async get(path) {
    const res = await fetch(path, { headers: { Authorization: "Bearer " + this.token() } });
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expirée, veuillez vous reconnecter.");
    }
    if (res.status === 403) {
      location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  },
  async post(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + this.token(),
        "Content-Type": "application/json"
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expirée, veuillez vous reconnecter.");
    }
    if (res.status === 403) {
      location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  },
  async put(path, body) {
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
      location.href = "/dashboard.html";
      throw new Error("Accès refusé.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || ("Erreur " + res.status));
    }
    return data;
  }
};

function requireAuth() {
  if (!API.token()) location.href = "/index.html";
}

async function loadUser() {
  try {
    const u = await API.get("/api/account");
    const el = document.getElementById("user");
    if (el) el.textContent = u.nom + " (" + u.email + ")";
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

function configureNavigation(role) {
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

  document.querySelectorAll('[data-role="admin"]').forEach(function (el) {
    el.classList.toggle("hidden", role !== "ADMIN");
  });
  document.querySelectorAll('[data-role="direction"]').forEach(function (el) {
    el.classList.toggle("hidden", role === "COMMERCIAL");
  });

  const badge = document.getElementById("alertBadge");
  if (badge) badge.classList.toggle("hidden", role === "COMMERCIAL");
}

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function num(v) {
  if (typeof v === "number") {
    return v.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  }
  return v == null ? "" : v;
}

function showError(el, message) {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
}

function clearError(el) {
  if (!el) return;
  el.textContent = "";
  el.classList.add("hidden");
}

function setLoading(el, on) {
  if (!el) return;
  if (on) el.innerHTML = '<div class="loading"><span class="spinner"></span>Chargement…</div>';
}

function renderTable(el, report, opts) {
  opts = opts || {};
  if (!el) return;
  const cols = (report.columns || []).filter(function (c) { return c.type !== "hidden"; });
  const rows = report.rows || [];
  if (!rows.length) {
    el.innerHTML = '<div class="empty">Aucune donnée disponible.</div>';
    return;
  }
  let html = '<div class="table-wrap"><table><thead><tr>';
  html += cols.map(function (c) { return "<th>" + esc(c.label) + "</th>"; }).join("");
  html += "</tr></thead><tbody>";
  rows.forEach(function (r, i) {
    html += "<tr" + (opts.onRowClick ? ' class="clickable" data-i="' + i + '"' : "") + ">";
    cols.forEach(function (c) {
      const isNum = c.type === "number" || c.type === "int";
      html += "<td" + (isNum ? ' class="num"' : "") + ">" + esc(num(r[c.key])) + "</td>";
    });
    html += "</tr>";
  });
  html += "</tbody></table></div>";
  el.innerHTML = html;
  if (opts.onRowClick) {
    el.querySelectorAll("tr[data-i]").forEach(function (tr) {
      tr.addEventListener("click", function () {
        opts.onRowClick(rows[+tr.getAttribute("data-i")]);
      });
    });
  }
}

function niceMax(value) {
  if (value <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(value)));
  const n = value / pow;
  let m;
  if (n <= 1) m = 1; else if (n <= 2) m = 2; else if (n <= 5) m = 5; else m = 10;
  return m * pow;
}

function compact(value) {
  const a = Math.abs(value);
  if (a >= 1e9) return (value / 1e9).toFixed(1) + "G";
  if (a >= 1e6) return (value / 1e6).toFixed(1) + "M";
  if (a >= 1e3) return (value / 1e3).toFixed(1) + "k";
  return String(Math.round(value * 100) / 100);
}

const PALETTE = ["#2563eb", "#22d3ee", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#0ea5e9"];

function renderChart(container, chart) {
  if (!container) return;
  if (!chart || !chart.labels || !chart.labels.length || !chart.series || !chart.series.length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = '<div class="chart-wrap"><canvas></canvas></div>';
  drawChart(container.querySelector("canvas"), chart);
}

function drawChart(canvas, chart) {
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

function drawAxes(ctx, w, h, chart, type) {
  const series = chart.series[0];
  const data = (series.data || []).map(function (x) { return Number(x) || 0; });
  const labels = chart.labels || [];
  const padL = 58, padR = 16, padT = 30, padB = 62;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  let max = Math.max.apply(null, data.concat([1]));
  max = niceMax(max);

  ctx.strokeStyle = cssVar("--chart-grid", "#dde5f6");
  ctx.fillStyle = cssVar("--chart-text", "#42548c");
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
    ctx.fillText(compact(max * i / steps), padL - 8, y);
  }

  const n = Math.max(labels.length, 1);
  const slot = plotW / n;

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  labels.forEach(function (lab, i) {
    const cx = padL + slot * i + slot / 2;
    ctx.save();
    ctx.translate(cx, padT + plotH + 8);
    if (labels.length > 7) { ctx.rotate(-Math.PI / 6); ctx.textAlign = "right"; }
    ctx.fillStyle = cssVar("--chart-text", "#42548c");
    const text = String(lab);
    ctx.fillText(text.length > 16 ? text.slice(0, 15) + "…" : text, 0, 0);
    ctx.restore();
  });

  if (type === "line") {
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach(function (v, i) {
      const x = padL + slot * i + slot / 2;
      const y = padT + plotH - (plotH * v / max);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    data.forEach(function (v, i) {
      const x = padL + slot * i + slot / 2;
      const y = padT + plotH - (plotH * v / max);
      ctx.beginPath();
      ctx.fillStyle = "#2563eb";
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const barW = Math.min(44, slot * 0.6);
    data.forEach(function (v, i) {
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

function drawPie(ctx, w, h, chart) {
  const series = chart.series[0];
  const data = (series.data || []).map(function (x) { return Math.max(0, Number(x) || 0); });
  const labels = chart.labels || [];
  const total = data.reduce(function (a, b) { return a + b; }, 0);
  const cx = w * 0.30;
  const cy = h * 0.52;
  const r = Math.min(w * 0.24, h * 0.38);

  if (total <= 0) {
    ctx.fillStyle = cssVar("--chart-text", "#42548c");
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Aucune donnée", cx, cy);
    return;
  }

  let start = -Math.PI / 2;
  data.forEach(function (v, i) {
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
  labels.forEach(function (lab, i) {
    const lx = cx + r + 28;
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fillRect(lx, ly - 6, 12, 12);
    ctx.fillStyle = cssVar("--chart-label", "#26346b");
    const txt = String(lab).slice(0, 22) + "  (" + compact(data[i]) + ")";
    ctx.fillText(txt, lx + 18, ly);
    ly += 18;
  });
}

function renderReport(tableEl, chartEl, titleEl, report, tableOpts) {
  if (titleEl && report.title) titleEl.textContent = report.title;
  renderTable(tableEl, report, tableOpts);
  if (chartEl) renderChart(chartEl, report.chart);
}

function buildQuery(params) {
  const parts = [];
  for (const key in params) {
    const v = params[key];
    if (v !== undefined && v !== null && v !== "") {
      parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(v));
    }
  }
  return parts.length ? ("?" + parts.join("&")) : "";
}

function exportCsv(report, filename) {
  if (!report) return;
  const cols = (report.columns || []).filter(function (c) { return c.type !== "hidden"; });
  const rows = report.rows || [];
  function cell(v) {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  let out = cols.map(function (c) { return cell(c.label); }).join(";") + "\r\n";
  rows.forEach(function (r) {
    out += cols.map(function (c) { return cell(r[c.key]); }).join(";") + "\r\n";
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

function setOptions(select, items, placeholder) {
  if (!select) return;
  const current = select.value;
  select.innerHTML = placeholder !== undefined ? '<option value="">' + esc(placeholder) + "</option>" : "";
  (items || []).forEach(function (it) {
    const o = document.createElement("option");
    o.value = it.id;
    o.textContent = it.name;
    select.appendChild(o);
  });
  if (current) select.value = current;
}

function cssVar(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch (e) { /* ignore */ }
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = theme === "dark" ? "Thème clair" : "Thème sombre";
}

function toggleTheme() {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
}

async function refreshAlertBadge() {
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

function bindLogout() {
  const el = document.getElementById("logout");
  if (el) el.onclick = function () { API.logout(); };

  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    applyTheme(currentTheme());
    themeBtn.onclick = toggleTheme;
  }

  refreshAlertBadge();
  if (!window.__alertPoll) {
    window.__alertPoll = setInterval(refreshAlertBadge, 60000);
  }
}
