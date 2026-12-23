let pendingProfilePhotoDataUrl = null;

function renderMatches() {
  const user = getCurrentUser();
  const container = document.getElementById("matchCardsContainer");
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
  if (document.getElementById("tab-takvim-matris").classList.contains("active")) {
    buildSeasonMatrix();
  }
  if (user.role !== "user") renderMhkPanel();
}

function openSeasonMatrix() {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.getElementById("tab-takvim-matris").classList.add("active");
  buildSeasonMatrix();
}

function buildSeasonMatrix() {
  const user = getCurrentUser();
  const table = document.getElementById("seasonMatrixTable");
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
          const matchObj = state.matches.find(m => m.id === ev.id);
          const isApplied = matchObj && matchObj.applicants.includes(user.username);
          html += `<td class="cell-event ${isApplied ? "applied-cell" : ""} ${selectedCellKey === key ? "selected-cell" : ""} ${div}" onclick="selectMatrixCell('${key}')">${ev.code}</td>`;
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
  if (selectedCellKey && MATRIX_EVENTS[selectedCellKey]) {
    const [weekend, weapon, age] = selectedCellKey.split("|");
    const ev = MATRIX_EVENTS[selectedCellKey];
    const matchObj = state.matches.find(m => m.id === ev.id);
    const applied = matchObj && matchObj.applicants.includes(user.username);
    document.getElementById("selectedEventTitle").textContent = `${ev.name} (${weapon} • ${age})`;
    document.getElementById("selectedEventMeta").textContent = `📅 ${weekend} | 📍 ${ev.city}`;
    btn.style.display = "inline-block";
    btn.className = applied ? "btn-blue applied" : "btn-blue";
    btn.textContent = applied ? "Başvuruldu ✓" : "Başvur";
    btn.onclick = () => toggleMatchApply(ev.id);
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
  if (!fileInput.files.length) return;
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
  document.getElementById("userLicenseDisplay").textContent = user.license ? `${user.license} hakem` : "Belirtilmemiş";
  const visaEl = document.getElementById("userVisaStatusDisplay");
  if (user.visaActive) {
    visaEl.textContent = "VİZELİ";
    visaEl.className = "visa-status-active";
  } else {
    visaEl.textContent = "VİZESİZ";
    visaEl.className = "visa-status-inactive";
  }

  const tbody = document.getElementById("userDocsTableBody");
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
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pendingProfilePhotoDataUrl = reader.result;
    renderProfilePhotoPreview(pendingProfilePhotoDataUrl);
  };
  reader.readAsDataURL(file);
}

function syncDutyFields() {
  const refChecked = document.getElementById("dutyReferee").checked;
  const clubChecked = document.getElementById("dutyClubRep").checked;
  const provChecked = document.getElementById("dutyProvinceRep").checked;
  const coachChecked = document.getElementById("dutyCoach").checked;

  document.getElementById("dutyRowReferee").classList.toggle("inactive", !refChecked);
  document.getElementById("dutyRowClub").classList.toggle("inactive", !clubChecked);
  document.getElementById("dutyRowProvince").classList.toggle("inactive", !provChecked);
  document.getElementById("dutyRowCoach").classList.toggle("inactive", !coachChecked);

  document.getElementById("profLicense").disabled = !refChecked;
  document.getElementById("profRegion").disabled = !refChecked;

  document.getElementById("coachRegion").disabled = !coachChecked;
  document.getElementById("coachDegree").disabled = !coachChecked;
}

