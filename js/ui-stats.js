let selectedEskrimCity = "";

const ESKRIM_REFEREE_LEVELS = ["Aday", "İl", "Ulusal", "Uluslararası"];
const ESKRIM_COACH_LEVELS = ["1. Kademe", "2. Kademe", "3. Kademe", "4. Kademe", "5. Kademe"];

function getEskrimCityList() {
  if (Array.isArray(window.TURKISH_CITIES)) return window.TURKISH_CITIES;
  if (typeof TURKISH_CITIES !== "undefined" && Array.isArray(TURKISH_CITIES)) return TURKISH_CITIES;
  if (Array.isArray(window.TURKEY_CITIES)) return window.TURKEY_CITIES;
  if (typeof TURKEY_CITIES !== "undefined" && Array.isArray(TURKEY_CITIES)) return TURKEY_CITIES;
  return [];
}

function normalizeCityTr(val) {
  const raw = String(val || "").trim();
  if (!raw) return "";
  const base = raw.split("/")[0].trim();
  return base.toLocaleLowerCase("tr-TR");
}

function getUserCityKey(user) {
  return normalizeCityTr(user?.city || user?.region || "");
}

function isRefereeUser(user) {
  return Boolean(user?.duties?.referee) || user?.role === "user";
}

function isCoachUser(user) {
  return Boolean(user?.duties?.coach);
}

function getRefereeLevel(user) {
  const lvl = user?.roleDetails?.refereeLevel || user?.license || "Aday";
  return ESKRIM_REFEREE_LEVELS.includes(lvl) ? lvl : "Aday";
}

function getCoachLevel(user) {
  const lvl = user?.roleDetails?.coachLevel || user?.coachDegree || "1. Kademe";
  return ESKRIM_COACH_LEVELS.includes(lvl) ? lvl : "1. Kademe";
}

function buildEskrimStats(users, cityFilter = "") {
  const targetKey = normalizeCityTr(cityFilter);
  const byCityReferee = new Map();
  const byCityCoach = new Map();

  const refCounts = Object.fromEntries(ESKRIM_REFEREE_LEVELS.map(l => [l, 0]));
  const coachCounts = Object.fromEntries(ESKRIM_COACH_LEVELS.map(l => [l, 0]));

  (users || []).forEach(u => {
    const cityKey = getUserCityKey(u);
    const isRef = isRefereeUser(u);
    const isCoach = isCoachUser(u);

    if (cityKey && isRef) {
      byCityReferee.set(cityKey, (byCityReferee.get(cityKey) || 0) + 1);
    }
    if (cityKey && isCoach) {
      byCityCoach.set(cityKey, (byCityCoach.get(cityKey) || 0) + 1);
    }

    if (targetKey && cityKey !== targetKey) return;

    if (isRef) refCounts[getRefereeLevel(u)] += 1;
    if (isCoach) coachCounts[getCoachLevel(u)] += 1;
  });

  const refTotal = Object.values(refCounts).reduce((a, b) => a + b, 0);
  const coachTotal = Object.values(coachCounts).reduce((a, b) => a + b, 0);

  return { byCityReferee, byCityCoach, refCounts, refTotal, coachCounts, coachTotal };
}

function getChoroplethColor(count, maxCount) {
  if (!count || maxCount <= 0) return "#eef2f7";
  const ratio = count / maxCount;
  if (ratio <= 0.2) return "#bfdbfe";
  if (ratio <= 0.45) return "#93c5fd";
  if (ratio <= 0.7) return "#3b82f6";
  if (ratio <= 0.9) return "#1d4ed8";
  return "#1e3a8a";
}

function renderLevelRows(tbodyId, levels, counts, total) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  const rowsHtml = levels.map(lvl => `
    <tr>
      <td>${lvl}</td>
      <td style="text-align:right; font-weight:600;">${counts[lvl] ?? 0}</td>
    </tr>
  `).join("");

  tbody.innerHTML = `
    ${rowsHtml}
    <tr class="eskrim-total-row">
      <td><strong>Toplam</strong></td>
      <td style="text-align:right;"><strong>${total}</strong></td>
    </tr>
  `;
}

function populateEskrimCityFilter() {
  const select = document.getElementById("eskrimCityFilter");
  if (!select || select.options.length > 1) return;

  const cities = getEskrimCityList();
  if (!cities.length) return;

  const opts = cities.map(c => `<option value="${c}">${c}</option>`).join("");
  select.insertAdjacentHTML("beforeend", opts);
}

