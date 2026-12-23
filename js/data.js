const STORAGE_KEY = "tef_referee_portal_state_v1";

const TURKISH_CITIES = [
  "Adana","Adıyaman","Afyonkarahisar","Ağrı","Aksaray","Amasya","Ankara","Antalya","Ardahan","Artvin",
  "Aydın","Balıkesir","Bartın","Batman","Bayburt","Bilecik","Bingöl","Bitlis","Bolu","Burdur",
  "Bursa","Çanakkale","Çankırı","Çorum","Denizli","Diyarbakır","Düzce","Edirne","Elazığ","Erzincan",
  "Erzurum","Eskişehir","Gaziantep","Giresun","Gümüşhane","Hakkâri","Hatay","Iğdır","Isparta","İstanbul",
  "İzmir","Kahramanmaraş","Karabük","Karaman","Kars","Kastamonu","Kayseri","Kırıkkale","Kırklareli","Kırşehir",
  "Kilis","Kocaeli","Konya","Kütahya","Malatya","Manisa","Mardin","Mersin","Muğla","Muş",
  "Nevşehir","Niğde","Ordu","Osmaniye","Rize","Sakarya","Samsun","Siirt","Sinop","Sivas",
  "Şanlıurfa","Şırnak","Tekirdağ","Tokat","Trabzon","Tunceli","Uşak","Van","Yalova","Yozgat","Zonguldak"
];

const WEAPONS = [
  { key: "Epe", label: "Epe", headerClass: "th-epe" },
  { key: "Flöre", label: "Flöre", headerClass: "th-flore" },
  { key: "Kılıç", label: "Kılıç", headerClass: "th-kilic" }
];

const AGE_GROUPS = ["U10", "U12", "U14", "Yıldız", "Genç", "Büyük"];

const WEEKENDS = [
  "09–10 Oca 2027", "16–17 Oca 2027", "23–24 Oca 2027", "30–31 Oca 2027",
  "06–07 Şub 2027", "13–14 Şub 2027", "20–21 Şub 2027", "27–28 Şub 2027",
  "06–07 Mar 2027", "13–14 Mar 2027", "20–21 Mar 2027", "27–28 Mar 2027",
  "03–04 Nis 2027", "10–11 Nis 2027", "17–18 Nis 2027", "24–25 Nis 2027",
  "01–02 May 2027", "08–09 May 2027", "15–16 May 2027", "22–23 May 2027", "29–30 May 2027",
  "05–06 Haz 2027", "12–13 Haz 2027", "19–20 Haz 2027", "26–27 Haz 2027"
];

