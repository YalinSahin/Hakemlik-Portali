const STORAGE_KEY = "tef_referee_portal_state_v1";

function createDefaultState() {
  return {
    currentUser: null,
    users: [
      {
        username: "10000000000",
        password: "123",
        name: "Federasyon Master Hesabı",
        firstName: "Federasyon",
        lastName: "Master",
        role: "master",
        approved: true,
        visaActive: false,
        license: "Uluslararası",
        region: "Ankara",
        city: "Ankara",
        email: "master@eskrim.org.tr",
        phone: "0533 000 00 00",
        kvkkApproved: true,
        permissions: { canApproveDocs: true },
        languages: []
      },
      {
        username: "20000000000",
        password: "123",
        name: "MHK Başkanlık Hesabı",
        firstName: "MHK",
        lastName: "Başkanlık",
        role: "mhk",
        approved: true,
        visaActive: false,
        license: "Uluslararası",
        region: "Ankara",
        city: "Ankara",
        email: "mhk@eskrim.org.tr",
        phone: "0533 111 11 11",
        kvkkApproved: true,
        permissions: { canApproveDocs: true },
        languages: []
      },
      {
        username: "12345678901",
        password: "123",
        name: "Yalın Şahin",
        firstName: "Yalın",
        lastName: "Şahin",
        role: "user",
        approved: true,
        visaActive: false,
        license: "Ulusal",
        region: "İstanbul",
        city: "İstanbul",
        email: "yalin.sahin@example.com",
        phone: "0533 414 96 51",
        kvkkApproved: true,
        permissions: { canApproveDocs: false },
        languages: []
      }
    ],
    matches: [
      {
        id: "m-1",
        title: "Yıldızlar Türkiye Kupası",
        date: "14–15 Mart 2027",
        city: "Ankara",
        weapons: "Epe • Flöre • Kılıç",
        applicants: [],
        approvedApplicants: [],
        cancelled: false
      },
      {
        id: "m-2",
        title: "Gençler Federasyon Kupası",
        date: "27–28 Mart 2027",
        city: "İstanbul",
        weapons: "Kılıç",
        applicants: [],
        approvedApplicants: [],
        cancelled: false
      }
    ],
    seminars: [
      {
        id: "s-1",
        title: "Sezon Öncesi Kural ve Video Hakemliği Semineri",
        date: "18.01.2027",
        city: "Ankara",
        format: "Ankara",
        scope: "Tüm Silahlar",
        applicants: [],
        approvedApplicants: [],
        cancelled: false
      }
    ],
    documents: []
  };
}

function normalizeState(raw) {
  const base = createDefaultState();
  const next = Object.assign({}, base, raw || {});

  next.users = Array.isArray(next.users) && next.users.length ? next.users : base.users;
  next.users = next.users.map(u => Object.assign({}, u, {
    visaActive: Boolean(u.visaActive),
    approved: u.approved !== false,
    permissions: Object.assign({ canApproveDocs: false }, u.permissions || {}),
    languages: Array.isArray(u.languages) ? u.languages : []
  }));

  next.matches = Array.isArray(next.matches) ? next.matches : base.matches;
  next.matches = next.matches.map(m => Object.assign({}, m, {
    applicants: Array.isArray(m.applicants) ? m.applicants : [],
    approvedApplicants: Array.isArray(m.approvedApplicants) ? m.approvedApplicants : [],
    cancelled: Boolean(m.cancelled)
  }));

  next.seminars = Array.isArray(next.seminars) ? next.seminars : base.seminars;
  next.seminars = next.seminars.map(s => Object.assign({}, s, {
    city: s.city || s.format || "",
    applicants: Array.isArray(s.applicants) ? s.applicants : [],
    approvedApplicants: Array.isArray(s.approvedApplicants) ? s.approvedApplicants : [],
    cancelled: Boolean(s.cancelled)
  }));

  next.documents = Array.isArray(next.documents) ? next.documents : [];
  return next;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch (err) {
    return createDefaultState();
  }
}

let state = loadState();
let selectedCellKey = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Depolama kotası aşılırsa sessiz geç
  }
}

function getCurrentUser() {
  const activeKey = state.currentUsername || state.currentUser;
  if (!activeKey) return null;
  return (state.users || []).find(u => u.username === activeKey) || null;
}

let toastTimer = null;

function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 2800);
}
