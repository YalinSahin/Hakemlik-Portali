function formatTurkishIban(rawValue) {
  let digits = String(rawValue || "")
    .toUpperCase()
    .replace(/^TR/, "")
    .replace(/\D/g, "")
    .slice(0, 24);

  if (!digits.length) return "TR";

  const parts = ["TR" + digits.slice(0, 2)];
  const rest = digits.slice(2);
  for (let i = 0; i < rest.length; i += 4) {
    parts.push(rest.slice(i, i + 4));
  }
  return parts.join(" ");
}

function handleIbanInput(inputEl) {
  if (!inputEl) return;
  inputEl.value = formatTurkishIban(inputEl.value);
}

function attachIbanFormatter(inputEl) {
  if (!inputEl || inputEl.dataset.ibanBound === "1") return;
  inputEl.dataset.ibanBound = "1";

  inputEl.addEventListener("focus", () => {
    if (!inputEl.value.trim()) inputEl.value = "TR";
  });

  inputEl.addEventListener("keydown", (e) => {
    const start = inputEl.selectionStart ?? 0;
    const end = inputEl.selectionEnd ?? 0;
    if ((e.key === "Backspace" && start <= 2 && end <= 2) || (e.key === "Delete" && start < 2)) {
      e.preventDefault();
    }
  });
}

function isValidTurkishIbanFormat(value) {
  const compact = String(value || "").replace(/\s+/g, "").toUpperCase();
  return /^TR\d{24}$/.test(compact);
}

function getCityCatalog() {
  if (Array.isArray(window.TURKISH_CITIES)) return window.TURKISH_CITIES;
  if (typeof TURKISH_CITIES !== "undefined" && Array.isArray(TURKISH_CITIES)) return TURKISH_CITIES;
  if (Array.isArray(window.TURKEY_CITIES)) return window.TURKEY_CITIES;
  if (typeof TURKEY_CITIES !== "undefined" && Array.isArray(TURKEY_CITIES)) return TURKEY_CITIES;
  return [];
}

function populateCityDropdowns() {
  const cities = getCityCatalog();
  document.querySelectorAll("select.city-select").forEach(sel => {
    const currentVal = sel.value;
    sel.innerHTML = `<option value="">Şehir seçiniz...</option>` +
      cities.map(c => `<option value="${c}">${c}</option>`).join("");
    if (currentVal) sel.value = currentVal;
  });
}

function toggleAuthForm(mode) {
  const wrapper = document.getElementById("authView");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const btnLogin = document.getElementById("btnShowLogin");
  const btnReg = document.getElementById("btnShowRegister");

  const isLogin = mode === "login";
  if (wrapper) wrapper.classList.toggle("login-mode", isLogin);
  if (loginForm) loginForm.style.display = isLogin ? "block" : "none";
  if (registerForm) registerForm.style.display = isLogin ? "none" : "block";
  if (btnLogin) btnLogin.classList.toggle("active", isLogin);
  if (btnReg) btnReg.classList.toggle("active", !isLogin);

  if (!isLogin && typeof syncRegDutyFields === "function") {
    syncRegDutyFields();
  }
}

function handleCountryChange() {
  const country = document.getElementById("regCountry")?.value || "TR";
  const isTr = country === "TR";
  const tcGroup = document.getElementById("regTcGroup");
  const passportGroup = document.getElementById("regPassportGroup");
  const tcInput = document.getElementById("regTc");
  const passportInput = document.getElementById("regPassport");

  if (tcGroup) tcGroup.style.display = isTr ? "flex" : "none";
  if (passportGroup) passportGroup.style.display = isTr ? "none" : "flex";
  if (tcInput) tcInput.required = isTr;
  if (passportInput) passportInput.required = !isTr;
}

function toggleIdentityInput(checkboxId, tcGroupId, passportGroupId) {
  const isCitizen = Boolean(document.getElementById(checkboxId)?.checked);
  const tcGroup = document.getElementById(tcGroupId);
  const passportGroup = document.getElementById(passportGroupId);
  if (tcGroup) tcGroup.style.display = isCitizen ? "flex" : "none";
  if (passportGroup) passportGroup.style.display = isCitizen ? "none" : "flex";
}