const MATRIX_EVENTS = {
  "16–17 Oca 2027|Epe|U14": { id: "jan16-epe-u14", name: "U14 & Yıldızlar Türkiye Şampiyonası", city: "Ankara", code: "T.ŞAMP", type: "national" },
  "16–17 Oca 2027|Flöre|Yıldız": { id: "jan16-epe-u14", name: "U14 & Yıldızlar Türkiye Şampiyonası", city: "Ankara", code: "T.ŞAMP", type: "national" },
  "16–17 Oca 2027|Kılıç|Yıldız": { id: "jan16-epe-u14", name: "U14 & Yıldızlar Türkiye Şampiyonası", city: "Ankara", code: "T.ŞAMP", type: "national" },
  "23–24 Oca 2027|Epe|Büyük": { id: "sem-remote-1", name: "Hakem Güncel Kural ve Video Hakemliği Semineri", city: "Uzaktan (Çevrimiçi Yayın)", code: "SEMİNER", type: "seminar" },
  "06–07 Şub 2027|Epe|Genç": { id: "feb06-epe-genc", name: "Gençler Açık Turnuva", city: "İstanbul", code: "AÇIK", type: "national" },
  "06–07 Şub 2027|Kılıç|Genç": { id: "feb06-epe-genc", name: "Gençler Açık Turnuva", city: "İstanbul", code: "AÇIK", type: "national" },
  "20–21 Şub 2027|Epe|Büyük": { id: "feb20-flore-buyuk", name: "Büyükler Federasyon Kupası", city: "İzmir", code: "KUPA", type: "national" },
  "20–21 Şub 2027|Flöre|Büyük": { id: "feb20-flore-buyuk", name: "Büyükler Federasyon Kupası", city: "İzmir", code: "KUPA", type: "national" },
  "20–21 Şub 2027|Kılıç|Büyük": { id: "feb20-flore-buyuk", name: "Büyükler Federasyon Kupası", city: "İzmir", code: "KUPA", type: "national" },
  "06–07 Mar 2027|Flöre|U10": { id: "mar06-flore-u10", name: "U10–U12 Minikler Bölge Müsabakası", city: "Eskişehir", code: "MİNİK", type: "national" },
  "06–07 Mar 2027|Flöre|U12": { id: "mar06-flore-u10", name: "U10–U12 Minikler Bölge Müsabakası", city: "Eskişehir", code: "MİNİK", type: "national" },
  "27–28 Mar 2027|Kılıç|Yıldız": { id: "mar27-efc-kilic", name: "EFC Yıldızlar Kılıç Circuit", city: "Budapeşte", code: "EFC", type: "efc" },
  "17–18 Nis 2027|Epe|Genç": { id: "apr17-efc-epe", name: "EFC Gençler Epe Circuit", city: "Bratislava", code: "EFC", type: "efc" },
  "15–16 May 2027|Flöre|Büyük": { id: "may15-fie-flore", name: "FIE Büyükler Flöre Grand Prix", city: "Şanghay", code: "FIE", type: "fie" },
  "12–13 Haz 2027|Kılıç|Büyük": { id: "jun12-fie-kilic", name: "FIE Büyükler Kılıç Dünya Kupası", city: "Madrid", code: "FIE", type: "fie" }
};

