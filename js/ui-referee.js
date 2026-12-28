let pendingProfilePhotoDataUrl = null;

const REQUIRED_VISA_DOCS = [
  "Vize Yenileme Dekontu",
  "Sağlık Raporu",
  "Adli Sicil Kaydı"
];

const COMMON_LANGUAGES = [
  "Türkçe", "İngilizce", "Fransızca", "Almanca", "İtalyanca",
  "İspanyolca", "Rusça", "Arapça", "Diğer"
];

const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "Ana Dil"];

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function renderRequiredVisaDocsUi() {
  const docs = typeof getRequiredVisaDocs === "function"
    ? getRequiredVisaDocs()
    : REQUIRED_VISA_DOCS.map((label, i) => ({ id: `req-${i}`, label, required: true }));

  const listEl = document.getElementById("requiredVisaDocsList");
  if (listEl) {
    listEl.innerHTML = docs.map(d =>
      `<li>${d.label} ${d.required ? "<strong>(Zorunlu)</strong>" : "<span class='portal-subtitle'>(İsteğe bağlı)</span>"}</li>`
    ).join("");
  }

  const selectEl = document.getElementById("docTypeInput");
  if (selectEl) {
    const prev = selectEl.value;
    selectEl.innerHTML = docs.map(d =>
      `<option value="${d.label}">${d.label}</option>`
    ).join("");
    if (prev && docs.some(d => d.label === prev)) selectEl.value = prev;
  }
}

function openDocPreview(docId) {
  const doc = (state.documents || []).find(d => d.id === docId);
  const modal = document.getElementById("docPreviewModal");
  const body = document.getElementById("docPreviewBody");
  const title = document.getElementById("docPreviewTitle");
  const meta = document.getElementById("docPreviewMeta");
  const newTabLink = document.getElementById("docPreviewNewTab");
  if (!doc || !modal || !body) return;

  if (title) title.textContent = doc.type || "Belge Önizleme";
  if (meta) meta.textContent = `${doc.fileName || "-"} • ${doc.date || "-"} • ${doc.status || ""}`;

  if (doc.dataUrl) {
    if (newTabLink) {
      newTabLink.href = doc.dataUrl;
      newTabLink.style.display = "inline-flex";
    }
    const isPdf =
      (doc.mimeType || "").includes("pdf") ||
      String(doc.fileName || "").toLowerCase().endsWith(".pdf");
    body.innerHTML = isPdf
      ? `<iframe src="${doc.dataUrl}" style="width:100%; height:70vh; border:none;"></iframe>`
      : `<img src="${doc.dataUrl}" alt="${doc.fileName || "Belge"}" style="max-width:100%; max-height:70vh; object-fit:contain;" />`;
  } else {
    if (newTabLink) newTabLink.style.display = "none";
    body.innerHTML = `<div class="portal-subtitle" style="padding:24px;">Bu kayıt için tarayıcıda saklanmış önizleme verisi bulunmuyor.</div>`;
  }

  modal.classList.add("open");
}

function closeDocPreviewModal() {
  document.getElementById("docPreviewModal")?.classList.remove("open");
}

function syncDateFromPicker(pickerEl, targetInputId) {
  if (!pickerEl || !pickerEl.value) return;
  const target = document.getElementById(targetInputId);
  if (!target) return;
  const [y, m, d] = pickerEl.value.split("-");
  target.value = `${d}.${m}.${y}`;
}

function syncUserVisaFromDocs(username) {
  if (typeof evaluateAndSyncVisa === "function") {
    return evaluateAndSyncVisa(username);
  }
  const user = (state.users || []).find(u => u.username === username || u.tc === username);
  if (!user) return;
  const docs = (state.documents || []).filter(d => d.username === username || d.tc === username);
  const allApproved = REQUIRED_VISA_DOCS.every(reqType =>
    docs.some(d => d.type === reqType && d.status === "Onaylandı")
  );
  user.visaActive = Boolean(allApproved);
}

