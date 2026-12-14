function renderMhkPanel() {
  const matchAccContainer = document.getElementById("mhkMatchAccordions");
  matchAccContainer.innerHTML = state.matches.map(m => {
    const approvedList = m.approvedApplicants || [];
    const rowsHtml = m.applicants.length
      ? m.applicants.map(uname => {
          const u = state.users.find(x => x.username === uname);
          const name = u ? u.name : uname;
          const deg = u ? (u.license || "Hakem") : "";
          const reg = u ? (u.region || "") : "";
          const isApproved = approvedList.includes(uname);
          return `
            <div class="applicant-row">
              <div>
                <strong>${name}</strong>
                <span style="color:var(--muted); margin-left:8px;">${deg} • ${reg}</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                ${isApproved
                  ? '<span class="status-pill st-ok">Onaylandı ✓</span>'
                  : `<button type="button" class="btn-green" onclick="approveMatchApplication('${m.id}', '${uname}')">Onay</button>`}
              </div>
            </div>
          `;
        }).join("")
      : `<div style="font-size:13px; color:var(--muted); padding:6px 0;">Bu müsabakaya henüz başvuru yapılmadı.</div>`;

    return `
      <details class="accordion-group">
        <summary>
          <div>
            <span>${m.title}</span>
            <span style="font-size:12.5px; color:var(--muted); font-weight:500; margin-left:8px;">(${m.date} • ${m.city})</span>
          </div>
          <span class="stats-pill">${m.applicants.length} Başvuru</span>
        </summary>
        <div class="accordion-body">${rowsHtml}</div>
      </details>
    `;
  }).join("");

  const personDocContainer = document.getElementById("mhkPersonDocAccordions");
  const groupedByUser = {};
  state.documents.forEach(d => {
    if (!groupedByUser[d.username]) groupedByUser[d.username] = [];
    groupedByUser[d.username].push(d);
  });

  const docUsernames = Object.keys(groupedByUser);
  personDocContainer.innerHTML = docUsernames.length
    ? docUsernames.map(uname => {
        const u = state.users.find(x => x.username === uname) || { name: uname, license: "Hakem", visaActive: false };
        const docs = groupedByUser[uname];
        const visaBadge = u.visaActive
          ? '<span class="visa-status-active" style="font-size:12px;">VİZELİ</span>'
          : '<span class="visa-status-inactive" style="font-size:12px;">VİZESİZ</span>';

        const docRows = docs.map(d => {
          const cls = d.status === "Onaylandı" ? "st-ok" : (d.status === "Reddedildi" ? "st-reject" : "st-wait");
          return `
            <div class="applicant-row">
              <div>
                <strong>${d.type}</strong> — <span>${d.fileName}</span>
                <span style="font-size:12px; color:var(--muted); margin-left:6px;">(${d.date})</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="status-pill ${cls}">${d.status}</span>
                <button type="button" class="btn-green" onclick="reviewDocument('${d.id}', 'Onaylandı')">Onayla</button>
                <button type="button" class="btn-red" onclick="reviewDocument('${d.id}', 'Reddedildi')">Reddet</button>
              </div>
            </div>
          `;
        }).join("");

        return `
          <details class="accordion-group">
            <summary>
              <div>
                <strong>${u.name}</strong>
                <span style="font-size:12.5px; color:var(--muted); font-weight:500; margin-left:8px;">
                  Hakemlik Derecesi: <strong>${u.license || "-"}</strong>
                </span>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                ${visaBadge}
                <span class="stats-pill">${docs.length} Belge</span>
              </div>
            </summary>
            <div class="accordion-body">${docRows}</div>
          </details>
        `;
      }).join("")
    : `<p class="portal-subtitle">Henüz incelenecek belge bulunmuyor.</p>`;

  const userBody = document.getElementById("mhkUserApprovalBody");
  const referees = state.users.filter(u => u.role === "user");
  userBody.innerHTML = referees.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td><strong>${u.license || "-"}</strong> • ${u.region || "-"}</td>
      <td>${u.username}</td>
      <td><span class="status-pill ${u.approved ? "st-ok" : "st-wait"}">${u.approved ? "Onaylı" : "Onay Bekliyor"}</span></td>
      <td>
        ${!u.approved
          ? `<button class="btn-green" onclick="setUserApproval('${u.username}', true)">Onayla</button>`
          : `<button class="btn-ghost" onclick="setUserApproval('${u.username}', false)">Askıya Al</button>`}
      </td>
    </tr>
  `).join("");
}

function approveMatchApplication(matchId, username) {
  const m = state.matches.find(x => x.id === matchId);
  const u = state.users.find(x => x.username === username);
  if (!m) return;
  m.approvedApplicants = m.approvedApplicants || [];
  if (!m.approvedApplicants.includes(username)) {
    m.approvedApplicants.push(username);
  }
  saveState();
  renderMhkPanel();
  renderMatches();
  showToast(`${u ? u.name : username} başvurusu "${m.title}" için onaylandı.`);
}

function setUserApproval(username, approved) {
  const target = state.users.find(u => u.username === username);
  if (target) {
    target.approved = approved;
    saveState();
    renderMhkPanel();
    if (document.getElementById("masterUsersBody")) renderMasterPanel();
    showToast(`${target.name} hesabı ${approved ? "onaylandı" : "askıya alındı"}.`);
  }
}

function reviewDocument(docId, newStatus) {
  const doc = state.documents.find(d => d.id === docId);
  if (!doc) return;
  doc.status = newStatus;
  doc.note = newStatus === "Onaylandı"
    ? "MHK tarafından onaylandı."
    : "Belge okunaksız veya eksik, lütfen yeniden yükleyin.";

  if (newStatus === "Onaylandı" && doc.type.toLowerCase().includes("vize")) {
    const owner = state.users.find(u => u.username === doc.username);
    if (owner) owner.visaActive = true;
  }

  saveState();
  renderMhkPanel();
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.username === doc.username) {
    renderUserDocuments(currentUser);
  }
  showToast(`"${doc.type}" belgesi ${newStatus.toLowerCase()}.`);
}

function openRefereeListModal() {
  const tbody = document.getElementById("refereeListModalBody");
  const listUsers = state.users.filter(u => u.role === "user");
  tbody.innerHTML = listUsers.map(u => {
    const visaText = u.visaActive
      ? '<span class="visa-status-active">VİZELİ</span>'
      : '<span class="visa-status-inactive">VİZESİZ</span>';
    return `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.license || "-"}</td>
        <td>${u.region || "-"}</td>
        <td>${visaText}</td>
      </tr>
    `;
  }).join("");
  document.getElementById("refereeListModal").classList.add("open");
}

function closeRefereeListModal() {
  document.getElementById("refereeListModal").classList.remove("open");
}

function renderMasterPanel() {
  const tbody = document.getElementById("masterUsersBody");
  tbody.innerHTML = state.users.map(u => {
    const isSelfMaster = u.username === "10000000000";
    return `
      <tr>
        <td><strong>${u.name}</strong><br><span style="font-size:12px; color:var(--muted);">Kullanıcı Adı: ${u.username}</span></td>
        <td>${u.license || "-"}</td>
        <td>
          <select ${isSelfMaster ? "disabled" : ""} onchange="changeUserRole('${u.username}', this.value)">
            <option value="user" ${u.role === "user" ? "selected" : ""}>Düz Kullanıcı (Hakem)</option>
            <option value="mhk" ${u.role === "mhk" ? "selected" : ""}>MHK Yetkilisi</option>
            <option value="master" ${u.role === "master" ? "selected" : ""}>Master Yetkili</option>
          </select>
        </td>
        <td>
          <label class="perm-check">
            <input type="checkbox" ${u.permissions?.canApproveDocs ? "checked" : ""} ${isSelfMaster ? "disabled" : ""}
              onchange="togglePermission('${u.username}', 'canApproveDocs', this.checked)" /> Evrak Onayı
          </label>
          <label class="perm-check">
            <input type="checkbox" ${u.permissions?.canManageMatches ? "checked" : ""} ${isSelfMaster ? "disabled" : ""}
              onchange="togglePermission('${u.username}', 'canManageMatches', this.checked)" /> Müsabaka Açma
          </label>
          <label class="perm-check">
            <input type="checkbox" ${u.permissions?.canAssignReferees ? "checked" : ""} ${isSelfMaster ? "disabled" : ""}
              onchange="togglePermission('${u.username}', 'canAssignReferees', this.checked)" /> Görev Atama
          </label>
        </td>
        <td>
          <span class="status-pill ${u.approved ? "st-ok" : "st-wait"}">${u.approved ? "Aktif" : "Onay Bekliyor"}</span>
        </td>
      </tr>
    `;
  }).join("");
}

function changeUserRole(username, newRole) {
  const u = state.users.find(x => x.username === username);
  if (!u) return;
  u.role = newRole;
  if (newRole === "mhk" || newRole === "master") {
    u.approved = true;
    u.permissions = { canApproveDocs: true, canManageMatches: true, canAssignReferees: true };
  }
  saveState();
  renderMasterPanel();
  showToast(`${u.name} rolü "${newRole.toUpperCase()}" olarak güncellendi.`);
}

function togglePermission(username, permKey, val) {
  const u = state.users.find(x => x.username === username);
  if (!u) return;
  u.permissions = u.permissions || {};
  u.permissions[permKey] = val;
  saveState();
  showToast(`${u.name} için yetki güncellendi.`);
}

function masterAddMatch(e) {
  e.preventDefault();
  const newMatch = {
    id: "match-" + Date.now(),
    title: document.getElementById("newMatchTitle").value.trim(),
    date: document.getElementById("newMatchDate").value.trim(),
    city: document.getElementById("newMatchCity").value.trim(),
    weapons: document.getElementById("newMatchWeapons").value.trim(),
    applicants: [],
    approvedApplicants: []
  };
  state.matches.unshift(newMatch);
  saveState();
  e.target.reset();
  renderMatches();
  renderMhkPanel();
  showToast(`"${newMatch.title}" takvime eklendi ve başvuruya açıldı.`);
}