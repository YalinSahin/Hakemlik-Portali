function masterAddMatch(e) {
  e.preventDefault();
  const title = (document.getElementById("newMatchTitle")?.value || "").trim();
  const date = (document.getElementById("newMatchDate")?.value || "").trim();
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
  const date = (document.getElementById("newSeminarDate")?.value || "").trim();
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
  if (current) renderUserDocuments(current);
  showToast("Tüm vizeler VİZESİZ olarak sıfırlandı.");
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
      <td>Hakem</td>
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
