const API_URL = "https://script.google.com/macros/s/AKfycbyAxXuQDmw_mHWpMfDpUWht0PlfX0ZGrbWlO-Gipq--FBMrok0Zxykm8RhlievY0RTg/exec";

const state = {
  activeView: "dashboard",
  search: "",
  licenses: [],
  logs: [],
  trades: [],
  tradeStats: [],
  blacklist: [],
  editingLicenseId: null
};

const sampleLicenses = [
  {
    id: "lic-001",
    licenseKey: "PE-84X9-Q7M2-VOLT",
    active: true,
    expiration: "2027-02-18",
    hwid: "HW-F94A-7C12-9D0E",
    account: "88421056",
    version: "v2.8.1",
    lastLogin: "2026-05-13 09:42",
    online: true
  },
  {
    id: "lic-002",
    licenseKey: "PE-55A1-ZEN9-ORBX",
    active: true,
    expiration: "2026-11-04",
    hwid: "HW-01FE-782C-9AA1",
    account: "77290114",
    version: "v2.8.1",
    lastLogin: "2026-05-13 08:55",
    online: true
  },
  {
    id: "lic-003",
    licenseKey: "PE-PRME-401K-NOVA",
    active: false,
    expiration: "2026-03-21",
    hwid: "HW-BLCK-5580-0F21",
    account: "65100298",
    version: "v2.7.9",
    lastLogin: "2026-05-10 16:12",
    online: false
  },
  {
    id: "lic-004",
    licenseKey: "PE-ALFA-9341-IONX",
    active: true,
    expiration: "2027-08-30",
    hwid: "HW-AC31-293B-7F19",
    account: "93001882",
    version: "v2.8.0",
    lastLogin: "2026-05-13 09:12",
    online: false
  },
  {
    id: "lic-005",
    licenseKey: "PE-LUXE-6D77-PRO",
    active: true,
    expiration: "2026-12-26",
    hwid: "HW-660A-12FA-C811",
    account: "44189020",
    version: "v2.8.1",
    lastLogin: "2026-05-13 09:35",
    online: true
  },
  {
    id: "lic-006",
    licenseKey: "PE-COLD-90QW-BETA",
    active: false,
    expiration: "2025-12-08",
    hwid: "UNASSIGNED",
    account: "12004589",
    version: "v2.6.4",
    lastLogin: "2026-02-02 11:07",
    online: false
  }
];

const sampleLogs = [
  { id: "log-001", date: "2026-05-13 09:42:11", license: "PE-84X9-Q7M2-VOLT", account: "88421056", hwid: "HW-F94A-7C12-9D0E", result: "ALLOW" },
  { id: "log-002", date: "2026-05-13 09:40:25", license: "PE-LUXE-6D77-PRO", account: "44189020", hwid: "HW-660A-12FA-C811", result: "ALLOW" },
  { id: "log-003", date: "2026-05-13 09:37:02", license: "PE-PRME-401K-NOVA", account: "65100298", hwid: "HW-BLCK-5580-0F21", result: "DENY: INACTIVE" },
  { id: "log-004", date: "2026-05-13 09:31:44", license: "PE-55A1-ZEN9-ORBX", account: "77290114", hwid: "HW-01FE-782C-9AA1", result: "ALLOW" },
  { id: "log-005", date: "2026-05-13 09:27:19", license: "PE-ALFA-9341-IONX", account: "93001882", hwid: "HW-AC31-293B-7F19", result: "ALLOW" }
];

const sampleTradeStats = [
  { account: "88421056", license: "PE-84X9-Q7M2-VOLT", total: 18, wins: 12, losses: 5, breakeven: 1, winRate: 66.67, netProfit: 248.35, grossProfit: 430.2, grossLoss: -181.85, lastTrade: "2026-05-13 10:42" },
  { account: "77290114", license: "PE-55A1-ZEN9-ORBX", total: 11, wins: 6, losses: 5, breakeven: 0, winRate: 54.55, netProfit: -32.1, grossProfit: 188.4, grossLoss: -220.5, lastTrade: "2026-05-13 09:18" }
];

