const STORAGE_KEY = "tef_referee_portal_state_v1";

const DEFAULT_REQUIRED_VISA_DOCS = [
  { id: "doc-req-1", label: "Vize Yenileme Dekontu", required: true },
  { id: "doc-req-2", label: "Sağlık Raporu", required: true },
  { id: "doc-req-3", label: "Adli Sicil Kaydı", required: true },
  { id: "doc-req-4", label: "Vize Semineri Belgesi", required: false }
];

function createDefaultState() {
  return {
    currentUser: null,
    currentUsername: null,
    requiredVisaDocs: DEFAULT_REQUIRED_VISA_DOCS.map(x => ({ ...x })),
    visaDocsCustomized: false,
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

  const hasCustomFlag = typeof raw?.visaDocsCustomized === "boolean";
  const rawDocs = Array.isArray(raw?.requiredVisaDocs) ? raw.requiredVisaDocs : null;

  if (rawDocs && (rawDocs.length > 0 || (hasCustomFlag && raw.visaDocsCustomized))) {
    next.requiredVisaDocs = rawDocs
      .map((item, idx) => ({
        id: item.id || `doc-req-${idx + 1}`,
        label: String(item.label || ""),
        required: Boolean(item.required)
      }))
      .filter(item => item.label);
    next.visaDocsCustomized = true;
  } else {
    next.requiredVisaDocs = DEFAULT_REQUIRED_VISA_DOCS.map(x => ({ ...x }));
    next.visaDocsCustomized = false;
  }

next.users = Array.isArray(next.users) && next.users.length ? next.users : base.users;
  next.users = next.users.map(u => {
    const duties = Object.assign({
      referee: u.role === "user",
      coach: false,
      provinceRep: false,
      federation: u.role === "master"
    }, u.duties || {});

    const roleDetails = Object.assign({
      refereeLevel: u.license || "Aday",
      coachLevel: u.coachDegree || "1. Kademe",
      provinceLevel: u.provinceLevel || "İl Temsilcisi",
      federationLevel: u.federationLevel || (u.role === "master" ? "Master" : "Yönetim Kurulu")
    }, u.roleDetails || {});

    const permissions = Object.assign({
      canApproveDocs: false,
      mhk: u.role === "mhk",
      technicalBoard: false
    }, u.permissions || {});

    return Object.assign({}, u, {
      visaActive: Boolean(u.visaActive),
      approved: u.approved !== false,
      duties,
      roleDetails,
      permissions,
      languages: Array.isArray(u.languages) ? u.languages : []
    });
  });
  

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

function getRequiredVisaDocs() {
  if (!Array.isArray(state.requiredVisaDocs)) {
    state.requiredVisaDocs = state.visaDocsCustomized
      ? []
      : DEFAULT_REQUIRED_VISA_DOCS.map(x => ({ ...x }));
  }
  return state.requiredVisaDocs;
}

function evaluateAndSyncVisa(username) {
  const user = (state.users || []).find(u => u.username === username || u.tc === username);
  if (!user) return false;

  const reqDocs = getRequiredVisaDocs().filter(r => r.required);
  if (!reqDocs.length) {
    user.visaActive = false;
    return false;
  }

  const userDocs = (state.documents || []).filter(
    d => d.username === user.username || d.tc === user.username
  );

  const allApproved = reqDocs.every(req =>
    userDocs.some(d => d.type === req.label && d.status === "Onaylandı")
  );

  user.visaActive = Boolean(allApproved);
  return user.visaActive;
}

function syncUserVisaFromDocs(username) {
  return evaluateAndSyncVisa(username);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    throw err;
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
