let pendingProfilePhotoDataUrl = null;

function renderMatches() {
  const user = getCurrentUser();
  const container = document.getElementById("matchCardsContainer");
  if (!container || !user) return;

  container.innerHTML = state.matches.map(m => {
    const applied = m.applicants.includes(user.username);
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
  }).join("");
}

function toggleMatchApply(matchId) {
  const user = getCurrentUser();
  if (!user) return;

  if (user.role === "user" && !user.approved) {
    showToast("Hesabınız MHK tarafından onaylanmadan başvuru yapamazsınız.");
    return;
  }

  const match = state.matches.find(m => m.id === matchId);
  if (!match) return;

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

  const list = state.seminars || [];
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
            <span>💻 ${s.format}</span>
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
  if (!sem) return;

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

function uploadDocument(e) {
  e.preventDefault();
  const user = getCurrentUser();
  const fileInput = document.getElementById("docFileInput");
  if (!user || !fileInput || !fileInput.files.length) return;

  const newDoc = {
    id: "doc-" + Date.now(),
    username: user.username,
    userName: user.name,
    type: document.getElementById("docTypeInput").value,
    fileName: fileInput.files[0].name,
    date: new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" }),
    status: "İnceleniyor",
    note: "MHK incelemesi bekleniyor."
  };

  state.documents.unshift(newDoc);
  saveState();
  fileInput.value = "";
  renderUserDocuments(user);
  showToast("Belgeniz gönderildi ve MHK ekranına iletildi.");
}

function renderUserDocuments(user) {
  const licenseEl = document.getElementById("userLicenseDisplay");
  if (licenseEl) {
    licenseEl.textContent = user.license ? `${user.license} hakem` : "Belirtilmemiş";
  }

  const visaEl = document.getElementById("userVisaStatusDisplay");
  if (visaEl) {
    if (user.visaActive) {
      visaEl.textContent = "VİZELİ";
      visaEl.className = "visa-status-active";
    } else {
      visaEl.textContent = "VİZESİZ";
      visaEl.className = "visa-status-inactive";
    }
  }

  const tbody = document.getElementById("userDocsTableBody");
  if (!tbody) return;

  const myDocs = state.documents.filter(d => d.username === user.username);
  if (!myDocs.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--muted);">Henüz gönderilmiş belgeniz bulunmuyor.</td></tr>`;
    return;
  }

  tbody.innerHTML = myDocs.map(d => {
    const cls = d.status === "Onaylandı" ? "st-ok" : (d.status === "Reddedildi" ? "st-reject" : "st-wait");
    return `
      <tr>
        <td><strong>${d.type}</strong></td>
        <td>${d.fileName}</td>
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
  if (dataUrl) {
    box.innerHTML = `<img src="${dataUrl}" alt="Profil Resmi" />`;
  } else {
    box.textContent = "Resim Yok";
  }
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

  ["profLicense", "profRegion"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = !refChecked;
  });

  ["coachRegion", "coachDegree"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = !coachChecked;
  });
}

function bindProfileEvents() {
  const photoInput = document.getElementById("profPhotoInput");
  if (photoInput && !photoInput.dataset.bound) {
    photoInput.addEventListener("change", handleProfilePhotoChange);
    photoInput.dataset.bound = "1";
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

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };

  setVal("profBirthDate", user.birthDate || "");
  setVal("profGender", user.gender || "Erkek");
  setVal("profEducation", user.education || "Lisans");
  setVal("profPhone", user.phone || "");
  setVal("profEmail", user.email || "");

  const duties = user.duties || {
    referee: user.role === "user" || Boolean(user.license),
    clubRep: false,
    provinceRep: false,
    coach: false
  };

  const setChk = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.checked = Boolean(val);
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

  bindProfileEvents();
  syncDutyFields();
}

function saveProfile(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) return;

  const firstName = (document.getElementById("profFirstName")?.value || "").trim();
  const lastName = (document.getElementById("profLastName")?.value || "").trim();
  const isCitizen = Boolean(document.getElementById("profIsCitizen")?.checked);

  user.firstName = firstName;
  user.lastName = lastName;
  user.name = `${firstName} ${lastName}`.trim();

  if (pendingProfilePhotoDataUrl) {
    user.photoDataUrl = pendingProfilePhotoDataUrl;
  }

  user.birthDate = document.getElementById("profBirthDate")?.value || "";
  user.gender = document.getElementById("profGender")?.value || "Erkek";
  user.education = document.getElementById("profEducation")?.value || "Lisans";
  user.phone = (document.getElementById("profPhone")?.value || "").trim();
  user.email = (document.getElementById("profEmail")?.value || "").trim();

  const duties = {
    referee: Boolean(document.getElementById("dutyReferee")?.checked),
    clubRep: Boolean(document.getElementById("dutyClubRep")?.checked),
    provinceRep: Boolean(document.getElementById("dutyProvinceRep")?.checked),
    coach: Boolean(document.getElementById("dutyCoach")?.checked)
  };
  user.duties = duties;

  if (duties.referee) {
    user.license = document.getElementById("profLicense")?.value || "Ulusal";
    user.region = document.getElementById("profRegion")?.value || "";
  }
  if (duties.coach) {
    user.coachRegion = document.getElementById("coachRegion")?.value || "";
    user.coachDegree = document.getElementById("coachDegree")?.value || "";
  }

  user.isCitizen = isCitizen;
  user.tc = isCitizen ? (document.getElementById("profTc")?.value || "").trim() : "";
  user.passport = !isCitizen ? (document.getElementById("profPassport")?.value || "").trim() : "";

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

  saveState();
  const nameBadge = document.getElementById("currentUserName");
  if (nameBadge) nameBadge.textContent = user.name;

  renderUserDocuments(user);
  showToast("Tüm profil bilgileriniz kaydedildi.");
}