const sampleTrades = [
  { id: "trade-001", date: "2026-05-13 10:42", account: "88421056", license: "PE-84X9-Q7M2-VOLT", symbol: "XAUUSD", type: "BUY", volume: 0.02, openPrice: 2341.12, closePrice: 2347.41, netProfit: 125.8, result: "WIN", ticket: "93012001" },
  { id: "trade-002", date: "2026-05-13 09:18", account: "77290114", license: "PE-55A1-ZEN9-ORBX", symbol: "EURUSD", type: "SELL", volume: 0.02, openPrice: 1.08542, closePrice: 1.08618, netProfit: -15.2, result: "LOSS", ticket: "93012002" }
];

const sampleBlacklist = [
  { id: "ban-001", license: "PE-PRME-401K-NOVA", hwid: "HW-BLCK-5580-0F21", reason: "Chargeback dispute", date: "2026-05-09" },
  { id: "ban-002", license: "PE-VOID-7730-LOCK", hwid: "HW-778A-FAKE-9011", reason: "Credential sharing", date: "2026-05-11" }
];

const els = {};

document.addEventListener("DOMContentLoaded", initApp);

async function initApp() {
  cacheElements();
  bindEvents();
  initStarfield();
  startClock();
  await hydrateData();
  renderApp();
  startLogSimulation();
}

function cacheElements() {
  els.sidebar = document.getElementById("sidebar");
  els.menuButton = document.getElementById("menuButton");
  els.globalSearch = document.getElementById("globalSearch");
  els.kpiGrid = document.getElementById("kpiGrid");
  els.licenseRows = document.getElementById("licenseRows");
  els.dashboardLicenseRows = document.getElementById("dashboardLicenseRows");
  els.logRows = document.getElementById("logRows");
  els.tradeStatsRows = document.getElementById("tradeStatsRows");
  els.tradeRows = document.getElementById("tradeRows");
  els.performanceSummary = document.getElementById("performanceSummary");
  els.blacklistRows = document.getElementById("blacklistRows");
  els.licenseModal = document.getElementById("licenseModal");
  els.licenseForm = document.getElementById("licenseForm");
  els.blacklistForm = document.getElementById("blacklistForm");
  els.liveClock = document.getElementById("liveClock");
  els.connectedBots = document.getElementById("connectedBots");
  els.requestVelocity = document.getElementById("requestVelocity");
  els.blockedEvents = document.getElementById("blockedEvents");
  els.requestChart = document.getElementById("requestChart");
  els.licenseDonut = document.getElementById("licenseDonut");
  els.activeRatio = document.getElementById("activeRatio");
  els.apiStatus = document.getElementById("apiStatus");
  els.sidebarApiStatus = document.getElementById("sidebarApiStatus");
}

function bindEvents() {
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  document.querySelectorAll("[data-view-jump]").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.viewJump));
  });

  document.getElementById("openCreateModal").addEventListener("click", () => openLicenseModal());
  document.getElementById("openCreateModalSecondary").addEventListener("click", () => openLicenseModal());
  document.getElementById("closeModal").addEventListener("click", closeLicenseModal);
  els.licenseModal.addEventListener("click", (event) => {
    if (event.target === els.licenseModal) closeLicenseModal();
  });

  els.menuButton.addEventListener("click", () => {
    els.sidebar.classList.toggle("is-open");
  });

  els.globalSearch.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    renderTables();
  });

  els.licenseForm.addEventListener("submit", handleLicenseSubmit);
  els.blacklistForm.addEventListener("submit", handleBlacklistSubmit);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLicenseModal();
  });
}

