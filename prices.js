/**
 * معمل الرضوان للتحاليل الطبية — ملف أسعار الفحوصات والحساب التلقائي
 * Al-Ridwan Medical Analysis Lab — Test prices & automatic calculation module
 *
 * جميع الأسعار الافتراضية مطابقة لملف price-list.pdf (بالجنيه السوداني).
 * عند التعديل عبر صفحة تعديل الأسعار (prices-editor.html) أو التبويب الخامس
 * داخل lab.html تُحفظ الأسعار في Firestore ضمن:
 *   collection("labcatalog") / doc("radwan_prices")
 * مع نسخة احتياطية في localStorage باسم "lab_prices_override_v1".
 */

export const PRICES_DOC_ID = "radwan_prices";
export const PRICES_LS_KEY = "lab_prices_override_v1";

export const fmtMoney = n => Number(n || 0).toLocaleString("en-US") + " جنيه";
export const parsePrice = v => {
  const d = String(v ?? "").replace(/[^\d]/g, "");
  return d ? Number(d) : 0;
};
export const slug = s => String(s).replace(/[^A-Za-z0-9]/g, "_");
export const subKey = (panelKey, label) => `${panelKey}__${slug(label)}`;

/* الأسماء العربية للفحوصات الأساسية */
export const PANEL_AR = {
  cbc: "تعداد الدم الكامل",
  esr: "معدل الترسيب",
  malaria: "فحص الملاريا",
  typhoid: "فحص التيفويد (ICT)",
  stool: "تحليل البراز",
  urine: "تحليل البول",
  fbs: "فحص السكر الصائم",
  rbs: "فحص السكر العشوائي",
  pp2: "فحص السكر بعد الأكل",
  hba1c: "السكر التراكمي",
  pregnancy: "فحص الحمل"
};

/* العناوين الإنجليزية كما تظهر في التقارير */
export const PANEL_TITLES = {
  cbc: "Hematology Report (CBC)",
  esr: "ESR",
  malaria: "General Examination (Malaria)",
  typhoid: "Test ICT for typhoid",
  stool: "Stool General",
  urine: "Urine General",
  fbs: "Fasting Blood Sugar (FBS)",
  rbs: "Random Blood Sugar (RBS)",
  pp2: "2-hr Post-prandial Glucose",
  hba1c: "HbA1c (Glycated Hemoglobin)",
  pregnancy: "Pregnancy",
  kidney: "Kidney Function",
  hormones: "Hormones",
  serology: "Serology"
};

/* أسعار الفحوصات المستقلة الافتراضية (من price-list.pdf) */
export const DEFAULT_PANEL_PRICES = {
  cbc: 15000,
  esr: 10000,
  malaria: 6000,
  typhoid: 12000,
  stool: 7000,
  urine: 6000,
  fbs: 10000,
  rbs: 10000,
  pp2: 10000,
  hba1c: 30000,
  pregnancy: 8000
};

/* أسعار الفحوصات الفرعية داخل الأقسام المشتركة (من price-list.pdf) */
export const DEFAULT_SUBTEST_PRICES = {
  kidney: [
    { label: "Uric Acid", short: "حمض اليوريك (Uric Acid)", price: 10000 }
  ],
  hormones: [
    { label: "FSH", short: "FSH", price: 40000 },
    { label: "LH", short: "LH", price: 40000 },
    { label: "Prolactin", short: "Prolactin", price: 40000 },
    { label: "Estradiol", short: "Estradiol", price: 40000 },
    { label: "Progesterone", short: "Progesterone", price: 40000 },
    { label: "AMH", short: "AMH", price: 40000 }
  ],
  serology: [
    { label: "Dengue (NS1 / IgM / IgG)", short: "فحص الضنك (Dengue)", price: 30000 },
    { label: "Brucella (SAT)", short: "الحمى المالطية (Brucella)", price: 10000 },
    { label: "ASO", short: "التهاب اللوزتين (ASO)", price: 10000 },
    { label: "CRP", short: "بروتين الالتهاب (CRP)", price: 10000 },
    { label: "H. pylori (Stool Ag)", short: "جرثومة المعدة (براز)", price: 10000 },
    { label: "H. pylori (Blood Ab)", short: "جرثومة المعدة (دم)", price: 8000 }
  ]
};

