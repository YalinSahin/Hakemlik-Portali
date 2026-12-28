let selectedRequiredDocIds = new Set();

function formatPickerDateTr(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  return (d && m && y) ? `${d}.${m}.${y}` : isoDate;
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
  const rawDate = (document.getElementById("newMatchDate")?.value || "").trim();
  const date = formatPickerDateTr(rawDate);
  const city = document.getElementById("newMatchCity")?.value || "";
  const weapons = (document.getElementById("newMatchWeapons")?.value || "").trim();
  if (!title || !date || !city || !weapons) return;

  state.matches.unshift({
    id: "m-" + Date.now(),
    title,
    date,
    city,
    weapons,
    applicants: [],
    approvedApplicants: [],
    cancelled: false
  });

  saveState();
  e.target.reset();
  renderMasterPanel();
  renderMatches();
  showToast("Yeni müsabaka yayınlandı.");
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

function toggleUserPermission(username, key, checked) {
  const user = findUserByKey(username);
  if (!user) return;
  user.permissions = Object.assign({ canApproveDocs: false }, user.permissions || {});
  user.permissions[key] = Boolean(checked);
  saveState();
  if (typeof renderApp === "function") renderApp();
  showToast("Yetki güncellendi.");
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
    matchBox.innerHTML = (state.matches || []).map(m => `
      <div class="applicant-row">
        <div>
          <strong>${m.title}</strong>
          <span class="portal-subtitle"> • ${m.date} • ${m.city}</span>
          ${m.cancelled ? '<span class="status-pill st-reject" style="margin-left:8px;">İptal Edildi</span>' : ""}
        </div>
        <button type="button" class="${m.cancelled ? "btn-green" : "btn-red"}" onclick="toggleCancelMatch('${m.id}')">
          ${m.cancelled ? "Geri Al" : "İptal Et"}
        </button>
      </div>
    `).join("") || `<div class="portal-subtitle">Kayıtlı müsabaka yok.</div>`;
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
  const users = (state.users || []).filter(u => !q || (u.name || "").toLowerCase().includes(q));

  tbody.innerHTML = users.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.license || "-"}</td>
      <td>${u.role === "master" ? "Master" : (u.role === "mhk" ? "MHK" : "Hakem")}</td>
      <td>
        <label class="perm-check">
          <input type="checkbox" ${u.permissions?.canApproveDocs ? "checked" : ""} onchange="toggleUserPermission('${u.username}', 'canApproveDocs', this.checked)" />
          Belge Onay
        </label>
      </td>
      <td>
        <span class="status-pill ${u.visaActive ? "st-ok" : "st-reject"}">${u.visaActive ? "VİZELİ" : "VİZESİZ"}</span>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="portal-subtitle">Eşleşen hakem bulunamadı.</td></tr>`;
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