async function hydrateData() {
  try {
    const [licenses, logs, blacklist, tradeStats, trades] = await Promise.all([
      getLicenses(),
      getLogs(),
      getBlacklist(),
      getTradeStats(),
      getTrades()
    ]);

    state.licenses = licenses;
    state.logs = logs;
    state.blacklist = blacklist;
    state.tradeStats = tradeStats;
    state.trades = trades;

    if (API_URL) {
      setApiState("connected", "API Connected");
    }
  } catch (error) {
    console.error(error);
    if (!API_URL) throw error;
    setApiState("error", "API Error");
    state.licenses = clone(sampleLicenses);
    state.logs = clone(sampleLogs);
    state.blacklist = clone(sampleBlacklist);
    state.tradeStats = clone(sampleTradeStats);
    state.trades = clone(sampleTrades);
    alert(`Backend error: ${error.message}`);
  }
}

async function apiRequest(action, payload = {}) {
  if (!API_URL) return null;

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, ...payload })
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  const data = await response.json();

  if (data && data.success === false) {
    throw new Error(data.message || "API returned success:false");
  }

  return data;
}

async function getLicenses() {
  if (!API_URL) return clone(sampleLicenses);
  const data = await apiRequest("getLicenses");
  return data.licenses || [];
}

async function createLicense(license) {
  if (!API_URL) {
    state.licenses.unshift({ ...license, id: makeId("lic"), hwid: "UNASSIGNED", lastLogin: "Never", online: false });
    return license;
  }
  const data = await apiRequest("createLicense", { license });
  await refreshRemoteData();
  return data;
}

async function updateLicense(id, patch) {
  if (!API_URL) {
    state.licenses = state.licenses.map((license) => license.id === id ? { ...license, ...patch } : license);
    return { id, ...patch };
  }
  const data = await apiRequest("updateLicense", { id, patch });
  await refreshRemoteData();
  return data;
}

async function toggleLicense(id) {
  const license = state.licenses.find((item) => item.id === id);
  if (!license) return null;
  return updateLicense(id, { active: !license.active });
}

async function deleteLicense(id) {
  if (!API_URL) {
    state.licenses = state.licenses.filter((license) => license.id !== id);
    return { id };
  }
  const data = await apiRequest("deleteLicense", { id });
  await refreshRemoteData();
  return data;
}

async function resetHWID(id) {
  return updateLicense(id, { hwid: "UNASSIGNED", online: false, lastLogin: "Never" });
}

async function getLogs() {
  if (!API_URL) return clone(sampleLogs);
  const data = await apiRequest("getLogs");
  return data.logs || [];
}

async function getTrades() {
  if (!API_URL) return clone(sampleTrades);
  const data = await apiRequest("getTrades", { limit: 250 });
  return data.trades || [];
}

async function getTradeStats() {
  if (!API_URL) return clone(sampleTradeStats);
  const data = await apiRequest("getTradeStats");
  return data.stats || [];
}

async function getBlacklist() {
  if (!API_URL) return clone(sampleBlacklist);
  const data = await apiRequest("getBlacklist");
  return data.blacklist || [];
}

async function addBlacklist(entry) {
  if (!API_URL) {
    state.blacklist.unshift({ ...entry, id: makeId("ban"), date: formatDateOnly(new Date()) });
    return entry;
  }
  const data = await apiRequest("addBlacklist", { entry });
  await refreshRemoteData();
  return data;
}

async function removeBlacklist(id) {
  if (!API_URL) {
    state.blacklist = state.blacklist.filter((entry) => entry.id !== id);
    return { id };
  }
  const data = await apiRequest("removeBlacklist", { id });
  await refreshRemoteData();
  return data;
}

async function refreshRemoteData() {
  if (!API_URL) return;
  const [licenses, logs, blacklist, tradeStats, trades] = await Promise.all([
    getLicenses(),
    getLogs(),
    getBlacklist(),
    getTradeStats(),
    getTrades()
  ]);
  state.licenses = licenses;
  state.logs = logs;
  state.blacklist = blacklist;
  state.tradeStats = tradeStats;
  state.trades = trades;
}

function setApiState(type, label) {
  els.apiStatus.classList.toggle("is-error", type === "error");
  els.apiStatus.innerHTML = `<span></span> ${label}`;
  els.sidebarApiStatus.textContent = label;
}