function formatTurkishPhone(rawValue) {
  const digits = String(rawValue || "").replace(/\D/g, "").slice(0, 11);
  const p1 = digits.slice(0, 4);
  const p2 = digits.slice(4, 7);
  const p3 = digits.slice(7, 9);
  const p4 = digits.slice(9, 11);

  let out = p1;
  if (p2) out += " " + p2;
  if (p3) out += " " + p3;
  if (p4) out += " " + p4;
  return out;
}

function handlePhoneInput(inputEl) {
  if (!inputEl) return;
  inputEl.value = formatTurkishPhone(inputEl.value);
}

function createLanguageRowHtml(selectedLang = "", selectedLevel = "", showRemove = false) {
  const langOptions =
    `<option value="">Dil seçiniz...</option>` +
    COMMON_LANGUAGES.map(l =>
      `<option value="${l}" ${l === selectedLang ? "selected" : ""}>${l}</option>`
    ).join("");

  const levelOptions =
    `<option value="">Seviye...</option>` +
    LANGUAGE_LEVELS.map(lvl =>
      `<option value="${lvl}" ${lvl === selectedLevel ? "selected" : ""}>${lvl}</option>`
    ).join("");

  return `
    <div class="lang-row">
      <select class="prof-lang-name">${langOptions}</select>
      <select class="prof-lang-level">${levelOptions}</select>
      ${showRemove
        ? `<button type="button" class="lang-remove-btn" onclick="this.parentElement.remove()" title="Dili kaldır">×</button>`
        : `<span style="width:34px;"></span>`}
    </div>
  `;
}

function renderLanguageRows(languages) {
  const container = document.getElementById("profLanguagesContainer");
  if (!container) return;

  const list = Array.isArray(languages) && languages.length
    ? languages
    : [{ language: "", level: "" }];

  container.innerHTML = list.map((item, idx) =>
    createLanguageRowHtml(item.language || "", item.level || "", idx > 0)
  ).join("");
}

function addLanguageRow() {
  const container = document.getElementById("profLanguagesContainer");
  if (!container) return;
  container.insertAdjacentHTML("beforeend", createLanguageRowHtml("", "", true));
}

function collectLanguageRows() {
  const container = document.getElementById("profLanguagesContainer");
  if (!container) return [];

  return Array.from(container.querySelectorAll(".lang-row"))
    .map(row => ({
      language: row.querySelector(".prof-lang-name")?.value || "",
      level: row.querySelector(".prof-lang-level")?.value || ""
    }))
    .filter(item => item.language || item.level);
}

function renderMatches() {
  const user = getCurrentUser();
  const container = document.getElementById("matchCardsContainer");
  if (!container || !user) return;

  const visibleMatches = (state.matches || []).filter(m => !m.cancelled);
  container.innerHTML = visibleMatches.map(m => {
    const applied = (m.applicants || []).includes(user.username);
    const approved = (m.approvedApplicants || []).includes(user.username);
    return `
      <div class="match-card">
        <div>
          <div class="match-title">${m.title} ${approved ? '<span class="status-pill st-ok">Görev Onaylandı</span>' : ""}</div>
          <div class="match-meta">
            <span>📅 ${m.date}</span>
            <span>📍 ${m.city}</span>
            <span class="tag">${m.weapons}</span>
          </div>
        </div>
        <button class="btn-blue ${applied ? "applied" : ""}" onclick="toggleMatchApply('${m.id}')">
          ${applied ? "Başvuruldu ✓" : "Başvur"}
        </button>
      </div>
    `;
  }).join("") || `<div class="card-box portal-subtitle">Aktif müsabaka bulunmuyor.</div>`;
}

function toggleMatchApply(matchId) {
  const user = getCurrentUser();
  if (!user) return;

  if (user.role === "user" && !user.approved) {
    showToast("Hesabınız MHK tarafından onaylanmadan başvuru yapamazsınız.");
    return;
  }

  const match = state.matches.find(m => m.id === matchId);
  if (!match || match.cancelled) return;

  const idx = match.applicants.indexOf(user.username);
  if (idx > -1) {
    match.applicants.splice(idx, 1);
    match.approvedApplicants = (match.approvedApplicants || []).filter(u => u !== user.username);
    showToast(`"${match.title}" başvurunuz geri çekildi.`);
  } else {
    match.applicants.push(user.username);
    showToast(`"${match.title}" için görev başvurunuz alındı.`);
  }

  saveState();
  renderMatches();
  if (document.getElementById("tab-takvim-matris")?.classList.contains("active")) {
    buildSeasonMatrix();
  }
  if (user.role !== "user" && typeof renderMhkPanel === "function") {
    renderMhkPanel();
  }
}

