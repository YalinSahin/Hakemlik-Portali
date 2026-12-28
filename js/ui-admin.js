let selectedRequiredDocIds = new Set();

const MASTER_ROLE_OPTIONS = [
  { key: "referee", label: "Hakemlik", detailKey: "refereeLevel", levels: ["Aday", "İl", "Ulusal", "Uluslararası"] },
  { key: "coach", label: "Antrenörlük", detailKey: "coachLevel", levels: ["1. Kademe", "2. Kademe", "3. Kademe", "4. Kademe", "5. Kademe"] },
  { key: "provinceRep", label: "İl Temsilciliği", detailKey: "provinceLevel", levels: ["İl Temsilcisi", "Bölge Koordinatörü"] },
  { key: "federation", label: "Federasyon", detailKey: "federationLevel", levels: ["Master", "Genel Sekreterlik", "Yönetim Kurulu"] }
];

function ensureUserAccessShape(user) {
  user.duties = Object.assign({
    referee: user.role === "user",
    coach: false,
    provinceRep: false,
    federation: user.role === "master"
  }, user.duties || {});

  user.roleDetails = Object.assign({
    refereeLevel: user.license || "Aday",
    coachLevel: user.coachDegree || "1. Kademe",
    provinceLevel: user.provinceLevel || "İl Temsilcisi",
    federationLevel: user.federationLevel || (user.role === "master" ? "Master" : "Yönetim Kurulu")
  }, user.roleDetails || {});

  user.permissions = Object.assign({
    canApproveDocs: false,
    mhk: user.role === "mhk",
    technicalBoard: false
  }, user.permissions || {});
}

function formatPickerDateTr(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  return (d && m && y) ? `${d}.${m}.${y}` : isoDate;
}

function formatMatchDateRange(startIso, endIso) {
  const startTr = formatPickerDateTr(startIso);
  const endTr = formatPickerDateTr(endIso);
  if (startTr && endTr && startTr !== endTr) return `${startTr} – ${endTr}`;
  return startTr || endTr || "-";
}

function parseMatchRangeToIso(match) {
  if (match.startDate || match.endDate) {
    return {
      startIso: match.startDate || "",
      endIso: match.endDate || match.startDate || ""
    };
  }
  const parts = String(match.date || "").split(/[–-]/).map(s => s.trim());
  const toIso = tr => {
    const m = tr.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
  };
  const startIso = toIso(parts[0] || "");
  const endIso = toIso(parts[1] || parts[0] || "");
  return { startIso, endIso };
}

function populateCitySelectIfNeeded(selectEl, selectedValue) {
  if (!selectEl) return;
  if (!selectEl.options.length && typeof TURKEY_CITIES !== "undefined") {
    selectEl.innerHTML = TURKEY_CITIES.map(c => `<option value="${c}">${c}</option>`).join("");
  }
  if (selectedValue) selectEl.value = selectedValue;
}

function normalizeApplicantUsername(entry) {
  if (!entry) return "";
  if (typeof entry === "string") return entry;
  return String(entry.username || entry.tc || entry.user || "");
}

function findUserByKey(key) {
  return (state.users || []).find(u => u.username === key || u.tc === key) || null;
}

function getDisplayNameByKey(key) {
  const u = findUserByKey(key);
  return u ? u.name : "Kayıtlı Hakem";
}

