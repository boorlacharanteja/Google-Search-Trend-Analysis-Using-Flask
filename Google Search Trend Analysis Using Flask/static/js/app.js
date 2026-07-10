/* ═══════════════════════════════════════════════
   GOOGLE TRENDS ANALYZER — app.js
═══════════════════════════════════════════════ */

let timeChart    = null;
let regionChart  = null;
let compareChart = null;

Chart.defaults.color       = "#5a607a";
Chart.defaults.borderColor = "#252540";
Chart.defaults.font.family = "'Space Mono', monospace";
Chart.defaults.font.size   = 11;


// ══════════════════════════════════════════════════════════════════════
//  MAIN ANALYSIS
// ══════════════════════════════════════════════════════════════════════
async function runAnalysis() {
  const keyword   = document.getElementById("keyword").value.trim();
  const timeframe = document.getElementById("timeframe").value;
  if (!keyword) { showError("Please enter a keyword first!"); return; }

  setLoading(true);
  clearError();
  hidePlaceholders();

  try {
    const [trendsData, regionData, relatedData] = await Promise.all([
      apiFetch(`/api/trends?keyword=${enc(keyword)}&timeframe=${enc(timeframe)}`),
      apiFetch(`/api/regions?keyword=${enc(keyword)}`),
      apiFetch(`/api/related?keyword=${enc(keyword)}`),
    ]);

    renderTimeChart(trendsData);
    renderRegionChart(regionData);
    renderRelatedTags(relatedData);
    updateStats(trendsData, regionData);
    updateModeBadge(trendsData.demo_mode);

    document.getElementById("stats-strip").classList.remove("hidden");

  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false);
  }
}


// ══════════════════════════════════════════════════════════════════════
//  COMPARE MODE
// ══════════════════════════════════════════════════════════════════════
function toggleCompare() {
  const on = document.getElementById("compare-mode").checked;
  document.getElementById("compare-inputs").classList.toggle("hidden", !on);
}

async function runCompare() {
  const kw1       = document.getElementById("kw1").value.trim();
  const kw2       = document.getElementById("kw2").value.trim();
  const timeframe = document.getElementById("timeframe").value;
  if (!kw1 || !kw2) { showError("Please enter both keywords."); return; }

  setLoading(true);
  clearError();

  try {
    const data = await apiFetch(`/api/compare?kw1=${enc(kw1)}&kw2=${enc(kw2)}&timeframe=${enc(timeframe)}`);
    renderCompareChart(data);
    document.getElementById("card-compare").classList.remove("hidden");
  } catch (err) {
    showError(err.message);
  } finally {
    setLoading(false);
  }
}


// ══════════════════════════════════════════════════════════════════════
//  API HELPER
// ══════════════════════════════════════════════════════════════════════
function enc(s) { return encodeURIComponent(s); }

async function apiFetch(url) {
  const res  = await fetch(url);
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error || "Request failed");
  return json;
}


// ══════════════════════════════════════════════════════════════════════
//  DEMO MODE BADGE
// ══════════════════════════════════════════════════════════════════════
function updateModeBadge(isDemoMode) {
  const badge = document.getElementById("mode-badge");
  if (!badge) return;
  if (isDemoMode) {
    badge.textContent  = "🎭 Demo Mode — Simulated Data";
    badge.style.background = "rgba(245,158,11,0.12)";
    badge.style.borderColor = "rgba(245,158,11,0.35)";
    badge.style.color = "#fbbf24";

    // show demo notice banner if not already shown
    if (!document.getElementById("demo-notice")) {
      const banner = document.createElement("div");
      banner.id = "demo-notice";
      banner.style.cssText = `
        position:fixed; bottom:20px; right:20px; z-index:999;
        background:#1a1a26; border:1px solid rgba(245,158,11,0.4);
        border-left:3px solid #f59e0b; border-radius:10px;
        padding:14px 18px; max-width:300px;
        font-family:'Space Mono',monospace; font-size:11px;
        color:#94a3b8; line-height:1.6; box-shadow:0 8px 32px rgba(0,0,0,0.5);
        animation: slideInRight 0.4s ease;
      `;
      banner.innerHTML = `
        <div style="color:#fbbf24;font-weight:700;margin-bottom:6px">🎭 Running in Demo Mode</div>
        Data is <strong style="color:#e2e8f0">simulated</strong> — Google blocked the IP.<br><br>
        To get real data, add a free <strong style="color:#00e5ff">SerpAPI key</strong> in app.py.<br>
        <a href="https://serpapi.com" target="_blank" style="color:#00e5ff">→ serpapi.com (100 free/month)</a>
        <div style="margin-top:10px;text-align:right">
          <span onclick="this.parentElement.parentElement.remove()" 
            style="cursor:pointer;color:#5a607a;font-size:10px">✕ dismiss</span>
        </div>
      `;
      document.body.appendChild(banner);
    }
  } else {
    badge.textContent = "📡 Live Google Trends Data";
    badge.style.background = "rgba(16,185,129,0.1)";
    badge.style.borderColor = "rgba(16,185,129,0.3)";
    badge.style.color = "#10b981";
  }
}