function populateProfileForm(user) {
  const parts = (user.name || "").trim().split(/\s+/);
  const defaultFirst = parts.length > 1 ? parts.slice(0, -1).join(" ") : (parts[0] || "");
  const defaultLast = parts.length > 1 ? parts.slice(-1).join(" ") : "";

  document.getElementById("profFirstName").value = user.firstName || defaultFirst;
  document.getElementById("profLastName").value = user.lastName || defaultLast;

  pendingProfilePhotoDataUrl = user.photoDataUrl || null;
  renderProfilePhotoPreview(pendingProfilePhotoDataUrl);
  const photoInput = document.getElementById("profPhotoInput");
  if (photoInput) photoInput.value = "";

  document.getElementById("profBirthDate").value = user.birthDate || "";
  document.getElementById("profGender").value = user.gender || "Erkek";
  document.getElementById("profEducation").value = user.education || "Lisans";
  document.getElementById("profPhone").value = user.phone || "";
  document.getElementById("profEmail").value = user.email || "";

  const duties = user.duties || {
    referee: user.role === "user" || Boolean(user.license),
    clubRep: false,
    provinceRep: false,
    coach: false
  };
  document.getElementById("dutyReferee").checked = Boolean(duties.referee);
  document.getElementById("dutyClubRep").checked = Boolean(duties.clubRep);
  document.getElementById("dutyProvinceRep").checked = Boolean(duties.provinceRep);
  document.getElementById("dutyCoach").checked = Boolean(duties.coach);

  document.getElementById("profLicense").value = user.license || "Ulusal";
  document.getElementById("profRegion").value = user.region || "";
  document.getElementById("coachRegion").value = user.coachRegion || user.region || "";
  document.getElementById("coachDegree").value = user.coachDegree || "";
  syncDutyFields();

  const isCitizen = user.isCitizen !== false;
  document.getElementById("profIsCitizen").checked = isCitizen;
  toggleIdentityInput("profIsCitizen", "profTcGroup", "profPassportGroup");
  document.getElementById("profTc").value = user.tc || "";
  document.getElementById("profPassport").value = user.passport || "";

  document.getElementById("profCity").value = user.city || user.region || "";
  document.getElementById("profDistrict").value = user.district || "";
  document.getElementById("profNeighborhood").value = user.neighborhood || "";
  document.getElementById("profStreet").value = user.street || "";
  document.getElementById("profBuilding").value = user.building || "";

  document.getElementById("profBank").value = user.bank || "";
  document.getElementById("profIban").value = user.iban || "";
  document.getElementById("profKvkkApproved").checked = Boolean(user.kvkkApproved);

  document.getElementById("profHeight").value = user.height || "";
  document.getElementById("profWeight").value = user.weight || "";
  document.getElementById("profBlood").value = user.blood || "";
}

function saveProfile(e) {
  e.preventDefault();
  const user = getCurrentUser();
  const firstName = document.getElementById("profFirstName").value.trim();
  const lastName = document.getElementById("profLastName").value.trim();
  const isCitizen = document.getElementById("profIsCitizen").checked;

  user.firstName = firstName;
  user.lastName = lastName;
  user.name = `${firstName} ${lastName}`.trim();
  if (pendingProfilePhotoDataUrl) {
    user.photoDataUrl = pendingProfilePhotoDataUrl;
  }

  user.birthDate = document.getElementById("profBirthDate").value;
  user.gender = document.getElementById("profGender").value;
  user.education = document.getElementById("profEducation").value;
  user.phone = document.getElementById("profPhone").value.trim();
  user.email = document.getElementById("profEmail").value.trim();

  const duties = {
    referee: document.getElementById("dutyReferee").checked,
    clubRep: document.getElementById("dutyClubRep").checked,
    provinceRep: document.getElementById("dutyProvinceRep").checked,
    coach: document.getElementById("dutyCoach").checked
  };
  user.duties = duties;

  if (duties.referee) {
    user.license = document.getElementById("profLicense").value;
    user.region = document.getElementById("profRegion").value;
  }
  if (duties.coach) {
    user.coachRegion = document.getElementById("coachRegion").value;
    user.coachDegree = document.getElementById("coachDegree").value;
  }

  user.isCitizen = isCitizen;
  user.tc = isCitizen ? document.getElementById("profTc").value.trim() : "";
  user.passport = !isCitizen ? document.getElementById("profPassport").value.trim() : "";

  user.city = document.getElementById("profCity").value;
  user.district = document.getElementById("profDistrict").value.trim();
  user.neighborhood = document.getElementById("profNeighborhood").value.trim();
  user.street = document.getElementById("profStreet").value.trim();
  user.building = document.getElementById("profBuilding").value.trim();

  user.bank = document.getElementById("profBank").value;
  user.iban = document.getElementById("profIban").value.trim();
  user.kvkkApproved = document.getElementById("profKvkkApproved").checked;

  user.height = document.getElementById("profHeight").value.trim();
  user.weight = document.getElementById("profWeight").value.trim();
  user.blood = document.getElementById("profBlood").value;

  saveState();
  document.getElementById("currentUserName").textContent = user.name;
  renderUserDocuments(user);
  showToast("Tüm profil bilgileriniz kaydedildi.");
}