function renderSeminars() {
  const user = getCurrentUser();
  const container = document.getElementById("seminarCardsContainer");
  if (!container || !user) return;

  const list = (state.seminars || []).filter(s => !s.cancelled);
  if (!list.length) {
    container.innerHTML = `<div class="card-box portal-subtitle">Şu anda açık seminer bulunmuyor.</div>`;
    return;
  }

  container.innerHTML = list.map(s => {
    const applied = (s.applicants || []).includes(user.username);
    const approved = (s.approvedApplicants || []).includes(user.username);
    return `
      <div class="match-card">
        <div>
          <div class="match-title">${s.title} ${approved ? '<span class="status-pill st-ok">Kayıt Onaylandı</span>' : ""}</div>
          <div class="match-meta">
            <span>📅 ${s.date}</span>
            <span>📍 ${s.city || s.format || "-"}</span>
            <span class="tag">${s.scope}</span>
          </div>
        </div>
        <button class="btn-blue ${applied ? "applied" : ""}" onclick="toggleSeminarApply('${s.id}')">
          ${applied ? "Başvuruldu ✓" : "Başvur"}
        </button>
      </div>
    `;
  }).join("");
}

function toggleSeminarApply(seminarId) {
  const user = getCurrentUser();
  if (!user) return;

  if (user.role === "user" && !user.approved) {
    showToast("Hesabınız MHK tarafından onaylanmadan seminer başvurusu yapamazsınız.");
    return;
  }

  const sem = (state.seminars || []).find(s => s.id === seminarId);
  if (!sem || sem.cancelled) return;

  sem.applicants = sem.applicants || [];
  const idx = sem.applicants.indexOf(user.username);
  if (idx > -1) {
    sem.applicants.splice(idx, 1);
    sem.approvedApplicants = (sem.approvedApplicants || []).filter(u => u !== user.username);
    showToast(`"${sem.title}" seminer başvurunuz geri çekildi.`);
  } else {
    sem.applicants.push(user.username);
    showToast(`"${sem.title}" semineri için başvurunuz alındı.`);
  }

  saveState();
  renderSeminars();
  if (document.getElementById("tab-takvim-matris")?.classList.contains("active")) {
    buildSeasonMatrix();
  }
  if (user.role !== "user" && typeof renderMhkPanel === "function") {
    renderMhkPanel();
  }
}

function openSeasonMatrix() {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.getElementById("tab-takvim-matris")?.classList.add("active");
  buildSeasonMatrix();
}