// ══════════════════════════════════════════════════════════════════════
//  CHART 1 — Interest Over Time
// ══════════════════════════════════════════════════════════════════════
function renderTimeChart(data) {
  const ctx = document.getElementById("timeChart").getContext("2d");
  if (timeChart) timeChart.destroy();

  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, "rgba(0,229,255,0.25)");
  grad.addColorStop(1, "rgba(0,229,255,0.0)");

  timeChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [{
        label:            `"${data.keyword}"`,
        data:             data.values,
        borderColor:      "#00e5ff",
        backgroundColor:  grad,
        borderWidth:      2,
        fill:             true,
        tension:          0.4,
        pointRadius:      2,
        pointHoverRadius: 6,
        pointBackgroundColor: "#00e5ff",
      }]
    },
    options: {
      responsive: true,
      interaction: { intersect: false, mode: "index" },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#15152a", borderColor: "#252540", borderWidth: 1,
          titleColor: "#00e5ff", bodyColor: "#e2e8f0", padding: 12,
          callbacks: { label: c => ` Interest: ${c.parsed.y}` }
        }
      },
      scales: {
        x: { grid: { color: "#1a1a30" }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
        y: { min: 0, max: 100, grid: { color: "#1a1a30" } }
      }
    }
  });

  document.getElementById("time-sub").textContent =
    `${data.labels[0]}  →  ${data.labels[data.labels.length - 1]}`;
}


// ══════════════════════════════════════════════════════════════════════
//  CHART 2 — By Region
// ══════════════════════════════════════════════════════════════════════
function renderRegionChart(data) {
  const ctx = document.getElementById("regionChart").getContext("2d");
  if (regionChart) regionChart.destroy();

  const colors = data.values.map((_, i) => {
    const t = i / data.values.length;
    return `hsl(${190 - t * 90}, 90%, ${60 - t * 15}%)`;
  });

  regionChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels:   data.countries,
      datasets: [{ label: "Interest", data: data.values, backgroundColor: colors, borderRadius: 6, borderSkipped: false }]
    },
    options: {
      indexAxis: "y", responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: "#15152a", borderColor: "#252540", borderWidth: 1,
          callbacks: { label: c => ` Score: ${c.parsed.x}` } }
      },
      scales: {
        x: { min: 0, max: 100, grid: { color: "#1a1a30" } },
        y: { grid: { display: false } }
      }
    }
  });
}


// ══════════════════════════════════════════════════════════════════════
//  RELATED TAGS
// ══════════════════════════════════════════════════════════════════════
function renderRelatedTags(data) {
  const container = document.getElementById("related-tags");
  if (!data.queries || data.queries.length === 0) {
    container.innerHTML = `<div class="chart-placeholder"><div class="ph-icon">🔗</div><div class="ph-text">No related queries found</div></div>`;
    return;
  }
  container.innerHTML = data.queries.map((q, i) => `
    <div class="query-tag" style="animation-delay:${i * 0.06}s">
      ${q} <span class="query-score">${data.values[i]}</span>
    </div>
  `).join("");
}


// ══════════════════════════════════════════════════════════════════════
//  CHART 3 — Compare
// ══════════════════════════════════════════════════════════════════════
function renderCompareChart(data) {
  const ctx = document.getElementById("compareChart").getContext("2d");
  if (compareChart) compareChart.destroy();

  compareChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        { label: data.kw1.name, data: data.kw1.values, borderColor: "#00e5ff", backgroundColor: "rgba(0,229,255,0.08)", fill: true, tension: 0.4, borderWidth: 2, pointRadius: 2 },
        { label: data.kw2.name, data: data.kw2.values, borderColor: "#7c3aed", backgroundColor: "rgba(124,58,237,0.08)", fill: true, tension: 0.4, borderWidth: 2, pointRadius: 2 }
      ]
    },
    options: {
      responsive: true,
      interaction: { intersect: false, mode: "index" },
      plugins: {
        legend: { display: true, labels: { color: "#e2e8f0", boxWidth: 12, padding: 16 } },
        tooltip: { backgroundColor: "#15152a", borderColor: "#252540", borderWidth: 1 }
      },
      scales: {
        x: { grid: { color: "#1a1a30" }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
        y: { min: 0, max: 100, grid: { color: "#1a1a30" } }
      }
    }
  });
  document.getElementById("compare-sub").textContent = `${data.kw1.name}  vs  ${data.kw2.name}`;
}


// ══════════════════════════════════════════════════════════════════════
//  STATS
// ══════════════════════════════════════════════════════════════════════
function updateStats(trends, regions) {
  document.getElementById("stat-kw").textContent      = trends.keyword;
  document.getElementById("stat-peak").textContent    = trends.peak   ?? "—";
  document.getElementById("stat-avg").textContent     = trends.average ?? "—";
  document.getElementById("stat-country").textContent = regions.countries?.[0] ?? "—";
}


// ══════════════════════════════════════════════════════════════════════
//  UI HELPERS
// ══════════════════════════════════════════════════════════════════════
function setLoading(on) {
  document.getElementById("btn-text").classList.toggle("hidden", on);
  document.getElementById("btn-spinner").classList.toggle("hidden", !on);
}
function showError(msg) {
  const el = document.getElementById("error-msg");
  el.textContent = "⚠️  " + msg;
  el.classList.remove("hidden");
}
function clearError() { document.getElementById("error-msg").classList.add("hidden"); }
function hidePlaceholders() {
  document.querySelectorAll(".chart-placeholder").forEach(el => el.style.display = "none");
}

document.getElementById("keyword").addEventListener("keydown", e => {
  if (e.key === "Enter") runAnalysis();
});

// slide-in animation for demo banner
const style = document.createElement("style");
style.textContent = `
  @keyframes slideInRight {
    from { opacity:0; transform: translateX(30px); }
    to   { opacity:1; transform: translateX(0); }
  }
`;
document.head.appendChild(style);