function openRefereeListModal() {
  const modal = document.getElementById("refereeListModal");
  const tbody = document.getElementById("refereeListModalBody");
  if (!modal || !tbody) return;

  const referees = (state.users || []).filter(u =>
    u.role === "user" || Boolean(u.duties?.referee)
  );

  tbody.innerHTML = referees.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.license || "-"}</td>
      <td>${u.region || u.city || "-"}</td>
      <td>
        <span class="status-pill ${u.visaActive ? "st-ok" : "st-reject"}">
          ${u.visaActive ? "VİZELİ" : "VİZESİZ"}
        </span>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="portal-subtitle">Kayıtlı hakem bulunmuyor.</td></tr>`;

  document.body.classList.remove("printing-match-pdf");
  modal.classList.add("open");
}

function closeRefereeListModal() {
  document.getElementById("refereeListModal")?.classList.remove("open");
}

function closeMatchApprovedRefereesModal() {
  document.getElementById("matchApprovedRefereesModal")?.classList.remove("open");
  document.body.classList.remove("printing-match-pdf");
}

function masterAddMatch(e) {
  e.preventDefault();
  const title = (document.getElementById("newMatchTitle")?.value || "").trim();
  const startDate = (
    document.getElementById("newMatchStartDate")?.value ||
    document.getElementById("newMatchDate")?.value ||
    ""
  ).trim();
  const endDate = (
    document.getElementById("newMatchEndDate")?.value ||
    startDate
  ).trim();
  const city = document.getElementById("newMatchCity")?.value || "";
  const weapons = (document.getElementById("newMatchWeapons")?.value || "").trim();
  if (!title || !startDate || !endDate || !city || !weapons) return;

  if (endDate < startDate) {
    showToast("Bitiş tarihi başlangıç tarihinden önce olamaz.");
    return;
  }

  state.matches.unshift({
    id: "m-" + Date.now(),
    title,
    startDate,
    endDate,
    date: formatMatchDateRange(startDate, endDate),
    city,
    weapons,
    applicants: [],
    approvedApplicants: [],
    cancelled: false
  });

  saveState();
  e.target.reset();
  renderMasterPanel();
  if (typeof renderMatches === "function") renderMatches();
  if (typeof renderMhkPanel === "function") renderMhkPanel();
  showToast("Yeni müsabaka yayınlandı.");
}

function openEditMatchModal(matchId) {
  const m = (state.matches || []).find(x => x.id === matchId);
  const modal = document.getElementById("editMatchModal");
  if (!m || !modal) return;

  const { startIso, endIso } = parseMatchRangeToIso(m);
  document.getElementById("editMatchIdInput").value = m.id;
  document.getElementById("editMatchTitle").value = m.title || "";
  document.getElementById("editMatchStartDate").value = startIso;
  document.getElementById("editMatchEndDate").value = endIso;
  document.getElementById("editMatchWeapons").value = m.weapons || "";
  populateCitySelectIfNeeded(document.getElementById("editMatchCity"), m.city || "");

  modal.classList.add("open");
  document.getElementById("editMatchTitle")?.focus();
}

function closeEditMatchModal() {
  document.getElementById("editMatchModal")?.classList.remove("open");
}

function submitEditMatch(e) {
  e.preventDefault();
  const matchId = document.getElementById("editMatchIdInput")?.value || "";
  const m = (state.matches || []).find(x => x.id === matchId);
  if (!m) return;

  const title = (document.getElementById("editMatchTitle")?.value || "").trim();
  const startDate = (document.getElementById("editMatchStartDate")?.value || "").trim();
  const endDate = (document.getElementById("editMatchEndDate")?.value || "").trim();
  const city = document.getElementById("editMatchCity")?.value || "";
  const weapons = (document.getElementById("editMatchWeapons")?.value || "").trim();

  if (!title || !startDate || !endDate || !city || !weapons) return;
  if (endDate < startDate) {
    showToast("Bitiş tarihi başlangıç tarihinden önce olamaz.");
    return;
  }

  m.title = title;
  m.startDate = startDate;
  m.endDate = endDate;
  m.date = formatMatchDateRange(startDate, endDate);
  m.city = city;
  m.weapons = weapons;

  saveState();
  closeEditMatchModal();
  renderMasterPanel();
  if (typeof renderMatches === "function") renderMatches();
  if (typeof renderMhkPanel === "function") renderMhkPanel();
  showToast("Müsabaka güncellendi.");
}

function toggleCancelMatch(matchId) {
  const m = (state.matches || []).find(x => x.id === matchId);
  if (!m) return;
  m.cancelled = !m.cancelled;
  saveState();
  renderMasterPanel();
  renderMatches();
  if (typeof renderMhkPanel === "function") renderMhkPanel();
  showToast(m.cancelled ? `"${m.title}" iptal edildi.` : `"${m.title}" yeniden yayına alındı.`);
}

function mhkAddSeminar(e) {
  e.preventDefault();
  const title = (document.getElementById("newSeminarTitle")?.value || "").trim();
  const rawDate = (document.getElementById("newSeminarDate")?.value || "").trim();
  const date = formatPickerDateTr(rawDate);
  const city = document.getElementById("newSeminarCity")?.value || "";
  const scope = (document.getElementById("newSeminarScope")?.value || "").trim();
  if (!title || !date || !city || !scope) return;

  state.seminars = state.seminars || [];
  state.seminars.unshift({
    id: "s-" + Date.now(),
    title,
    date,
    city,
    format: city,
    scope,
    applicants: [],
    approvedApplicants: [],
    cancelled: false
  });

  saveState();
  e.target.reset();
  renderMhkPanel();
  renderSeminars();
  showToast("Yeni seminer yayınlandı.");
}

function toggleCancelSeminar(seminarId) {
  const s = (state.seminars || []).find(x => x.id === seminarId);
  if (!s) return;
  s.cancelled = !s.cancelled;
  saveState();
  renderMhkPanel();
  renderSeminars();
  showToast(s.cancelled ? `"${s.title}" iptal edildi.` : `"${s.title}" yeniden yayına alındı.`);
}

function masterResetAllVisas() {
  if (!confirm("Tüm hakemlerin vize durumu VİZESİZ olarak sıfırlansın mı?")) return;

  (state.users || []).forEach(u => {
    u.visaActive = false;
  });

  (state.documents || []).forEach(d => {
    if (d.status === "Onaylandı") {
      d.status = "İnceleniyor";
      d.note = "Yeni sezon vize dönemi için yeniden onay bekleniyor.";
    }
  });

  saveState();
  renderMasterPanel();
  if (typeof renderMhkPanel === "function") renderMhkPanel();
  const current = getCurrentUser();
  if (current && typeof renderUserDocuments === "function") renderUserDocuments(current);
  showToast("Tüm vizeler VİZESİZ olarak sıfırlandı.");
}

function toggleUserDuty(username, dutyKey, checked) {
  const user = findUserByKey(username);
  if (!user) return;
  ensureUserAccessShape(user);

  user.duties[dutyKey] = Boolean(checked);
  if (dutyKey === "referee" && checked && !user.roleDetails.refereeLevel) {
    user.roleDetails.refereeLevel = user.license || "Aday";
  }
  if (dutyKey === "referee" && user.roleDetails.refereeLevel) {
    user.license = user.roleDetails.refereeLevel;
  }

  saveState();
  renderMasterUsersTable();
  if (typeof renderApp === "function") renderApp();
  showToast("Kullanıcı rolü güncellendi.");
}

function updateUserRoleDetail(username, detailKey, value) {
  const user = findUserByKey(username);
  if (!user) return;
  ensureUserAccessShape(user);

  user.roleDetails[detailKey] = value;
  if (detailKey === "refereeLevel") {
    user.license = value;
  } else if (detailKey === "coachLevel") {
    user.coachDegree = value;
  } else if (detailKey === "provinceLevel") {
    user.provinceLevel = value;
  } else if (detailKey === "federationLevel") {
    user.federationLevel = value;
  }

  saveState();
  renderMasterUsersTable();
  showToast("Rol seviyesi güncellendi.");
}

function toggleUserPermission(username, key, checked) {
  const user = findUserByKey(username);
  if (!user) return;
  ensureUserAccessShape(user);

  user.permissions[key] = Boolean(checked);
  if (key === "mhk" && checked) {
    user.permissions.canApproveDocs = true;
  }

  saveState();
  renderMasterUsersTable();
  if (typeof renderApp === "function") renderApp();
  showToast("Ekstra yetki güncellendi.");
}

function masterAddRequiredDoc(e) {
  e.preventDefault();
  const input = document.getElementById("newRequiredDocLabel");
  const reqCheckbox = document.getElementById("newRequiredDocMandatory");
  const label = (input?.value || "").trim();
  if (!label) return;

  const list = getRequiredVisaDocs();
  if (list.some(x => x.label.toLowerCase() === label.toLowerCase())) {
    showToast("Bu evrak türü zaten listede var.");
    return;
  }

  list.push({
    id: "doc-req-" + Date.now(),
    label,
    required: Boolean(reqCheckbox?.checked)
  });
  state.visaDocsCustomized = true;

  (state.users || []).forEach(u => evaluateAndSyncVisa(u.username));
  saveState();
  if (input) input.value = "";
  renderMasterRequiredDocsList();
  if (typeof renderRequiredVisaDocsUi === "function") renderRequiredVisaDocsUi();
  const current = getCurrentUser();
  if (current && typeof renderUserDocuments === "function") renderUserDocuments(current);
  showToast("Vize evrak listesi güncellendi.");
}

function toggleRequiredDocMandatory(id) {
  const list = getRequiredVisaDocs();
  const item = list.find(x => x.id === id);
  if (!item) return;
  item.required = !item.required;
  (state.users || []).forEach(u => evaluateAndSyncVisa(u.username));
  saveState();
  renderMasterRequiredDocsList();
  if (typeof renderRequiredVisaDocsUi === "function") renderRequiredVisaDocsUi();
  showToast("Zorunluluk durumu güncellendi.");
}

function toggleSelectAllRequiredDocs(checked) {
  const list = getRequiredVisaDocs();
  selectedRequiredDocIds = checked ? new Set(list.map(x => x.id)) : new Set();
  renderMasterRequiredDocsList();
}

function toggleRequiredDocSelection(id, checked) {
  if (checked) selectedRequiredDocIds.add(id);
  else selectedRequiredDocIds.delete(id);
  const selectAllEl = document.getElementById("masterSelectAllRequiredDocs");
  if (selectAllEl) {
    const total = getRequiredVisaDocs().length;
    selectAllEl.checked = total > 0 && selectedRequiredDocIds.size === total;
  }
}

function removeRequiredDoc(id) {
  state.requiredVisaDocs = getRequiredVisaDocs().filter(x => x.id !== id);
  state.visaDocsCustomized = true;
  selectedRequiredDocIds.delete(id);

  (state.users || []).forEach(u => evaluateAndSyncVisa(u.username));
  saveState();
  renderMasterRequiredDocsList();
  if (typeof renderRequiredVisaDocsUi === "function") renderRequiredVisaDocsUi();
  const current = getCurrentUser();
  if (current && typeof renderUserDocuments === "function") renderUserDocuments(current);
  showToast("Evrak listeden kaldırıldı.");
}

function removeSelectedRequiredDocs() {
  if (!selectedRequiredDocIds.size) {
    showToast("Silmek için en az bir evrak seçin.");
    return;
  }
  const count = selectedRequiredDocIds.size;
  state.requiredVisaDocs = getRequiredVisaDocs().filter(x => !selectedRequiredDocIds.has(x.id));
  state.visaDocsCustomized = true;
  selectedRequiredDocIds.clear();

  const selectAllEl = document.getElementById("masterSelectAllRequiredDocs");
  if (selectAllEl) selectAllEl.checked = false;

  (state.users || []).forEach(u => evaluateAndSyncVisa(u.username));
  saveState();
  renderMasterRequiredDocsList();
  if (typeof renderRequiredVisaDocsUi === "function") renderRequiredVisaDocsUi();
  const current = getCurrentUser();
  if (current && typeof renderUserDocuments === "function") renderUserDocuments(current);
  showToast(`${count} evrak listeden silindi.`);
}

function renderMasterRequiredDocsList() {
  const box = document.getElementById("masterRequiredDocsList");
  if (!box) return;

  const list = getRequiredVisaDocs();
  const validIds = new Set(list.map(x => x.id));
  selectedRequiredDocIds = new Set([...selectedRequiredDocIds].filter(id => validIds.has(id)));

  const selectAllEl = document.getElementById("masterSelectAllRequiredDocs");
  if (selectAllEl) {
    selectAllEl.checked = list.length > 0 && selectedRequiredDocIds.size === list.length;
  }

  box.innerHTML = list.map(item => `
    <div class="applicant-row">
      <div style="display:flex; align-items:center; gap:10px;">
        <input
          type="checkbox"
          style="width:16px; height:16px; cursor:pointer;"
          ${selectedRequiredDocIds.has(item.id) ? "checked" : ""}
          onchange="toggleRequiredDocSelection('${item.id}', this.checked)"
        />
        <div>
          <strong>${item.label}</strong>
          <span class="status-pill ${item.required ? "st-wait" : "st-ok"}" style="margin-left:8px;">
            ${item.required ? "Zorunlu" : "İsteğe Bağlı"}
          </span>
        </div>
      </div>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn-ghost" onclick="toggleRequiredDocMandatory('${item.id}')">
          ${item.required ? "İsteğe Bağlı Yap" : "Zorunlu Yap"}
        </button>
        <button type="button" class="btn-red" onclick="removeRequiredDoc('${item.id}')">Sil</button>
      </div>
    </div>
  `).join("") || `<div class="portal-subtitle">Tanımlı evrak yok.</div>`;
}

function renderMasterManageLists() {
  const matchBox = document.getElementById("masterMatchManageList");
  if (matchBox) {
    matchBox.innerHTML = (state.matches || []).map(m => {
      const rangeText = m.startDate || m.endDate
        ? formatMatchDateRange(m.startDate, m.endDate)
        : (m.date || "-");
      return `
        <div class="applicant-row">
          <div>
            <strong>${m.title}</strong>
            <span class="portal-subtitle"> • ${rangeText} • ${m.city} • ${m.weapons || "-"}</span>
            ${m.cancelled ? '<span class="status-pill st-reject" style="margin-left:8px;">İptal Edildi</span>' : ""}
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-ghost" onclick="openEditMatchModal('${m.id}')">Düzenle</button>
            <button type="button" class="${m.cancelled ? "btn-green" : "btn-red"}" onclick="toggleCancelMatch('${m.id}')">
              ${m.cancelled ? "Geri Al" : "İptal Et"}
            </button>
          </div>
        </div>
      `;
    }).join("") || `<div class="portal-subtitle">Kayıtlı müsabaka yok.</div>`;
  }

  const semBox = document.getElementById("mhkSeminarManageList");
  if (semBox) {
    semBox.innerHTML = (state.seminars || []).map(s => `
      <div class="applicant-row">
        <div>
          <strong>${s.title}</strong>
          <span class="portal-subtitle"> • ${s.date} • ${s.city || s.format || "-"}</span>
          ${s.cancelled ? '<span class="status-pill st-reject" style="margin-left:8px;">İptal Edildi</span>' : ""}
        </div>
        <button type="button" class="${s.cancelled ? "btn-green" : "btn-red"}" onclick="toggleCancelSeminar('${s.id}')">
          ${s.cancelled ? "Geri Al" : "İptal Et"}
        </button>
      </div>
    `).join("") || `<div class="portal-subtitle">Kayıtlı seminer yok.</div>`;
  }
}

function renderMasterUsersTable() {
  const tbody = document.getElementById("masterUsersBody");
  if (!tbody) return;

  const q = (document.getElementById("masterUserSearch")?.value || "").trim().toLowerCase();
  const users = (state.users || []).filter(u => {
    if (!q) return true;
    const hay = `${u.name || ""} ${u.username || ""} ${u.license || ""} ${u.region || u.city || ""}`.toLowerCase();
    return hay.includes(q);
  });

  tbody.innerHTML = users.map(u => {
    ensureUserAccessShape(u);

    const roleChecksHtml = MASTER_ROLE_OPTIONS.map(opt => `
      <label class="perm-check">
        <input
          type="checkbox"
          ${u.duties[opt.key] ? "checked" : ""}
          onchange="toggleUserDuty('${u.username}', '${opt.key}', this.checked)"
        />
        ${opt.label}
      </label>
    `).join("");

    const detailDropdownsHtml = MASTER_ROLE_OPTIONS.map(opt => {
      const enabled = Boolean(u.duties[opt.key]);
      const currentVal = u.roleDetails[opt.detailKey] || opt.levels[0];
      const optionsHtml = opt.levels.map(lvl =>
        `<option value="${lvl}" ${currentVal === lvl ? "selected" : ""}>${lvl}</option>`
      ).join("");

      return `
        <div class="role-detail-item ${enabled ? "" : "is-disabled"}">
          <span class="role-detail-heading">${opt.label}</span>
          <select
            class="role-detail-select"
            ${enabled ? "" : "disabled"}
            onchange="updateUserRoleDetail('${u.username}', '${opt.detailKey}', this.value)"
          >
            ${optionsHtml}
          </select>
        </div>
      `;
    }).join("");

    const visaBadge = `<span class="status-pill ${u.visaActive ? "st-ok" : "st-reject"}">${u.visaActive ? "VİZELİ" : "VİZESİZ"}</span>`;

    return `
      <tr>
        <td style="min-width:170px;">
          <div><strong>${u.name}</strong></div>
          <div class="portal-subtitle">${u.region || u.city || "-"}</div>
          <div style="margin-top:6px;">${visaBadge}</div>
        </td>
        <td style="min-width:165px;">
          <div class="master-stack-list">${roleChecksHtml}</div>
        </td>
        <td style="min-width:290px;">
          <div class="master-detail-grid">${detailDropdownsHtml}</div>
        </td>
        <td style="min-width:165px;">
          <div class="master-stack-list">
            <label class="perm-check">
              <input
                type="checkbox"
                ${u.permissions.canApproveDocs ? "checked" : ""}
                onchange="toggleUserPermission('${u.username}', 'canApproveDocs', this.checked)"
              />
              Belge Onay
            </label>
            <label class="perm-check">
              <input
                type="checkbox"
                ${u.permissions.mhk ? "checked" : ""}
                onchange="toggleUserPermission('${u.username}', 'mhk', this.checked)"
              />
              MHK
            </label>
            <label class="perm-check">
              <input
                type="checkbox"
                ${u.permissions.technicalBoard ? "checked" : ""}
                onchange="toggleUserPermission('${u.username}', 'technicalBoard', this.checked)"
              />
              Teknik Kurul
            </label>
          </div>
        </td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="4" class="portal-subtitle">Eşleşen kullanıcı bulunamadı.</td></tr>`;
}

function renderMasterPanel() {
  renderMasterManageLists();
  renderMasterUsersTable();
  renderMasterRequiredDocsList();
}

function setMatchApplicantStatus(matchId, username, approve) {
  const match = (state.matches || []).find(m => m.id === matchId);
  if (!match) return;

  match.applicants = Array.isArray(match.applicants) ? match.applicants : [];
  match.approvedApplicants = Array.isArray(match.approvedApplicants) ? match.approvedApplicants : [];

  if (approve) {
    if (!match.approvedApplicants.includes(username)) match.approvedApplicants.push(username);
  } else {
    match.approvedApplicants = match.approvedApplicants.filter(u => normalizeApplicantUsername(u) !== username);
  }

  saveState();
  renderMhkPanel();
  if (typeof renderMatches === "function") renderMatches();
  showToast(approve ? "Başvuru onaylandı." : "Başvuru onayı kaldırıldı.");
}

function openRejectReasonModal(docId) {
  const doc = (state.documents || []).find(d => d.id === docId);
  const modal = document.getElementById("rejectReasonModal");
  if (!doc || !modal) return;

  document.getElementById("rejectDocIdInput").value = doc.id;
  document.getElementById("rejectDocMeta").textContent =
    `${doc.userName || getDisplayNameByKey(doc.username)} • ${doc.type || "Belge"} (${doc.fileName || "-"})`;
  document.getElementById("rejectReasonInput").value = doc.rejectionReason || "";
  modal.classList.add("open");
  document.getElementById("rejectReasonInput")?.focus();
}

function closeRejectReasonModal() {
  document.getElementById("rejectReasonModal")?.classList.remove("open");
}

function submitRejectDocReason(e) {
  e.preventDefault();
  const docId = document.getElementById("rejectDocIdInput")?.value || "";
  const reason = (document.getElementById("rejectReasonInput")?.value || "").trim();
  if (!docId || !reason) return;

  setDocStatus(docId, "Reddedildi", reason);
  closeRejectReasonModal();
}

function setDocStatus(docId, status, reason = "") {
  const doc = (state.documents || []).find(d => d.id === docId);
  if (!doc) return;

  doc.status = status;
  if (status === "Onaylandı") {
    doc.rejectionReason = "";
    doc.note = "MHK tarafından onaylandı.";
  } else if (status === "Reddedildi") {
    const cleanReason = String(reason || "").trim();
    doc.rejectionReason = cleanReason;
    doc.note = cleanReason ? `Red gerekçesi: ${cleanReason}` : "MHK tarafından reddedildi.";
  } else {
    doc.note = "İnceleme bekliyor.";
  }

  if (typeof evaluateAndSyncVisa === "function") {
    evaluateAndSyncVisa(doc.username);
  }

  saveState();
  renderMhkPanel();
  renderMasterUsersTable();
  const current = getCurrentUser();
  if (current && typeof renderUserDocuments === "function") renderUserDocuments(current);
  showToast(`Belge durumu "${status}" olarak güncellendi.`);
}

function setUserApprovalStatus(username, approved) {
  const user = findUserByKey(username);
  if (!user) return;
  user.approved = Boolean(approved);
  saveState();
  renderMhkUserApprovals();
  showToast(approved ? `${user.name} başvurusu onaylandı.` : `${user.name} başvurusu reddedildi.`);
}

function renderMhkUserApprovals() {
  const tbody = document.getElementById("mhkUserApprovalBody");
  if (!tbody) return;

  const users = (state.users || []).filter(u => u.role === "user");
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.license || "-"} • ${u.region || u.city || "-"}</td>
      <td>
        <span class="status-pill ${u.approved ? "st-ok" : "st-wait"}">
          ${u.approved ? "Onaylı" : "Beklemede"}
        </span>
      </td>
      <td style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="btn-green" onclick="setUserApprovalStatus('${u.username}', true)">Onayla</button>
        <button type="button" class="btn-red" onclick="setUserApprovalStatus('${u.username}', false)">Reddet</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="portal-subtitle">Kayıt başvurusu bulunmuyor.</td></tr>`;
}