function buildSeasonMatrix() {
  const user = getCurrentUser();
  const table = document.getElementById("seasonMatrixTable");
  if (!table || !user) return;

  let html = `<thead><tr><th rowspan="2" class="th-corner">Hafta Sonu</th>`;
  WEAPONS.forEach((w, idx) => {
    html += `<th colspan="${AGE_GROUPS.length}" class="${w.headerClass} ${idx > 0 ? "weapon-divider-left" : ""}">${w.label}</th>`;
  });
  html += `</tr><tr>`;
  WEAPONS.forEach((w, wIdx) => {
    AGE_GROUPS.forEach((age, aIdx) => {
      html += `<th class="${wIdx > 0 && aIdx === 0 ? "weapon-divider-left" : ""}">${age}</th>`;
    });
  });
  html += `</tr></thead><tbody>`;

  WEEKENDS.forEach(weekend => {
    html += `<tr><td class="td-weekend">${weekend}</td>`;
    WEAPONS.forEach((w, wIdx) => {
      AGE_GROUPS.forEach((age, aIdx) => {
        const div = wIdx > 0 && aIdx === 0 ? "weapon-divider-left" : "";
        const key = `${weekend}|${w.key}|${age}`;
        const ev = MATRIX_EVENTS[key];
        if (ev) {
          const isSeminar = ev.type === "seminar";
          const itemObj = isSeminar
            ? (state.seminars || []).find(s => s.id === ev.id)
            : state.matches.find(m => m.id === ev.id);
          const isApplied = Boolean(itemObj && (itemObj.applicants || []).includes(user.username));
          const typeClass = ev.type ? `type-${ev.type}` : "type-national";
          html += `<td class="cell-event ${typeClass} ${isApplied ? "applied-cell" : ""} ${selectedCellKey === key ? "selected-cell" : ""} ${div}" onclick="selectMatrixCell('${key}')">${ev.code}</td>`;
        } else {
          html += `<td class="cell-empty ${div}">—</td>`;
        }
      });
    });
    html += `</tr>`;
  });
  html += `</tbody>`;
  table.innerHTML = html;

  const btn = document.getElementById("matrixApplyBtn");
  if (!btn) return;

  if (selectedCellKey && MATRIX_EVENTS[selectedCellKey]) {
    const [weekend, weapon, age] = selectedCellKey.split("|");
    const ev = MATRIX_EVENTS[selectedCellKey];
    const isSeminar = ev.type === "seminar";
    const itemObj = isSeminar
      ? (state.seminars || []).find(s => s.id === ev.id)
      : state.matches.find(m => m.id === ev.id);
    const applied = Boolean(itemObj && (itemObj.applicants || []).includes(user.username));

    document.getElementById("selectedEventTitle").textContent = `${ev.name} (${weapon} • ${age})`;
    document.getElementById("selectedEventMeta").textContent = `📅 ${weekend} | 📍 ${ev.city}`;
    btn.style.display = "inline-block";
    btn.className = applied ? "btn-blue applied" : "btn-blue";
    btn.textContent = applied ? "Başvuruldu ✓" : "Başvur";
    btn.onclick = () => (isSeminar ? toggleSeminarApply(ev.id) : toggleMatchApply(ev.id));
  } else {
    btn.style.display = "none";
  }
}

function selectMatrixCell(key) {
  selectedCellKey = key;
  buildSeasonMatrix();
}

async function uploadDocument(e) {
  e.preventDefault();
  const user = getCurrentUser();
  const fileInput = document.getElementById("docFileInput");
  const file = fileInput && fileInput.files && fileInput.files[0];
  if (!user || !file) return;

  const dataUrl = await readFileAsDataUrl(file);

  const newDoc = {
    id: "doc-" + Date.now(),
    username: user.username,
    userName: user.name,
    type: document.getElementById("docTypeInput").value,
    fileName: file.name,
    mimeType: file.type || "",
    dataUrl,
    date: new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" }),
    status: "İnceleniyor",
    note: "MHK incelemesi bekleniyor."
  };

  state.documents = Array.isArray(state.documents) ? state.documents : [];
  state.documents.unshift(newDoc);

  const autoApproved = typeof evaluateAndSyncVisa === "function"
    ? evaluateAndSyncVisa(user.username)
    : (syncUserVisaFromDocs(user.username), false);

  try {
    saveState();
  } catch (err) {
    newDoc.dataUrl = "";
    try { saveState(); } catch (_) {}
    showToast("Dosya boyutu büyük olduğu için önizleme saklanamadı, kayıt alındı.");
  }

  fileInput.value = "";
  renderRequiredVisaDocsUi();
  renderUserDocuments(user);
  if (typeof renderMhkPanel === "function") renderMhkPanel();
  if (typeof renderMasterPanel === "function") renderMasterPanel();

  showToast(
    autoApproved
      ? "Tüm zorunlu belgeler tamamlandı; vizeniz otomatik ONAYLANDI."
      : "Belgeniz gönderildi ve MHK ekranına iletildi."
  );
}