function renderApp() {
  renderKpis();
  renderTables();
  renderAnalytics();
}

function renderKpis() {
  const now = new Date();
  const active = state.licenses.filter((license) => license.active && new Date(license.expiration) >= now).length;
  const expired = state.licenses.filter((license) => new Date(license.expiration) < now).length;
  const online = state.licenses.filter((license) => license.online).length;
  const requestsToday = 1284 + state.logs.length * 9;
  const botsConnected = active;
  const tradeSummary = buildTradeSummary();

  const cards = [
    { label: "Active licenses", value: active, detail: "+8.4% portfolio growth", color: "#4ade80" },
    { label: "Expired licenses", value: expired, detail: "Requires renewal queue", color: "#ff5c8a" },
    { label: "Users online", value: online, detail: "Live MT5 sessions", color: "#2de2ff" },
    { label: "Win rate", value: `${tradeSummary.winRate}%`, detail: `${tradeSummary.wins} wins / ${tradeSummary.losses} losses`, color: "#f6c15f" },
    { label: "Net profit", value: formatMoney(tradeSummary.netProfit), detail: `${tradeSummary.total} closed bot trades`, color: tradeSummary.netProfit >= 0 ? "#4ade80" : "#ff5c8a" }
  ];

  els.kpiGrid.innerHTML = cards.map((card) => `
    <article class="kpi-card" style="--accent: ${card.color}">
      <span>${card.label}</span>
      <strong>${card.value}</strong>
      <small>${card.detail}</small>
    </article>
  `).join("");

  els.connectedBots.textContent = botsConnected;
  els.requestVelocity.textContent = `${Math.max(12, Math.round(requestsToday / 96))}/min`;
  els.blockedEvents.textContent = state.blacklist.length;
}

function renderTables() {
  const filteredLicenses = filterBySearch(state.licenses, ["licenseKey", "hwid", "account", "version"]);
  const filteredLogs = filterBySearch(state.logs, ["license", "account", "hwid", "result"]);
  const filteredTradeStats = filterBySearch(state.tradeStats, ["account", "license"]);
  const filteredTrades = filterBySearch(state.trades, ["account", "license", "symbol", "type", "result", "ticket"]);
  const filteredBlacklist = filterBySearch(state.blacklist, ["license", "hwid", "reason"]);

  const licenseMarkup = filteredLicenses.map(renderLicenseRow).join("");
  els.licenseRows.innerHTML = licenseMarkup || emptyRow("No licenses match this search.", 8);
  els.dashboardLicenseRows.innerHTML = filteredLicenses.slice(0, 5).map(renderLicenseRow).join("") || emptyRow("No licenses match this search.", 8);

  els.logRows.innerHTML = filteredLogs.map((log) => `
    <tr>
      <td class="muted">${log.date}</td>
      <td class="license-key">${log.license}</td>
      <td>${log.account}</td>
      <td>${renderHwid(log.hwid)}</td>
      <td>${renderResult(log.result)}</td>
    </tr>
  `).join("") || emptyRow("No logs match this search.", 5);

  if (els.performanceSummary) {
    const summary = buildTradeSummary(filteredTradeStats);
    els.performanceSummary.innerHTML = `
      <article><span>Closed trades</span><strong>${summary.total}</strong></article>
      <article><span>Wins</span><strong class="profit-positive">${summary.wins}</strong></article>
      <article><span>Losses</span><strong class="profit-negative">${summary.losses}</strong></article>
      <article><span>Win rate</span><strong>${summary.winRate}%</strong></article>
      <article><span>Net profit</span><strong class="${summary.netProfit >= 0 ? "profit-positive" : "profit-negative"}">${formatMoney(summary.netProfit)}</strong></article>
    `;
  }

  if (els.tradeStatsRows) {
    els.tradeStatsRows.innerHTML = filteredTradeStats.map((stats) => `
      <tr>
        <td>${stats.account}</td>
        <td class="license-key">${stats.license || "UNASSIGNED"}</td>
        <td>${stats.total}</td>
        <td class="profit-positive">${stats.wins}</td>
        <td class="profit-negative">${stats.losses}</td>
        <td>${stats.breakeven}</td>
        <td>${stats.winRate}%</td>
        <td class="${stats.netProfit >= 0 ? "profit-positive" : "profit-negative"}">${formatMoney(stats.netProfit)}</td>
        <td class="muted">${stats.lastTrade || "Never"}</td>
      </tr>
    `).join("") || emptyRow("No trade stats match this search.", 9);
  }

  if (els.tradeRows) {
    els.tradeRows.innerHTML = filteredTrades.map((trade) => `
      <tr>
        <td class="muted">${trade.date}</td>
        <td>${trade.account}</td>
        <td>${trade.symbol}</td>
        <td>${trade.type}</td>
        <td>${trade.volume}</td>
        <td>${trade.openPrice}</td>
        <td>${trade.closePrice}</td>
        <td class="${trade.netProfit >= 0 ? "profit-positive" : "profit-negative"}">${formatMoney(trade.netProfit)}</td>
        <td>${renderTradeResult(trade.result)}</td>
        <td class="license-key">${trade.ticket}</td>
      </tr>
    `).join("") || emptyRow("No closed trades match this search.", 10);
  }

  els.blacklistRows.innerHTML = filteredBlacklist.map((entry) => `
    <tr>
      <td class="license-key">${entry.license}</td>
      <td>${renderHwid(entry.hwid)}</td>
      <td>${entry.reason}</td>
      <td class="muted">${entry.date}</td>
      <td><button class="action-btn danger" data-remove-ban="${entry.id}">Remove</button></td>
    </tr>
  `).join("") || emptyRow("No blacklist entries found.", 5);

  bindTableActions();
}