const DEFAULT_STATE = {
  currentUsername: null,
  users: [
    {
      username: "10000000000",
      email: "master@eskrim.org.tr",
      password: "123",
      name: "TEF Sistem Yöneticisi (Master)",
      birthDate: "1985-01-01",
      gender: "Erkek",
      country: "TR",
      education: "Lisans",
      role: "master",
      approved: true,
      visaActive: true,
      isCitizen: true,
      tc: "10000000000",
      passport: "",
      region: "Ankara",
      city: "Ankara",
      district: "Çankaya",
      neighborhood: "Mebusevleri Mah.",
      street: "Gençlik Cad.",
      building: "No: 1",
      license: "Master Yetkili",
      phone: "0312 000 00 00",
      bank: "T.C. Ziraat Bankası",
      iban: "TR00 0000 0000 0000 0000 0000 00",
      kvkkApproved: true,
      height: "",
      weight: "",
      blood: "",
      permissions: { canApproveDocs: true, canManageMatches: true, canAssignReferees: true }
    },
    {
      username: "20000000000",
      email: "mhk@eskrim.org.tr",
      password: "123",
      name: "Ahmet Yılmaz",
      birthDate: "1982-05-14",
      gender: "Erkek",
      country: "TR",
      education: "Yüksek Lisans",
      role: "mhk",
      approved: true,
      visaActive: true,
      isCitizen: true,
      tc: "20000000000",
      passport: "",
      region: "Ankara",
      city: "Ankara",
      district: "Çankaya",
      neighborhood: "Bahçelievler Mah.",
      street: "7. Cadde",
      building: "No: 22",
      license: "Uluslararası",
      phone: "0532 000 00 00",
      bank: "Türkiye Vakıflar Bankası (VakıfBank)",
      iban: "TR11 0000 0000 0000 0000 0000 00",
      kvkkApproved: true,
      height: "180",
      weight: "82",
      blood: "A Rh+",
      permissions: { canApproveDocs: true, canManageMatches: true, canAssignReferees: true }
    },
    {
      username: "12345678901",
      email: "hakem@eskrim.org.tr",
      password: "123",
      name: "Yalın Şahin",
      birthDate: "2000-02-14",
      gender: "Erkek",
      country: "TR",
      education: "Yüksek Lisans",
      role: "user",
      approved: true,
      visaActive: true,
      isCitizen: true,
      tc: "12345678901",
      passport: "",
      region: "Ankara",
      city: "Ankara",
      district: "Çankaya",
      neighborhood: "Alacaatlı Mah.",
      street: "3345. Cadde",
      building: "No: 10",
      license: "Ulusal",
      phone: "05XX XXX XX XX",
      bank: "T.C. Ziraat Bankası",
      iban: "TR00 0001 0000 0000 0000 0000 00",
      kvkkApproved: true,
      height: "183",
      weight: "78",
      blood: "0 Rh+",
      permissions: { canApproveDocs: false, canManageMatches: false, canAssignReferees: false }
    },
    {
      username: "34567890123",
      email: "zeynep@ornek.com",
      password: "123",
      name: "Zeynep Kaya",
      birthDate: "1998-09-20",
      gender: "Kadın",
      country: "TR",
      education: "Lisans",
      role: "user",
      approved: false,
      visaActive: false,
      isCitizen: true,
      tc: "34567890123",
      passport: "",
      region: "İstanbul",
      city: "İstanbul",
      district: "Kadıköy",
      neighborhood: "Caferağa Mah.",
      street: "Moda Cad.",
      building: "No: 45",
      license: "İl",
      phone: "0555 111 22 33",
      bank: "Türkiye İş Bankası",
      iban: "TR22 0000 0000 0000 0000 0000 00",
      kvkkApproved: false,
      height: "168",
      weight: "59",
      blood: "B Rh+",
      permissions: { canApproveDocs: false, canManageMatches: false, canAssignReferees: false }
    }
  ],
  documents: [
    {
      id: "doc-1",
      username: "12345678901",
      userName: "Yalın Şahin",
      type: "Vize Yenileme Dekontu",
      fileName: "vize_dekont_2026.pdf",
      date: "10 Ara 2026",
      status: "Onaylandı",
      note: "Vize onaylandı."
    },
    {
      id: "doc-2",
      username: "34567890123",
      userName: "Zeynep Kaya",
      type: "Sağlık Raporu",
      fileName: "saglik_raporu_zeynep.pdf",
      date: "12 Ara 2026",
      status: "İnceleniyor",
      note: "MHK kontrolü bekleniyor."
    }
  ],
  matches: [
    {
      id: "jan16-epe-u14",
      title: "U14 & Yıldızlar Türkiye Şampiyonası",
      date: "16–17 Ocak 2027",
      city: "Ankara — Yenimahalle",
      weapons: "Epe • Flöre • Kılıç",
      applicants: ["12345678901"],
      approvedApplicants: []
    },
    {
      id: "feb06-epe-genc",
      title: "Gençler Açık Turnuva (Ulusal Sıralama)",
      date: "06–07 Şubat 2027",
      city: "İstanbul — Burhan Felek",
      weapons: "Epe • Kılıç",
      applicants: ["12345678901"],
      approvedApplicants: []
    },
    {
      id: "feb20-flore-buyuk",
      title: "Büyükler Federasyon Kupası",
      date: "20–21 Şubat 2027",
      city: "İzmir — Halkapınar",
      weapons: "Tüm Silahlar",
      applicants: [],
      approvedApplicants: []
    },
    {
      id: "mar06-flore-u10",
      title: "U10–U12 Minikler Bölge Müsabakası",
      date: "06–07 Mart 2027",
      city: "Eskişehir",
      weapons: "Flöre",
      applicants: [],
      approvedApplicants: []
    }
  ],
  seminars: [
    {
      id: "sem-remote-1",
      title: "Hakem Güncel Kural ve Video Hakemliği Semineri",
      date: "14 Ocak 2027 • 20:00",
      format: "Uzaktan (Çevrimiçi Yayın)",
      scope: "Epe • Flöre • Kılıç",
      applicants: [],
      approvedApplicants: []
    }
  ]
};