function renderUserDocuments(user) {
  renderRequiredVisaDocsUi();
  syncUserVisaFromDocs(user.username);
  const refreshedUser = (state.users || []).find(u => u.username === user.username) || user;

  const licenseEl = document.getElementById("userLicenseDisplay");
  if (licenseEl) {
    licenseEl.textContent = refreshedUser.license ? `${refreshedUser.license} hakem` : "Belirtilmemiş";
  }

  const visaEl = document.getElementById("userVisaStatusDisplay");
  if (visaEl) {
    if (refreshedUser.visaActive) {
      visaEl.textContent = "VİZELİ";
      visaEl.className = "visa-status-active";
    } else {
      visaEl.textContent = "VİZESİZ";
      visaEl.className = "visa-status-inactive";
    }
  }

  const tbody = document.getElementById("userDocsTableBody");
  if (!tbody) return;

  const myDocs = (state.documents || []).filter(d => d.username === refreshedUser.username);
  if (!myDocs.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);">Henüz gönderilmiş belgeniz bulunmuyor.</td></tr>`;
    return;
  }

  tbody.innerHTML = myDocs.map(d => {
    const cls = d.status === "Onaylandı" ? "st-ok" : (d.status === "Reddedildi" ? "st-reject" : "st-wait");
    const fileCell = d.dataUrl
      ? `<button type="button" class="link-btn" onclick="openDocPreview('${d.id}')">${d.fileName}</button>`
      : d.fileName;
    return `
      <tr>
        <td><strong>${d.type}</strong></td>
        <td>${fileCell}</td>
        <td>${d.date}</td>
        <td><span class="status-pill ${cls}">${d.status}</span></td>
        <td style="color:var(--muted);">${d.note || "-"}</td>
      </tr>
    `;
  }).join("");
}

function renderProfilePhotoPreview(dataUrl) {
  const box = document.getElementById("profPhotoPreview");
  if (!box) return;
  box.innerHTML = dataUrl ? `<img src="${dataUrl}" alt="Profil Resmi" />` : "Resim Yok";
}

function handleProfilePhotoChange(e) {
  const file = e && e.target && e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pendingProfilePhotoDataUrl = reader.result;
    renderProfilePhotoPreview(pendingProfilePhotoDataUrl);
  };
  reader.readAsDataURL(file);
}

function syncProfileIdentityRequired() {
  const isCitizen = Boolean(document.getElementById("profIsCitizen")?.checked);
  const tcEl = document.getElementById("profTc");
  const passportEl = document.getElementById("profPassport");
  if (tcEl) tcEl.required = isCitizen;
  if (passportEl) passportEl.required = !isCitizen;
}

function syncDutyFields() {
  const refEl = document.getElementById("dutyReferee");
  const clubEl = document.getElementById("dutyClubRep");
  const provEl = document.getElementById("dutyProvinceRep");
  const coachEl = document.getElementById("dutyCoach");
  if (!refEl || !coachEl) return;

  const refChecked = refEl.checked;
  const clubChecked = clubEl ? clubEl.checked : false;
  const provChecked = provEl ? provEl.checked : false;
  const coachChecked = coachEl.checked;

  document.getElementById("dutyRowReferee")?.classList.toggle("inactive", !refChecked);
  document.getElementById("dutyRowClub")?.classList.toggle("inactive", !clubChecked);
  document.getElementById("dutyRowProvince")?.classList.toggle("inactive", !provChecked);
  document.getElementById("dutyRowCoach")?.classList.toggle("inactive", !coachChecked);

  const licenseEl = document.getElementById("profLicense");
  const regionEl = document.getElementById("profRegion");
  if (licenseEl) { licenseEl.disabled = !refChecked; licenseEl.required = refChecked; }
  if (regionEl) { regionEl.disabled = !refChecked; regionEl.required = refChecked; }

  const coachRegionEl = document.getElementById("coachRegion");
  const coachDegreeEl = document.getElementById("coachDegree");
  if (coachRegionEl) { coachRegionEl.disabled = !coachChecked; coachRegionEl.required = coachChecked; }
  if (coachDegreeEl) { coachDegreeEl.disabled = !coachChecked; coachDegreeEl.required = coachChecked; }
}

