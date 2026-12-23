let state = loadState();
let selectedCellKey = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : structuredClone(DEFAULT_STATE);
    parsed.seminars = parsed.seminars || structuredClone(DEFAULT_STATE.seminars);
    return parsed;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getCurrentUser() {
  return state.users.find(u => u.username === state.currentUsername) || null;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.style.display = "block";
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => { t.style.display = "none"; }, 3000);
}

function toggleAuthForm(mode) {
  const wrapper = document.getElementById("authView");
  wrapper.classList.toggle("login-mode", mode === "login");
  document.getElementById("loginForm").style.display = mode === "login" ? "block" : "none";
  document.getElementById("registerForm").style.display = mode === "register" ? "block" : "none";
  document.getElementById("btnShowLogin").classList.toggle("active", mode === "login");
  document.getElementById("btnShowRegister").classList.toggle("active", mode === "register");
  if (mode === "register") syncRegDutyFields();
}

function handleCountryChange() {
  const isTR = document.getElementById("regCountry").value === "TR";
  document.getElementById("regTcGroup").style.display = isTR ? "flex" : "none";
  document.getElementById("regPassportGroup").style.display = isTR ? "none" : "flex";
  document.getElementById("regTc").required = isTR;
  document.getElementById("regPassport").required = !isTR;
}

function toggleIdentityInput(checkboxId, tcGroupId, passportGroupId) {
  const checked = document.getElementById(checkboxId).checked;
  document.getElementById(tcGroupId).style.display = checked ? "flex" : "none";
  document.getElementById(passportGroupId).style.display = checked ? "none" : "flex";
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

  ["regDegree", "regRegion"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = !refChecked;
  });

  ["regCoachRegion", "regCoachDegree"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = !coachChecked;
  });
}

function handleLogin(e) {
  e.preventDefault();
  const uname = document.getElementById("loginUsername").value.trim();
  const pass = document.getElementById("loginPassword").value;
  const user = state.users.find(u => u.username === uname && u.password === pass);
  if (!user) {
    showToast("Kullanıcı adı (T.C.) veya şifre hatalı.");
    return;
  }
  state.currentUsername = user.username;
  saveState();
  renderApp();
}

function quickLogin(username) {
  state.currentUsername = username;
  saveState();
  renderApp();
}

function handleRegister(e) {
  e.preventDefault();
  const pass = document.getElementById("regPassword").value;
  const passConfirm = document.getElementById("regPasswordConfirm").value;
  if (pass !== passConfirm) {
    showToast("Girilen şifreler birbiriyle eşleşmiyor.");
    return;
  }

  const isTR = document.getElementById("regCountry").value === "TR";
  const tcVal = document.getElementById("regTc").value.trim();
  const passVal = document.getElementById("regPassport").value.trim();
  const username = isTR ? tcVal : passVal;

  if (!username) {
    showToast(isTR ? "Lütfen T.C. Kimlik Numaranızı girin." : "Lütfen Pasaport Numaranızı girin.");
    return;
  }

  if (state.users.some(u => u.username === username)) {
    showToast("Bu kimlik / pasaport numarası ile zaten bir kayıt mevcut.");
    return;
  }

  const firstName = document.getElementById("regFirstName").value.trim();
  const lastName = document.getElementById("regLastName").value.trim();

  const duties = {
    referee: Boolean(document.getElementById("regDutyReferee")?.checked),
    clubRep: Boolean(document.getElementById("regDutyClubRep")?.checked),
    provinceRep: Boolean(document.getElementById("regDutyProvinceRep")?.checked),
    coach: Boolean(document.getElementById("regDutyCoach")?.checked)
  };

  const newUser = {
    username,
    email: document.getElementById("regEmail").value.trim(),
    password: pass,
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    birthDate: document.getElementById("regBirthDate").value,
    gender: document.getElementById("regGender").value,
    country: document.getElementById("regCountry").value,
    education: document.getElementById("regEducation").value,
    role: "user",
    approved: false,
    visaActive: false,
    isCitizen: isTR,
    tc: isTR ? tcVal : "",
    passport: !isTR ? passVal : "",
    duties,
    license: duties.referee ? document.getElementById("regDegree").value : "",
    region: duties.referee ? document.getElementById("regRegion").value : "",
    coachRegion: duties.coach ? document.getElementById("regCoachRegion").value : "",
    coachDegree: duties.coach ? document.getElementById("regCoachDegree").value : "",
    phone: document.getElementById("regPhone").value.trim(),
    city: document.getElementById("regAddrCity").value,
    district: document.getElementById("regAddrDistrict").value.trim(),
    neighborhood: document.getElementById("regAddrNeighborhood").value.trim(),
    street: document.getElementById("regAddrStreet").value.trim(),
    building: document.getElementById("regAddrBuilding").value.trim(),
    bank: "",
    iban: "",
    kvkkApproved: false,
    height: "",
    weight: "",
    blood: "",
    permissions: { canApproveDocs: false, canManageMatches: false, canAssignReferees: false }
  };

  state.users.push(newUser);
  state.currentUsername = newUser.username;
  saveState();
  showToast(`Başvurunuz alındı. Kullanıcı adınız: ${newUser.username}`);
  renderApp();
}

function openForgotPasswordModal() {
  const prefill = document.getElementById("loginUsername")?.value.trim() || "";
  const input = document.getElementById("forgotIdentifier");
  if (input) input.value = prefill;
  document.getElementById("forgotPasswordModal")?.classList.add("open");
}

function closeForgotPasswordModal() {
  document.getElementById("forgotPasswordModal")?.classList.remove("open");
}

function handleForgotPassword(e) {
  e.preventDefault();
  const identifier = (document.getElementById("forgotIdentifier")?.value || "").trim().toLowerCase();
  const found = state.users.find(
    u => u.username.toLowerCase() === identifier || (u.email || "").toLowerCase() === identifier
  );
  if (!found) {
    showToast("Bu bilgiyle eşleşen bir kayıt bulunamadı.");
    return;
  }
  closeForgotPasswordModal();
  showToast(`Şifre sıfırlama bilgisi ${found.email || found.username} için hazırlandı (prototip).`);
}

function openChangePasswordModal() {
  document.getElementById("currentPasswordInput").value = "";
  document.getElementById("newPasswordInput").value = "";
  document.getElementById("confirmNewPasswordInput").value = "";
  document.getElementById("changePasswordModal")?.classList.add("open");
}

function closeChangePasswordModal() {
  document.getElementById("changePasswordModal")?.classList.remove("open");
}

function handleChangePassword(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) return;

  const currentPass = document.getElementById("currentPasswordInput").value;
  const newPass = document.getElementById("newPasswordInput").value;
  const confirmPass = document.getElementById("confirmNewPasswordInput").value;

  if (currentPass !== user.password) {
    showToast("Mevcut şifreniz hatalı.");
    return;
  }
  if (newPass !== confirmPass) {
    showToast("Yeni şifreler birbiriyle eşleşmiyor.");
    return;
  }

  user.password = newPass;
  saveState();
  closeChangePasswordModal();
  showToast("Şifreniz başarıyla güncellendi.");
}

function logout() {
  window.activePortalTab = null;
  state.currentUsername = null;
  saveState();
  renderApp();
}