function renderLicenseRow(license) {
  const expired = new Date(license.expiration) < new Date();
  const statusClass = license.active && !expired ? "active" : "expired";
  const statusText = license.active && !expired ? "Active" : "Inactive";

  return `
    <tr>
      <td class="license-key">${license.licenseKey}</td>
      <td><span class="status ${statusClass}">${statusText}</span></td>
      <td>${license.expiration}</td>
      <td>${renderHwid(license.hwid)}</td>
      <td>${license.account}</td>
      <td>${license.version}</td>
      <td class="muted">${license.lastLogin}</td>
      <td>
        <div class="actions">
          <button class="toggle ${license.active ? "is-on" : ""}" data-toggle-license="${license.id}" aria-label="Toggle license"></button>
          <button class="action-btn" data-edit-license="${license.id}">Edit</button>
          <button class="action-btn" data-reset-hwid="${license.id}">Reset</button>
          <button class="action-btn danger" data-ban-license="${license.id}">Ban</button>
          <button class="action-btn danger" data-delete-license="${license.id}">Delete</button>
        </div>
      </td>
    </tr>
  `;
}

function renderResult(result) {
  const denied = result.toLowerCase().includes("deny");
  return `<span class="status ${denied ? "offline" : "active"}">${result}</span>`;
}

function renderTradeResult(result) {
  const normalized = String(result || "").toUpperCase();
  const className = normalized === "WIN" ? "active" : normalized === "LOSS" ? "offline" : "neutral";
  return `<span class="status ${className}">${normalized || "N/A"}</span>`;
}

function buildTradeSummary(stats = state.tradeStats) {
  const summary = stats.reduce((acc, item) => {
    acc.total += Number(item.total || 0);
    acc.wins += Number(item.wins || 0);
    acc.losses += Number(item.losses || 0);
    acc.breakeven += Number(item.breakeven || 0);
    acc.netProfit += Number(item.netProfit || 0);
    return acc;
  }, { total: 0, wins: 0, losses: 0, breakeven: 0, netProfit: 0, winRate: 0 });

  summary.winRate = summary.total ? Math.round((summary.wins / summary.total) * 10000) / 100 : 0;
  summary.netProfit = Math.round(summary.netProfit * 100) / 100;
  return summary;
}