function bindProfileEvents() {
  const photoInput = document.getElementById("profPhotoInput");
  if (photoInput && !photoInput.dataset.bound) {
    photoInput.addEventListener("change", handleProfilePhotoChange);
    photoInput.dataset.bound = "1";
  }

  const phoneInput = document.getElementById("profPhone");
  if (phoneInput && !phoneInput.dataset.phoneBound) {
    phoneInput.addEventListener("input", () => handlePhoneInput(phoneInput));
    phoneInput.dataset.phoneBound = "1";
  }

  const citizenEl = document.getElementById("profIsCitizen");
  if (citizenEl && !citizenEl.dataset.requiredBound) {
    citizenEl.addEventListener("change", syncProfileIdentityRequired);
    citizenEl.dataset.requiredBound = "1";
  }

  ["dutyReferee", "dutyClubRep", "dutyProvinceRep", "dutyCoach"].forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.bound) {
      el.addEventListener("change", syncDutyFields);
      el.dataset.bound = "1";
    }
  });
}

function populateProfileForm(user) {
  const parts = (user.name || "").trim().split(/\s+/);
  const defaultFirst = parts.length > 1 ? parts.slice(0, -1).join(" ") : (parts[0] || "");
  const defaultLast = parts.length > 1 ? parts.slice(-1).join(" ") : "";

  const firstEl = document.getElementById("profFirstName");
  const lastEl = document.getElementById("profLastName");
  if (firstEl) firstEl.value = user.firstName || defaultFirst;
  if (lastEl) lastEl.value = user.lastName || defaultLast;

  pendingProfilePhotoDataUrl = user.photoDataUrl || null;
  renderProfilePhotoPreview(pendingProfilePhotoDataUrl);

  const photoInput = document.getElementById("profPhotoInput");
  if (photoInput) photoInput.value = "";

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

  setVal("profBirthDate", user.birthDate || "");
  setVal("profGender", user.gender || "Erkek");
  setVal("profEducation", user.education || "Lisans");
  setVal("profPhone", formatTurkishPhone(user.phone || ""));
  setVal("profEmail", user.email || "");

  const duties = user.duties || {
    referee: user.role === "user" || Boolean(user.license),
    clubRep: false,
    provinceRep: false,
    coach: false
  };

  setChk("dutyReferee", duties.referee);
  setChk("dutyClubRep", duties.clubRep);
  setChk("dutyProvinceRep", duties.provinceRep);
  setChk("dutyCoach", duties.coach);

  setVal("profLicense", user.license || "Ulusal");
  setVal("profRegion", user.region || "");
  setVal("coachRegion", user.coachRegion || user.region || "");
  setVal("coachDegree", user.coachDegree || "");

  const isCitizen = user.isCitizen !== false;
  setChk("profIsCitizen", isCitizen);
  if (typeof toggleIdentityInput === "function") {
    toggleIdentityInput("profIsCitizen", "profTcGroup", "profPassportGroup");
  }
  setVal("profTc", user.tc || "");
  setVal("profPassport", user.passport || "");

  setVal("profCity", user.city || user.region || "");
  setVal("profDistrict", user.district || "");
  setVal("profNeighborhood", user.neighborhood || "");
  setVal("profStreet", user.street || "");
  setVal("profBuilding", user.building || "");

  setVal("profBank", user.bank || "");
  setVal("profIban", user.iban || "");
  setChk("profKvkkApproved", user.kvkkApproved);

  setVal("profHeight", user.height || "");
  setVal("profWeight", user.weight || "");
  setVal("profBlood", user.blood || "");
  renderLanguageRows(user.languages);

  bindProfileEvents();
  syncProfileIdentityRequired();
  syncDutyFields();
}