/* الحالة القابلة للتعديل وقت التشغيل */
export const PANEL_PRICES = { ...DEFAULT_PANEL_PRICES };
export const SUBTEST_PRICES = Object.fromEntries(
  Object.entries(DEFAULT_SUBTEST_PRICES).map(([k, arr]) => [k, arr.map(x => ({ ...x }))])
);

export function applySavedPriceData(data) {
  if (!data || typeof data !== "object") return;
  if (data.panels && typeof data.panels === "object") {
    Object.entries(data.panels).forEach(([k, v]) => {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) PANEL_PRICES[k] = n;
    });
  }
  if (data.subtests && typeof data.subtests === "object") {
    Object.entries(data.subtests).forEach(([sk, v]) => {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) return;
      Object.entries(SUBTEST_PRICES).forEach(([pk, list]) => {
        const hit = list.find(i => subKey(pk, i.label) === sk);
        if (hit) hit.price = n;
      });
    });
  }
}

export function resetToDefaultPrices() {
  Object.keys(PANEL_PRICES).forEach(k => delete PANEL_PRICES[k]);
  Object.assign(PANEL_PRICES, DEFAULT_PANEL_PRICES);
  Object.entries(DEFAULT_SUBTEST_PRICES).forEach(([pk, list]) => {
    SUBTEST_PRICES[pk].forEach((st, i) => { st.price = list[i].price; });
  });
}

export function getPanelPrice(key, customPrices = {}) {
  if (PANEL_PRICES[key] > 0) return PANEL_PRICES[key];
  if (Number(customPrices[key]) > 0) return Number(customPrices[key]);
  return 0;
}

/**
 * حساب المبلغ الإجمالي تلقائياً عند إضافة فحوصات للمريض
 * @param {string[]} selectedKeys   مفاتيح الأقسام المختارة (مثال: ["cbc", "malaria"])
 * @param {Set<string>|string[]} subTestKeys  مفاتيح الفحوصات الفرعية المختارة (مثال: ["hormones__FSH"])
 * @param {number} extraFee         مبلغ إضافي (+) أو خصم (-) اختياري
 * @param {Object} customTitles     عناوين الفحوصات المخصصة (اختياري)
 * @param {Object} customPrices     أسعار الفحوصات المخصصة (اختياري)
 * @returns {{ items: Array<{label:string, price:number}>, total: number }}
 */
export function computeBilling(selectedKeys = [], subTestKeys = [], extraFee = 0, customTitles = {}, customPrices = {}) {
  const subSet = subTestKeys instanceof Set ? subTestKeys : new Set(subTestKeys || []);
  const items = [];

  (selectedKeys || []).forEach(k => {
    const pr = getPanelPrice(k, customPrices);
    if (pr > 0) {
      items.push({ label: PANEL_TITLES[k] || customTitles[k] || k, price: pr });
    } else if (SUBTEST_PRICES[k]) {
      SUBTEST_PRICES[k].forEach(st => {
        if (subSet.has(subKey(k, st.label))) {
          items.push({ label: st.short, price: st.price });
        }
      });
    }
  });

  const extra = Number(extraFee) || 0;
  if (extra !== 0) {
    items.push({ label: extra > 0 ? "إضافة / فحوصات أخرى" : "خصم", price: extra });
  }

  const total = Math.max(0, items.reduce((s, it) => s + Number(it.price || 0), 0));
  return { items, total };
}

/**
 * بناء كائن الفاتورة وحالة الدفع للحفظ مع سجل المريض في Firestore
 */
export function buildBillingRecord({ selectedKeys, subTestKeys, extraFee = 0, status = "pending", customTitles = {}, customPrices = {} }) {
  const subArr = subTestKeys instanceof Set ? [...subTestKeys] : [...(subTestKeys || [])];
  const { items, total } = computeBilling(selectedKeys, subArr, extraFee, customTitles, customPrices);
  const finalStatus = total <= 0 ? "pending" : status;
  return {
    total,
    status: finalStatus,
    subTests: subArr,
    manualExtra: Number(extraFee) || 0,
    items,
    updatedAt: Date.now(),
    ...(finalStatus === "paid" ? { paidAt: Date.now() } : {})
  };
}

/**
 * تحميل الأسعار المحفوظة من localStorage ثم Firestore (`labcatalog/radwan_prices`)
 */