function formatMoney(value) {
  const amount = Number(value || 0);
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function renderHwid(value) {
  const raw = String(value || "").trim();
  const label = formatHwidLabel(raw);
  const title = raw && raw !== "UNASSIGNED" ? raw : label;

  return `<span class="hwid-chip" title="${escapeHtml(title)}">${escapeHtml(label)}</span>`;
}

function formatHwidLabel(value) {
  const raw = String(value || "").trim();

  if (!raw || raw === "UNASSIGNED") {
    return "Unassigned";
  }

  if (!raw.includes("\\") && !raw.includes("|")) {
    return raw.length > 22 ? `${raw.slice(0, 10)}...${raw.slice(-6)}` : raw;
  }

  const parts = raw.split("|").map((part) => part.trim()).filter(Boolean);
  const path = parts[0] || raw;
  const terminalMatch = path.match(/Terminal\\([^\\|]+)/i);
  const terminalId = terminalMatch ? terminalMatch[1] : "";

  if (terminalId) {
    const shortId = `${terminalId.slice(0, 8)}...${terminalId.slice(-4)}`;
    return `MT5 ${shortId}`;
  }

  const appName = parts[1] || "MT5 Terminal";
  return appName;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderAnalytics() {
  const active = state.licenses.filter((license) => license.active).length;
  const ratio = state.licenses.length ? Math.round((active / state.licenses.length) * 100) : 0;
  const heights = [42, 58, 36, 74, 62, 91, 68, 84, 54, 78, 96, 71];

  els.requestChart.innerHTML = heights.map((height) => `<span style="height: ${height}%"></span>`).join("");
  els.licenseDonut.style.setProperty("--active-deg", `${ratio * 3.6}deg`);
  els.activeRatio.textContent = `${ratio}%`;
}

function bindTableActions() {
  document.querySelectorAll("[data-toggle-license]").forEach((button) => {
    button.addEventListener("click", async () => {
      await runTableAction(button, async () => {
        await toggleLicense(button.dataset.toggleLicense);
        pushLog(button.dataset.toggleLicense, "TOGGLE");
        renderApp();
      });
    });
  });

  document.querySelectorAll("[data-edit-license]").forEach((button) => {
    button.addEventListener("click", () => openLicenseModal(button.dataset.editLicense));
  });

  document.querySelectorAll("[data-reset-hwid]").forEach((button) => {
    button.addEventListener("click", async () => {
      await runTableAction(button, async () => {
        await resetHWID(button.dataset.resetHwid);
        pushLog(button.dataset.resetHwid, "HWID RESET");
        renderApp();
      });
    });
  });

  document.querySelectorAll("[data-delete-license]").forEach((button) => {
    button.addEventListener("click", async () => {
      await runTableAction(button, async () => {
        await deleteLicense(button.dataset.deleteLicense);
        renderApp();
      });
    });
  });

  document.querySelectorAll("[data-ban-license]").forEach((button) => {
    button.addEventListener("click", async () => {
      await runTableAction(button, async () => {
        const license = state.licenses.find((item) => item.id === button.dataset.banLicense);
        if (!license) return;
        await addBlacklist({ license: license.licenseKey, hwid: license.hwid, reason: "Manual admin ban" });
        await updateLicense(license.id, { active: false, online: false });
        pushLog(license.id, "DENY: BLACKLISTED");
        renderApp();
      });
    });
  });

  document.querySelectorAll("[data-remove-ban]").forEach((button) => {
    button.addEventListener("click", async () => {
      await runTableAction(button, async () => {
        await removeBlacklist(button.dataset.removeBan);
        renderApp();
      });
    });
  });
}

async function runTableAction(button, task) {
  setButtonLoading(button, true);

  try {
    await task();
  } catch (error) {
    console.error(error);
    setApiState("error", "API Error");
    alert(`No se pudo completar la accion: ${error.message}`);
  } finally {
    if (button.isConnected) {
      setButtonLoading(button, false);
    }
  }
}

function setButtonLoading(button, loading, label = "Working...") {
  if (!button) return;

  if (loading) {
    button.dataset.originalText = button.textContent.trim();
    button.classList.add("is-loading");
    button.disabled = true;

    if (!button.classList.contains("toggle")) {
      button.textContent = label;
    }

    return;
  }

  button.classList.remove("is-loading");
  button.disabled = false;

  if (!button.classList.contains("toggle") && button.dataset.originalText) {
    button.textContent = button.dataset.originalText;
  }

  delete button.dataset.originalText;
}

function setFormLoading(form, loading, label = "Saving...") {
  if (!form) return;

  const submit = form.querySelector("button[type='submit']");

  form.classList.toggle("is-loading", loading);
  form.querySelectorAll("input, select, button").forEach((control) => {
    control.disabled = loading;
  });

  if (!submit) return;

  if (loading) {
    submit.dataset.originalText = submit.dataset.originalText || submit.textContent.trim();
    submit.textContent = label;
    submit.classList.add("is-loading");
    return;
  }

  submit.classList.remove("is-loading");

  if (submit.dataset.originalText) {
    submit.textContent = submit.dataset.originalText;
    delete submit.dataset.originalText;
  }
}

async function handleLicenseSubmit(event) {
  event.preventDefault();
  const form = new FormData(els.licenseForm);
  const submitButton = els.licenseForm.querySelector("button[type='submit']");
  const payload = {
    licenseKey: form.get("licenseKey").trim(),
    expiration: form.get("expiration"),
    account: form.get("account").trim(),
    version: form.get("version").trim(),
    active: form.get("active") === "on"
  };

  try {
    setFormLoading(els.licenseForm, true, state.editingLicenseId ? "Updating..." : "Creating...");

    if (state.editingLicenseId) {
      await updateLicense(state.editingLicenseId, payload);
      pushLog(state.editingLicenseId, "UPDATED");
    } else {
      await createLicense(payload);
    }

    closeLicenseModal();
    renderApp();
  } catch (error) {
    console.error(error);
    setApiState("error", "API Error");
    alert(`No se pudo guardar la licencia: ${error.message}`);
  } finally {
    setFormLoading(els.licenseForm, false);
    if (submitButton) submitButton.blur();
  }
}

async function handleBlacklistSubmit(event) {
  event.preventDefault();
  const form = new FormData(els.blacklistForm);
  const entry = {
    license: form.get("license").trim() || "UNKNOWN",
    hwid: form.get("hwid").trim() || "UNASSIGNED",
    reason: form.get("reason").trim() || "Manual restriction"
  };

  try {
    setFormLoading(els.blacklistForm, true, "Adding...");
    await addBlacklist(entry);
    els.blacklistForm.reset();
    renderApp();
  } catch (error) {
    console.error(error);
    setApiState("error", "API Error");
    alert(`No se pudo actualizar blacklist: ${error.message}`);
  } finally {
    setFormLoading(els.blacklistForm, false);
  }
}

function openLicenseModal(id = null) {
  state.editingLicenseId = id;
  const license = state.licenses.find((item) => item.id === id);
  const title = document.getElementById("modalTitle");
  const submit = els.licenseForm.querySelector("button[type='submit']");

  title.textContent = license ? "Edit License" : "Create License";
  submit.textContent = license ? "Update License" : "Create License";
  delete submit.dataset.originalText;
  els.licenseForm.reset();

  if (license) {
    els.licenseForm.licenseKey.value = license.licenseKey;
    els.licenseForm.expiration.value = license.expiration;
    els.licenseForm.account.value = license.account;
    els.licenseForm.version.value = license.version;
    els.licenseForm.active.checked = license.active;
  } else {
    els.licenseForm.licenseKey.value = generateLicenseKey();
    els.licenseForm.version.value = "v2.8.1";
    els.licenseForm.expiration.value = getDefaultExpiration();
    els.licenseForm.active.checked = true;
  }

  els.licenseModal.classList.add("is-open");
  els.licenseModal.setAttribute("aria-hidden", "false");
  els.licenseForm.licenseKey.focus();
}

function closeLicenseModal() {
  state.editingLicenseId = null;
  els.licenseModal.classList.remove("is-open");
  els.licenseModal.setAttribute("aria-hidden", "true");
}

function switchView(view) {
  state.activeView = view;
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === view);
  });
  document.querySelectorAll("[data-view-panel]").forEach((panel) => {
    panel.classList.toggle("is-visible", panel.dataset.viewPanel === view);
  });
  els.sidebar.classList.remove("is-open");
}