function syncRegDutyFields() {
  const refChecked = Boolean(document.getElementById("regDutyReferee")?.checked);
  const clubChecked = Boolean(document.getElementById("regDutyClubRep")?.checked);
  const provChecked = Boolean(document.getElementById("regDutyProvinceRep")?.checked);
  const coachChecked = Boolean(document.getElementById("regDutyCoach")?.checked);

  document.getElementById("regDutyRowReferee")?.classList.toggle("inactive", !refChecked);
  document.getElementById("regDutyRowClub")?.classList.toggle("inactive", !clubChecked);
  document.getElementById("regDutyRowProvince")?.classList.toggle("inactive", !provChecked);
  document.getElementById("regDutyRowCoach")?.classList.toggle("inactive", !coachChecked);

  const degEl = document.getElementById("regDegree");
  const regEl = document.getElementById("regRegion");
  if (degEl) { degEl.disabled = !refChecked; degEl.required = refChecked; }
  if (regEl) { regEl.disabled = !refChecked; regEl.required = refChecked; }

  const coachRegEl = document.getElementById("regCoachRegion");
  const coachDegEl = document.getElementById("regCoachDegree");
  if (coachRegEl) { coachRegEl.disabled = !coachChecked; coachRegEl.required = coachChecked; }
  if (coachDegEl) { coachDegEl.disabled = !coachChecked; coachDegEl.required = coachChecked; }
}

function activateSession(foundUser, toastMessage) {
  const isMaster = foundUser.role === "master" || foundUser.username === "10000000000";

  state.currentUsername = foundUser.username;
  state.currentUser = foundUser.username;
  window.activePortalTab = isMaster ? "master-panel" : "profil";
  saveState();

  try {
    renderApp();
    showToast(toastMessage);
  } catch (err) {
    console.error("renderApp hatası:", err);
    const authView = document.getElementById("authView");
    const portalApp = document.getElementById("portalApp");
    if (authView) authView.style.display = "none";
    if (portalApp) portalApp.style.display = "block";
    showToast("Giriş yapıldı; bazı panellerde hata var (Console'a bakın).");
  }
}

function handleLogin(e) {
  e.preventDefault();
  const username = (document.getElementById("loginUsername")?.value || "").trim();
  const password = document.getElementById("loginPassword")?.value || "";

  const found = (state.users || []).find(
    u => u.username === username && u.password === password
  );

  if (!found) {
    showToast("Kullanıcı adı veya şifre hatalı.");
    return;
  }

  activateSession(found, `Hoş geldiniz, ${found.name}.`);
}

function quickLogin(username) {
  const found = (state.users || []).find(u => u.username === username);
  if (!found) {
    showToast("Demo kullanıcı bulunamadı.");
    return;
  }

  activateSession(found, `${found.name} olarak giriş yapıldı.`);
}

