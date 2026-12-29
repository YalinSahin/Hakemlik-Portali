// Açık kaynaklı 81 il SVG'sindeki <path> etiketlerini <g id="turkey-provinces"> içine yapıştır.
// Her <path> üzerinde data-city (veya id / title / data-name) bulunmalıdır.
const TURKEY_81_SVG = `
  <svg viewBox="0 0 1008 420" role="img" aria-label="Türkiye 81 İl Haritası">
    <g id="turkey-provinces">
      <!-- Örnek: <path data-city="Ankara" d="M... Z" /> -->
    </g>
  </svg>
`;

const TURKEY_SVG_NAME_ALIASES = {
  "afyon": "Afyonkarahisar",
  "afyonkarahisar": "Afyonkarahisar",
  "agri": "Ağrı",
  "ağrı": "Ağrı",
  "sanliurfa": "Şanlıurfa",
  "şanlıurfa": "Şanlıurfa",
  "kahramanmaras": "Kahramanmaraş",
  "kahramanmaraş": "Kahramanmaraş",
  "kirikkale": "Kırıkkale",
  "kırıkkale": "Kırıkkale",
  "kinkkale": "Kırıkkale",
  "gumushane": "Gümüşhane",
  "gümüşhane": "Gümüşhane",
  "elazig": "Elazığ",
  "elazığ": "Elazığ",
  "bingol": "Bingöl",
  "bingöl": "Bingöl",
  "mugla": "Muğla",
  "muğla": "Muğla",
  "nevsehir": "Nevşehir",
  "nevşehir": "Nevşehir",
  "nigde": "Niğde",
  "niğde": "Niğde",
  "cankiri": "Çankırı",
  "çankırı": "Çankırı",
  "corum": "Çorum",
  "çorum": "Çorum",
  "eskisehir": "Eskişehir",
  "eskişehir": "Eskişehir",
  "kutahya": "Kütahya",
  "kütahya": "Kütahya",
  "tekirdag": "Tekirdağ",
  "tekirdağ": "Tekirdağ",
  "canakkale": "Çanakkale",
  "çanakkale": "Çanakkale",
  "balikesir": "Balıkesir",
  "balıkesir": "Balıkesir",
  "igdir": "Iğdır",
  "ığdır": "Iğdır",
  "sirnak": "Şırnak",
  "şırnak": "Şırnak",
  "diyarbakir": "Diyarbakır",
  "diyarbakır": "Diyarbakır",
  "istanbul": "İstanbul",
  "izmir": "İzmir"
};

function hasRealTurkeyProvincePaths(svgMarkup) {
  return typeof svgMarkup === "string" && svgMarkup.includes("<path");
}

function normalizeTurkeySvgPaths(mountEl) {
  if (!mountEl) return;
  mountEl.querySelectorAll("path").forEach(path => {
    const raw =
      path.getAttribute("data-city") ||
      path.getAttribute("data-name") ||
      path.getAttribute("title") ||
      path.getAttribute("id") ||
      "";
    const key = String(raw).trim().toLocaleLowerCase("tr-TR");
    const canonical = TURKEY_SVG_NAME_ALIASES[key] || String(raw).trim();
    if (canonical) {
      path.setAttribute("data-city", canonical);
    }
  });
}

function mountTurkeyMapSvgInto(mountId, { force = false } = {}) {
  const mount = document.getElementById(mountId);
  if (!mount) return false;

  if (!force && mount.dataset.mounted === "1" && mount.dataset.mapMode === "real") {
    return true;
  }

  if (hasRealTurkeyProvincePaths(TURKEY_81_SVG)) {
    mount.innerHTML = TURKEY_81_SVG;
    normalizeTurkeySvgPaths(mount);
    mount.dataset.mounted = "1";
    mount.dataset.mapMode = "real";
    return true;
  }

  // Gerçek 81 il SVG verisi henüz yapıştırılmadıysa yer tutucu
  if (!force && mount.dataset.mounted === "1") return false;
  mount.innerHTML = `
    <svg viewBox="0 0 240 120" role="img" aria-label="Türkiye Haritası (Yer Tutucu)">
      <path data-city="Ankara" d="M20 20 H110 V100 H20 Z" />
      <path data-city="İstanbul" d="M120 20 H220 V100 H120 Z" />
    </svg>
  `;
  mount.dataset.mounted = "1";
  mount.dataset.mapMode = "placeholder";
  return false;
}

function mountTurkeyMapSvgOnce() {
  const refOk = mountTurkeyMapSvgInto("turkeyRefereeMapMount");
  const coachOk = mountTurkeyMapSvgInto("turkeyCoachMapMount");
  return refOk && coachOk;
}

// Harici bir .svg dosyasından (ör. assets/turkey-81.svg) yüklemek istersen:
async function loadTurkey81SvgFromUrl(url = "assets/turkey-81.svg") {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`SVG yüklenemedi: ${res.status}`);
  const markup = await res.text();

  ["turkeyRefereeMapMount", "turkeyCoachMapMount"].forEach(id => {
    const mount = document.getElementById(id);
    if (!mount) return;
    mount.innerHTML = markup;
    normalizeTurkeySvgPaths(mount);
    mount.dataset.mounted = "1";
    mount.dataset.mapMode = "real";
  });

  if (typeof renderTurkiyeEskrimPage === "function") {
    renderTurkiyeEskrimPage();
  }
}