function renderMhkDocsTable() {
  const tbody = document.getElementById("mhkDocsBody");
  if (!tbody) return;

  const docs = state.documents || [];
  tbody.innerHTML = docs.map(d => {
    const badgeClass = d.status === "Onaylandı"
      ? "st-ok"
      : d.status === "Reddedildi"
        ? "st-reject"
        : "st-wait";
    const previewBtn = d.dataUrl && typeof openDocPreview === "function"
      ? `<button type="button" class="link-btn" onclick="openDocPreview('${d.id}')">Görüntüle</button>`
      : "";
    const downloadBtn = d.dataUrl && typeof downloadDoc === "function"
      ? `<button type="button" class="link-btn" style="margin-left:8px;" onclick="downloadDoc('${d.id}')">İndir</button>`
      : "";
    const fileCell = `${d.fileName || "-"} ${previewBtn} ${downloadBtn}`;

    return `
      <tr>
        <td><strong>${d.userName || getDisplayNameByKey(d.username)}</strong></td>
        <td>${d.type || "-"}</td>
        <td>${fileCell}</td>
        <td>${d.date || "-"}</td>
        <td><span class="status-pill ${badgeClass}">${d.status || "İnceleniyor"}</span></td>
        <td style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn-green" onclick="setDocStatus('${d.id}', 'Onaylandı')">Onayla</button>
          <button type="button" class="btn-red" onclick="openRejectReasonModal('${d.id}')">Reddet</button>
        </td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6" class="portal-subtitle">Henüz yüklenmiş belge yok.</td></tr>`;
}

function renderMhkMatchApplications() {
  const container =
    document.getElementById("mhkMatchAccordions") ||
    document.getElementById("mhkMatchApplicationsList");
  if (!container) return;

  const matches = Array.isArray(state?.matches) ? state.matches : [];

  container.innerHTML = matches.map(m => {
    const applicants = (Array.isArray(m.applicants) ? m.applicants : [])
      .map(normalizeApplicantUsername)
      .filter(Boolean);

    const approved = (Array.isArray(m.approvedApplicants) ? m.approvedApplicants : [])
      .map(normalizeApplicantUsername);

    const rowsHtml = applicants.length
      ? applicants.map(username => {
          const user = findUserByKey(username);
          const isApproved = approved.includes(username);

          return `
            <div class="applicant-row">
              <div>
                <strong>${user ? user.name : "Kayıtlı Hakem"}</strong>
                <span class="portal-subtitle"> • ${user?.license || "-"} • ${user?.region || user?.city || "-"}</span>
                <span class="status-pill ${user?.visaActive ? "st-ok" : "st-reject"}" style="margin-left:6px;">
                  ${user?.visaActive ? "VİZELİ" : "VİZESİZ"}
                </span>
                <span class="status-pill ${isApproved ? "st-ok" : "st-wait"}" style="margin-left:6px;">
                  ${isApproved ? "Onaylandı" : "Beklemede"}
                </span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn-green" onclick="setMatchApplicantStatus('${m.id}', '${username}', true)">Onayla</button>
                <button type="button" class="btn-red" onclick="setMatchApplicantStatus('${m.id}', '${username}', false)">Reddet</button>
              </div>
            </div>
          `;
        }).join("")
      : `<div class="portal-subtitle">Bu müsabakaya henüz başvuru yok.</div>`;

    return `
      <details class="accordion-group" open>
        <summary>
          <span>${m.title} <span class="portal-subtitle">(${m.date} • ${m.city})</span></span>
          <span class="stats-pill">${applicants.length} Başvuru</span>
        </summary>
        <div class="accordion-body">
          ${rowsHtml}
        </div>
      </details>
    `;
  }).join("") || `<div class="portal-subtitle">Müsabaka kaydı bulunmuyor.</div>`;
}

function renderMhkPersonDocAccordions() {
  const box = document.getElementById("mhkPersonDocAccordions");
  if (!box) return;

  const docs = Array.isArray(state?.documents) ? state.documents : [];
  const grouped = new Map();

  docs.forEach(d => {
    const key = String(d.username || d.user || d.tc || "bilinmeyen");
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(d);
  });

  if (!grouped.size) {
    box.innerHTML = `<div class="portal-subtitle">İncelenecek belge başvurusu yok.</div>`;
    return;
  }

  box.innerHTML = Array.from(grouped.entries()).map(([username, items]) => {
    const user = findUserByKey(username);
    return `
      <details class="accordion-group" open>
        <summary>
          <span><strong>${user ? user.name : "Kayıtlı Hakem"}</strong> <span class="portal-subtitle">• ${user?.license || "-"}</span></span>
          <span class="stats-pill">${items.length} Belge</span>
        </summary>
        <div class="accordion-body">
          ${items.map(d => {
            const status = d.status || "İnceleniyor";
            const pillClass = status === "Onaylandı"
              ? "st-ok"
              : (status === "Reddedildi" ? "st-reject" : "st-wait");
            const previewBtn = d.dataUrl && typeof openDocPreview === "function"
              ? `<button type="button" class="link-btn" onclick="openDocPreview('${d.id}')">Görüntüle</button>`
              : "";
            const downloadBtn = d.dataUrl && typeof downloadDoc === "function"
              ? `<button type="button" class="link-btn" style="margin-left:6px;" onclick="downloadDoc('${d.id}')">İndir</button>`
              : "";
            const reasonNote = status === "Reddedildi" && d.rejectionReason
              ? `<div class="portal-subtitle" style="margin-top:3px; color:var(--red);">Not: ${d.rejectionReason}</div>`
              : "";
            return `
              <div class="applicant-row">
                <div>
                  <strong>${d.type || d.docType || "Belge"}</strong>
                  <span class="portal-subtitle"> • ${d.fileName || "-"} • ${d.date || "-"}</span>
                  <span class="status-pill ${pillClass}" style="margin-left:6px;">${status}</span>
                  ${previewBtn}
                  ${downloadBtn}
                  ${reasonNote}
                </div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn-green" onclick="setDocStatus('${d.id}', 'Onaylandı')">Onayla</button>
                  <button type="button" class="btn-red" onclick="openRejectReasonModal('${d.id}')">Reddet</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </details>
    `;
  }).join("");
}

function renderMhkPanel() {
  renderMhkDocsTable();
  renderMhkMatchApplications();
  renderMhkPersonDocAccordions();
  renderMhkUserApprovals();
  renderMasterManageLists();
}
