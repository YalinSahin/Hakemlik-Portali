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

  const newUser = {
    username,
    email: document.getElementById("regEmail").value.trim(),
    password: pass,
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
    license: document.getElementById("regDegree").value,
    region: document.getElementById("regRegion").value,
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

function logout() {
  state.currentUsername = null;
  saveState();
  renderApp();
}