export async function loadSavedPrices(db, { doc, getDoc }) {
  try {
    const cached = localStorage.getItem(PRICES_LS_KEY);
    if (cached) applySavedPriceData(JSON.parse(cached));
  } catch (e) {}

  try {
    const snap = await getDoc(doc(db, "labcatalog", PRICES_DOC_ID));
    if (snap.exists()) {
      const d = snap.data();
      applySavedPriceData(d);
      try {
        localStorage.setItem(PRICES_LS_KEY, JSON.stringify({ panels: d.panels || {}, subtests: d.subtests || {} }));
      } catch (e) {}
      return d;
    }
  } catch (e) {}
  return null;
}

/**
 * مزامنة الأسعار المرجعية من مجموعة `tests` في الموقع الرئيسي (اختياري)
 */
export async function syncPricesFromSite(db, { collection, getDocs }, normAr = s => String(s || "").toLowerCase()) {
  const siteTestDocs = {};
  try {
    const snap = await getDocs(collection(db, "tests"));
    if (snap.empty) return siteTestDocs;
    snap.forEach(d => {
      const t = d.data() || {};
      const price = parsePrice(t.price);
      if (!price) return;
      const name = normAr(t.name || "");
      const code = String(t.code || "").toUpperCase();

      if (code === "CBC" || name.includes("تعداد الدم")) { PANEL_PRICES.cbc = price; siteTestDocs.cbc = d.id; }
      else if (code === "ESR" || name.includes("معدل الترسيب")) { PANEL_PRICES.esr = price; siteTestDocs.esr = d.id; }
      else if (code.includes("BFFM") || name.includes("ملاريا")) { PANEL_PRICES.malaria = price; siteTestDocs.malaria = d.id; }
      else if (code.includes("TYPHOID") || name.includes("تيفويد")) { PANEL_PRICES.typhoid = price; siteTestDocs.typhoid = d.id; }
      else if (code === "S.G" || name.includes("تحليل البراز")) { PANEL_PRICES.stool = price; siteTestDocs.stool = d.id; }
      else if (code === "U.G" || name.includes("تحليل البول")) { PANEL_PRICES.urine = price; siteTestDocs.urine = d.id; }
      else if (code.includes("RBS") || code.includes("FBS") || name === "فحص السكر") { PANEL_PRICES.fbs = PANEL_PRICES.rbs = PANEL_PRICES.pp2 = price; siteTestDocs.rbs = d.id; }
      else if (code.includes("HBA1C") || name.includes("التراكمي")) { PANEL_PRICES.hba1c = price; siteTestDocs.hba1c = d.id; }
      else if (code.includes("HCG") || name.includes("فحص الحمل")) { PANEL_PRICES.pregnancy = price; siteTestDocs.pregnancy = d.id; }
      else if (code === "U.A" || name.includes("اليوريك")) { const x = SUBTEST_PRICES.kidney.find(i => i.label === "Uric Acid"); if (x) { x.price = price; siteTestDocs[subKey("kidney", x.label)] = d.id; } }
      else if (code.includes("DENGUE") || name.includes("الضنك")) { const x = SUBTEST_PRICES.serology.find(i => i.label.startsWith("Dengue")); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (name.includes("المالطيه") || name.includes("brucella")) { const x = SUBTEST_PRICES.serology.find(i => i.label.startsWith("Brucella")); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (code === "ASO" || name.includes("اللوزتين")) { const x = SUBTEST_PRICES.serology.find(i => i.label === "ASO"); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (code === "CRP" || name.includes("بروتين الالتهاب")) { const x = SUBTEST_PRICES.serology.find(i => i.label === "CRP"); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (name.includes("جرثومه المعده") && name.includes("براز")) { const x = SUBTEST_PRICES.serology.find(i => i.label.includes("Stool")); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (name.includes("جرثومه المعده") && name.includes("دم")) { const x = SUBTEST_PRICES.serology.find(i => i.label.includes("Blood")); if (x) { x.price = price; siteTestDocs[subKey("serology", x.label)] = d.id; } }
      else if (code === "FSH") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "FSH"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
      else if (code === "LH") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "LH"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
      else if (code === "PROLACTIN") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "Prolactin"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
      else if (code === "ESTRADIOL") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "Estradiol"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
      else if (code === "PROGESTERONE") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "Progesterone"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
      else if (code === "AMH") { const x = SUBTEST_PRICES.hormones.find(i => i.label === "AMH"); if (x) { x.price = price; siteTestDocs[subKey("hormones", x.label)] = d.id; } }
    });
  } catch (e) {}
  return siteTestDocs;
}