function filterBySearch(items, fields) {
  if (!state.search) return items;
  return items.filter((item) => fields.some((field) => String(item[field] || "").toLowerCase().includes(state.search)));
}

function emptyRow(message, colspan) {
  return `<tr><td colspan="${colspan}" class="muted">${message}</td></tr>`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function pushLog(licenseId, result) {
  const license = state.licenses.find((item) => item.id === licenseId);
  if (!license) return;
  state.logs.unshift({
    id: makeId("log"),
    date: formatDateTime(new Date()),
    license: license.licenseKey,
    account: license.account,
    hwid: license.hwid,
    result
  });
}

function startLogSimulation() {
  if (API_URL) return;
  setInterval(() => {
    const onlineLicenses = state.licenses.filter((license) => license.active);
    if (!onlineLicenses.length) return;
    const license = onlineLicenses[Math.floor(Math.random() * onlineLicenses.length)];
    const allow = Math.random() > 0.18;
    state.logs.unshift({
      id: makeId("log"),
      date: formatDateTime(new Date()),
      license: license.licenseKey,
      account: license.account,
      hwid: license.hwid,
      result: allow ? "ALLOW" : "DENY: HWID MISMATCH"
    });
    state.logs = state.logs.slice(0, 40);
    renderTables();
  }, 6500);
}

function startClock() {
  const tick = () => {
    els.liveClock.textContent = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(new Date());
  };
  tick();
  setInterval(tick, 1000);
}

function formatDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDateOnly(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getDefaultExpiration() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return formatDateOnly(date);
}

function generateLicenseKey() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PE-${part()}-${part()}-${part()}`;
}

function initStarfield() {
  const canvas = document.getElementById("starfield");
  const ctx = canvas.getContext("2d");
  const palette = [
    [45, 226, 255],
    [139, 92, 246],
    [184, 108, 255],
    [47, 128, 255]
  ];
  const particles = Array.from({ length: 150 }, () => {
    const color = palette[Math.floor(Math.random() * palette.length)];

    return {
    x: Math.random(),
    y: Math.random(),
      size: Math.random() * 2.2 + 0.45,
      speed: Math.random() * 0.16 + 0.035,
      alpha: Math.random() * 0.55 + 0.2,
      color,
      drift: Math.random() * 10 + 4,
      pulse: Math.random() * Math.PI * 2,
      soft: Math.random() > 0.68
    };
  });

  function resize() {
    canvas.width = window.innerWidth * window.devicePixelRatio;
    canvas.height = window.innerHeight * window.devicePixelRatio;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((particle) => {
      particle.y += particle.speed / 1000;
      particle.x += Math.sin((particle.y * particle.drift) + particle.pulse) / 9000;
      if (particle.y > 1) particle.y = 0;
      if (particle.x > 1.02) particle.x = -0.02;
      if (particle.x < -0.02) particle.x = 1.02;

      const x = particle.x * canvas.width;
      const y = particle.y * canvas.height;
      const pulse = 0.8 + Math.sin(performance.now() / 1200 + particle.pulse) * 0.18;
      const radius = particle.size * window.devicePixelRatio * (particle.soft ? 12 : 6) * pulse;
      const [r, g, b] = particle.color;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${particle.alpha})`);
      gradient.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${particle.alpha * 0.32})`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (particle.soft) {
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${particle.alpha * 0.18})`;
        ctx.lineWidth = window.devicePixelRatio;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  draw();
}