function saveProfile(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) return;

  const formattedPhone = formatTurkishPhone(document.getElementById("profPhone")?.value || "");
  if (formattedPhone.replace(/\D/g, "").length !== 11) {
    showToast("Telefon numarası 11 haneli olmalıdır (örn: 0533 414 96 51).");
    return;
  }

  const isCitizen = Boolean(document.getElementById("profIsCitizen")?.checked);
  const tcVal = (document.getElementById("profTc")?.value || "").trim();
  const passportVal = (document.getElementById("profPassport")?.value || "").trim();
  if (isCitizen && !tcVal) { showToast("T.C. Kimlik Numarası zorunludur."); return; }
  if (!isCitizen && !passportVal) { showToast("Pasaport Numarası zorunludur."); return; }

  const duties = {
    referee: Boolean(document.getElementById("dutyReferee")?.checked),
    clubRep: Boolean(document.getElementById("dutyClubRep")?.checked),
    provinceRep: Boolean(document.getElementById("dutyProvinceRep")?.checked),
    coach: Boolean(document.getElementById("dutyCoach")?.checked)
  };
  if (!duties.referee && !duties.clubRep && !duties.provinceRep && !duties.coach) {
    showToast("Görev bölümünde en az bir seçenek işaretlemelisiniz.");
    return;
  }

  const profLicense = document.getElementById("profLicense")?.value || "";
  const profRegion = document.getElementById("profRegion")?.value || "";
  if (duties.referee && (!profLicense || !profRegion)) {
    showToast("Hakem seçiliyse Hakemlik Derecesi ve Bölgesi zorunludur.");
    return;
  }

  const coachRegion = document.getElementById("coachRegion")?.value || "";
  const coachDegree = document.getElementById("coachDegree")?.value || "";
  if (duties.coach && (!coachRegion || !coachDegree)) {
    showToast("Antrenör seçiliyse Bölgesi ve Derecesi zorunludur.");
    return;
  }

  if (!Boolean(document.getElementById("profKvkkApproved")?.checked)) {
    showToast("KVKK onay kutusunu işaretlemelisiniz.");
    return;
  }

  const languages = collectLanguageRows();
  if (languages.find(x => !x.language || !x.level)) {
    showToast("Eklediğiniz dil satırında hem dil hem seviye seçmelisiniz.");
    return;
  }

  const firstName = (document.getElementById("profFirstName")?.value || "").trim();
  const lastName = (document.getElementById("profLastName")?.value || "").trim();

  user.firstName = firstName;
  user.lastName = lastName;
  user.name = `${firstName} ${lastName}`.trim();
  if (pendingProfilePhotoDataUrl) user.photoDataUrl = pendingProfilePhotoDataUrl;

  user.birthDate = document.getElementById("profBirthDate")?.value || "";
  user.gender = document.getElementById("profGender")?.value || "Erkek";
  user.education = document.getElementById("profEducation")?.value || "Lisans";
  user.phone = formattedPhone;
  user.email = (document.getElementById("profEmail")?.value || "").trim();
  user.duties = duties;

  if (duties.referee) { user.license = profLicense; user.region = profRegion; }
  if (duties.coach) { user.coachRegion = coachRegion; user.coachDegree = coachDegree; }

  user.isCitizen = isCitizen;
  user.tc = isCitizen ? tcVal : "";
  user.passport = !isCitizen ? passportVal : "";

  user.city = document.getElementById("profCity")?.value || "";
  user.district = (document.getElementById("profDistrict")?.value || "").trim();
  user.neighborhood = (document.getElementById("profNeighborhood")?.value || "").trim();
  user.street = (document.getElementById("profStreet")?.value || "").trim();
  user.building = (document.getElementById("profBuilding")?.value || "").trim();

  user.bank = document.getElementById("profBank")?.value || "";
  user.iban = (document.getElementById("profIban")?.value || "").trim();
  user.kvkkApproved = Boolean(document.getElementById("profKvkkApproved")?.checked);

  user.height = (document.getElementById("profHeight")?.value || "").trim();
  user.weight = (document.getElementById("profWeight")?.value || "").trim();
  user.blood = document.getElementById("profBlood")?.value || "";
  user.languages = languages;

  saveState();
  const nameBadge = document.getElementById("currentUserName");
  if (nameBadge) nameBadge.textContent = user.name;

  renderUserDocuments(user);
  showToast("Tüm profil bilgileriniz kaydedildi.");
}