function handleRegister(e) {
  e.preventDefault();

  const firstName = (document.getElementById("regFirstName")?.value || "").trim();
  const lastName = (document.getElementById("regLastName")?.value || "").trim();
  const country = document.getElementById("regCountry")?.value || "TR";
  const isTr = country === "TR";
  const tc = (document.getElementById("regTc")?.value || "").trim();
  const passport = (document.getElementById("regPassport")?.value || "").trim();
  const username = isTr ? tc : passport;

  const password = document.getElementById("regPassword")?.value || "";
  const passwordConfirm = document.getElementById("regPasswordConfirm")?.value || "";

  if (!username) {
    showToast(isTr ? "11 haneli T.C. Kimlik No giriniz." : "Pasaport numarası giriniz.");
    return;
  }
  if (password !== passwordConfirm) {
    showToast("Şifreler birbiriyle uyuşmuyor.");
    return;
  }
  if ((state.users || []).some(u => u.username === username)) {
    showToast("Bu kullanıcı adı ile kayıtlı bir hesap zaten var.");
    return;
  }

  const duties = {
    referee: Boolean(document.getElementById("regDutyReferee")?.checked),
    clubRep: Boolean(document.getElementById("regDutyClubRep")?.checked),
    provinceRep: Boolean(document.getElementById("regDutyProvinceRep")?.checked),
    coach: Boolean(document.getElementById("regDutyCoach")?.checked)
  };

  if (!duties.referee && !duties.clubRep && !duties.provinceRep && !duties.coach) {
    showToast("Görev bölümünde en az bir seçenek işaretlemelisiniz.");
    return;
  }

  const newUser = {
    username,
    password,
    name: `${firstName} ${lastName}`.trim(),
    firstName,
    lastName,
    role: "user",
    approved: false,
    visaActive: false,
    birthDate: document.getElementById("regBirthDate")?.value || "",
    gender: document.getElementById("regGender")?.value || "Erkek",
    education: document.getElementById("regEducation")?.value || "Lisans",
    isCitizen: isTr,
    tc: isTr ? tc : "",
    passport: !isTr ? passport : "",
    duties,
    license: document.getElementById("regDegree")?.value || "Aday",
    region: document.getElementById("regRegion")?.value || "",
    coachRegion: document.getElementById("regCoachRegion")?.value || "",
    coachDegree: document.getElementById("regCoachDegree")?.value || "",
    phone: typeof formatTurkishPhone === "function"
      ? formatTurkishPhone(document.getElementById("regPhone")?.value || "")
      : (document.getElementById("regPhone")?.value || "").trim(),
    email: (document.getElementById("regEmail")?.value || "").trim(),
    city: document.getElementById("regAddrCity")?.value || "",
    district: (document.getElementById("regAddrDistrict")?.value || "").trim(),
    neighborhood: (document.getElementById("regAddrNeighborhood")?.value || "").trim(),
    street: (document.getElementById("regAddrStreet")?.value || "").trim(),
    building: (document.getElementById("regAddrBuilding")?.value || "").trim(),
    permissions: { canApproveDocs: false },
    languages: []
  };

  state.users.push(newUser);
  state.currentUser = newUser.username;
  state.currentUsername = newUser.username;
  window.activePortalTab = "profil";
  saveState();
  renderApp();
  showToast("Başvurunuz alındı. Hesabınız MHK onayı bekliyor.");
}

function logout() {
  state.currentUser = null;
  state.currentUsername = null;
  window.activePortalTab = "profil";
  saveState();

  const authView = document.getElementById("authView");
  const portalApp = document.getElementById("portalApp");
  if (portalApp) portalApp.style.display = "none";
  if (authView) authView.style.display = "block";

  const loginUsername = document.getElementById("loginUsername");
  const loginPassword = document.getElementById("loginPassword");
  if (loginUsername) loginUsername.value = "";
  if (loginPassword) loginPassword.value = "";

  renderApp();
  showToast("Çıkış yapıldı.");
}

function openForgotPasswordModal() {
  document.getElementById("forgotPasswordModal")?.classList.add("open");
}

function closeForgotPasswordModal() {
  document.getElementById("forgotPasswordModal")?.classList.remove("open");
}

function handleForgotPassword(e) {
  e.preventDefault();
  const idVal = (document.getElementById("forgotIdentifier")?.value || "").trim().toLowerCase();
  const exists = (state.users || []).some(
    u => u.username.toLowerCase() === idVal || (u.email || "").toLowerCase() === idVal
  );
  closeForgotPasswordModal();
  showToast(
    exists
      ? "Kayıtlı hesap bulundu; şifre sıfırlama bağlantısı simüle edildi."
      : "Girilen bilgiyle eşleşen hesap bulunamadı."
  );
}

function openChangePasswordModal() {
  document.getElementById("changePasswordModal")?.classList.add("open");
}

function closeChangePasswordModal() {
  document.getElementById("changePasswordModal")?.classList.remove("open");
}