function selectEskrimCity(cityName) {
  selectedEskrimCity = cityName || "";
  const select = document.getElementById("eskrimCityFilter");
  if (select) select.value = selectedEskrimCity;
  renderTurkiyeEskrimPage();
}

function renderEskrimLegend(legendId, maxCount) {
  const el = document.getElementById(legendId);
  if (!el) return;
  const stops = [
    { label: "0", color: "#eef2f7" },
    { label: "Az", color: "#bfdbfe" },
    { label: "Orta", color: "#93c5fd" },
    { label: "Yoğun", color: "#3b82f6" },
    { label: `En Çok (${maxCount})`, color: "#1e3a8a" }
  ];
  el.innerHTML = stops.map(s => `
    <span class="eskrim-legend-item">
      <i style="background:${s.color};"></i>${s.label}
    </span>
  `).join("");
}

function mountSvgInto(mountId) {
  const mount = document.getElementById(mountId);
  if (!mount || mount.dataset.mounted === "1") return;

  if (typeof TURKEY_81_SVG === "string" && TURKEY_81_SVG.includes("data-city")) {
    mount.innerHTML = TURKEY_81_SVG;
    if (typeof normalizeTurkeySvgPaths === "function") {
      normalizeTurkeySvgPaths(mount);
    }
    mount.dataset.mounted = "1";
    return;
  }

  // Gerçek 81 il SVG verisi eklenene kadar geçici yer tutucu
  mount.innerHTML = `
    <svg viewBox="0 0 240 120" role="img" aria-label="Türkiye Haritası">
      <path data-city="Ankara" d="M20 20 H110 V100 H20 Z" />
      <path data-city="İstanbul" d="M120 20 H220 V100 H120 Z" />
    </svg>
  `;
  mount.dataset.mounted = "1";
}

function applyChoroplethToMap({ mountId, legendId, hoverId, roleLabel, byCityCount }) {
  mountSvgInto(mountId);
  const mount = document.getElementById(mountId);
  if (!mount) return;

  const paths = mount.querySelectorAll("path[data-city]");
  if (!paths.length) return;

  const values = Array.from(byCityCount.values());
  const maxCount = values.length ? Math.max(...values) : 0;
  const selectedKey = normalizeCityTr(selectedEskrimCity);

  paths.forEach(p => {
    const cityName = p.getAttribute("data-city") || "";
    const key = normalizeCityTr(cityName);
    const count = byCityCount.get(key) || 0;

    p.style.fill = getChoroplethColor(count, maxCount);
    p.classList.toggle("is-selected", Boolean(selectedKey && key === selectedKey));

    p.onmouseenter = () => {
      const info = document.getElementById(hoverId);
      if (info) info.textContent = `${cityName}: ${count} ${roleLabel}`;
    };
    p.onclick = () => {
      selectEskrimCity(selectedKey === key ? "" : cityName);
    };
  });

  renderEskrimLegend(legendId, maxCount);
}

function renderTurkiyeEskrimPage() {
  populateEskrimCityFilter();
  const users = typeof state !== "undefined" && Array.isArray(state?.users) ? state.users : [];
  const stats = buildEskrimStats(users, selectedEskrimCity);
  const scopeText = selectedEskrimCity ? selectedEskrimCity : "Türkiye Geneli";

  const scopeEl = document.getElementById("eskrimScopeLabel");
  if (scopeEl) scopeEl.textContent = `Kapsam: ${scopeText}`;

  [
    "eskrimRefereeMapBadge",
    "eskrimRefereeScopeBadge",
    "eskrimCoachMapBadge",
    "eskrimCoachScopeBadge"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = scopeText;
  });

  renderLevelRows("eskrimRefereeTableBody", ESKRIM_REFEREE_LEVELS, stats.refCounts, stats.refTotal);
  renderLevelRows("eskrimCoachTableBody", ESKRIM_COACH_LEVELS, stats.coachCounts, stats.coachTotal);

  applyChoroplethToMap({
    mountId: "turkeyRefereeMapMount",
    legendId: "eskrimRefereeLegend",
    hoverId: "eskrimRefereeHoverInfo",
    roleLabel: "hakem",
    byCityCount: stats.byCityReferee
  });

  applyChoroplethToMap({
    mountId: "turkeyCoachMapMount",
    legendId: "eskrimCoachLegend",
    hoverId: "eskrimCoachHoverInfo",
    roleLabel: "antrenör",
    byCityCount: stats.byCityCoach
  });
}
