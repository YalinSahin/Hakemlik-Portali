function populateCityDropdowns() {
  document.querySelectorAll("select.city-select").forEach(sel => {
    const currentVal = sel.value;
    sel.innerHTML = `<option value="">Şehir seçiniz...</option>` +
      TURKISH_CITIES.map(c => `<option value="${c}">${c}</option>`).join("");
    if (currentVal) sel.value = currentVal;
  });
}

function renderNavTabs(user) {
  const nav = document.getElementById("mainNavTabs");
  const tabs = [
    { id: "musabakalar", label: "Müsabaka Listesi" },
    { id: "evraklar", label: "Vize & Evraklar" },
    { id: "profil", label: "Profilim" },
    { id: "kayitlar", label: "Kayıtlar" }
  ];

  if (user.role === "mhk" || user.role === "master" || user.permissions?.canApproveDocs) {
    tabs.push({ id: "mhk-panel", label: "⚖️ MHK Onay Merkezi" });
  }
  if (user.role === "master") {
    tabs.push({ id: "master-panel", label: "👑 Master Yetki Yönetimi" });
  }

  let html = tabs.map((t, i) =>
    `<button class="tab-btn ${i === 0 ? "active" : ""}" data-tab="${t.id}" onclick="switchTab('${t.id}')">${t.label}</button>`
  ).join("");
  html += `<button class="tab-btn logout-btn" onclick="logout()">Çıkış</button>`;
  nav.innerHTML = html;

  switchTab(tabs[0].id);
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  const panel = document.getElementById("tab-" + tabId);
  if (panel) panel.classList.add("active");
}

function renderApp() {
  const user = getCurrentUser();
  const authView = document.getElementById("authView");
  const portalApp = document.getElementById("portalApp");

  if (!user) {
    authView.style.display = "block";
    portalApp.style.display = "none";
    return;
  }

  authView.style.display = "none";
  portalApp.style.display = "block";

  document.getElementById("currentUserName").textContent = user.name;
  const badge = document.getElementById("currentUserRoleBadge");
  if (user.role === "master") {
    badge.textContent = "Master Hesap (TEF)";
    badge.className = "role-badge role-master";
  } else if (user.role === "mhk") {
    badge.textContent = "MHK Yetkilisi";
    badge.className = "role-badge role-mhk";
  } else {
    badge.textContent = user.approved ? `${user.license} Hakem` : "Onay Bekleyen Hakem";
    badge.className = "role-badge role-user";
  }

  document.getElementById("pendingAccountBanner").style.display =
    (user.role === "user" && !user.approved) ? "block" : "none";

  renderNavTabs(user);
  renderMatches();
  renderUserDocuments(user);
  populateProfileForm(user);

  if (user.role === "mhk" || user.role === "master" || user.permissions?.canApproveDocs) {
    renderMhkPanel();
  }
  if (user.role === "master") {
    renderMasterPanel();
  }
}

populateCityDropdowns();
renderApp();