function handleChangePassword(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) return;

  const currentPass = document.getElementById("currentPasswordInput")?.value || "";
  const newPass = document.getElementById("newPasswordInput")?.value || "";
  const confirmPass = document.getElementById("confirmNewPasswordInput")?.value || "";

  if (user.password !== currentPass) {
    showToast("Mevcut şifreniz hatalı.");
    return;
  }
  if (newPass !== confirmPass) {
    showToast("Yeni şifreler eşleşmiyor.");
    return;
  }

  user.password = newPass;
  saveState();
  closeChangePasswordModal();
  e.target.reset();
  showToast("Şifreniz güncellendi.");
}

function renderNavTabs(user) {
  const nav = document.getElementById("mainNavTabs");
  if (!nav) return;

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
    otherTabs.push({ id: "turkiyeEskrim", label: "🗺️ Türkiye'de Eskrim" });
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

function ensureTurkeyMapMounted() {
  const mount = document.getElementById("turkeyChoroplethMount");
  if (!mount) return;
  if (typeof mountTurkeyMapSvgOnce === "function") {
    mountTurkeyMapSvgOnce();
    return;
  }
  if (!mount.querySelector("path[data-city]")) {
    mount.innerHTML = `<svg viewBox="0 0 240 120"><path data-city="Ankara" d="M20 20 H110 V100 H20 Z" /><path data-city="İstanbul" d="M120 20 H220 V100 H120 Z" /></svg>`;
  }
}

function switchTab(tabId) {
  window.activePortalTab = tabId;
  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.remove("active");
    p.style.display = "none";
  });
  document.querySelectorAll(".tab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabId);
  });
  const panel = document.getElementById("tab-" + tabId);
  if (panel) {
    panel.classList.add("active");
    panel.style.display = "block";
  }

  if (tabId === "turkiyeEskrim") {
    ensureTurkeyMapMounted();
    if (typeof renderTurkiyeEskrimPage === "function") {
      renderTurkiyeEskrimPage();
    }
  }
}

function renderApp() {
  const user = getCurrentUser();
  const authView = document.getElementById("authView");
  const portalApp = document.getElementById("portalApp");

  if (!user) {
    if (authView) authView.style.display = "block";
    if (portalApp) portalApp.style.display = "none";
    if (typeof syncRegDutyFields === "function") syncRegDutyFields();
    return;
  }

  if (authView) authView.style.display = "none";
  if (portalApp) portalApp.style.display = "block";

  const nameEl = document.getElementById("currentUserName");
  if (nameEl) nameEl.textContent = user.name;

  const badge = document.getElementById("currentUserRoleBadge");
  if (badge) {
    badge.style.display = "none";
  }

  const pendingBanner = document.getElementById("pendingAccountBanner");
  if (pendingBanner) {
    pendingBanner.style.display = (user.role === "user" && !user.approved) ? "block" : "none";
  }

  renderNavTabs(user);
  if (typeof renderRequiredVisaDocsUi === "function") renderRequiredVisaDocsUi();
  if (typeof renderMatches === "function") renderMatches();
  if (typeof renderSeminars === "function") renderSeminars();
  if (typeof renderUserDocuments === "function") renderUserDocuments(user);
  if (typeof populateProfileForm === "function") populateProfileForm(user);

  const ibanInput = document.getElementById("profIban");
  if (ibanInput) {
    attachIbanFormatter(ibanInput);
    if (ibanInput.value) ibanInput.value = formatTurkishIban(ibanInput.value);
  }

  if (user.role === "mhk" || user.role === "master" || user.permissions?.canApproveDocs) {
    if (typeof renderMhkPanel === "function") renderMhkPanel();
    if (typeof renderMasterManageLists === "function") renderMasterManageLists();
  }
  if (user.role === "master") {
    if (typeof renderMasterPanel === "function") renderMasterPanel();
    if (typeof renderMasterUsersTable === "function") renderMasterUsersTable();
    if (typeof renderMasterManageLists === "function") renderMasterManageLists();
    if (window.activePortalTab === "turkiyeEskrim") {
      ensureTurkeyMapMounted();
      if (typeof renderTurkiyeEskrimPage === "function") renderTurkiyeEskrimPage();
    }
  }
}

populateCityDropdowns();
renderApp();
syncRegDutyFields();
attachIbanFormatter(document.getElementById("profIban"));
