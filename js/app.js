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

  const commonTabs = [
    { id: "profil", label: "Profilim" },
    { id: "evraklar", label: "Vize & Evraklar" }
  ];

  const otherTabs = [
    { id: "musabakalar", label: "Müsabaka & Seminer Başvurusu" },
    { id: "kayitlar", label: "Kayıtlar" }
  ];

  if (user.role === "mhk" || user.role === "master" || user.permissions?.canApproveDocs) {
    otherTabs.push({ id: "mhk-panel", label: "⚖️ MHK Onay Merkezi" });
  }
  if (user.role === "master") {
    otherTabs.push({ id: "master-panel", label: "👑 Master Yetki Yönetimi" });
  }

  const allTabs = [...commonTabs, ...otherTabs];

  const commonHtml = commonTabs.map(t =>
    `<button class="tab-btn" data-tab="${t.id}" onclick="switchTab('${t.id}')">${t.label}</button>`
  ).join("");

  const otherHtml = otherTabs.map(t =>
    `<button class="tab-btn" data-tab="${t.id}" onclick="switchTab('${t.id}')">${t.label}</button>`
  ).join("");

  nav.innerHTML = `
    ${commonHtml}
    <span class="nav-divider" aria-hidden="true">|</span>
    ${otherHtml}
    <button class="tab-btn password-btn" style="margin-left:auto;" onclick="openChangePasswordModal()">Şifremi Değiştir</button>
    <button class="tab-btn logout-btn" onclick="logout()">Çıkış</button>
  `;

  const activeTab = allTabs.some(t => t.id === window.activePortalTab)
    ? window.activePortalTab
    : commonTabs[0].id;

  switchTab(activeTab);
}

function switchTab(tabId) {
  window.activePortalTab = tabId;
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
    syncRegDutyFields();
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
  renderSeminars();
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
syncRegDutyFields();
