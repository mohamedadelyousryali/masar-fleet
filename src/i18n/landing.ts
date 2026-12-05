import type { Locale } from "./config";

// Copy for the marketing landing page. Kept apart from the app dictionaries
// because it's long-form and changes on a different rhythm.
// Honesty rule: no invented customers or testimonials. Numbers are market
// facts (sourced in Discovery.md) or come from our own demo scenario.

const ar = {
  nav: { story: "كيف يشتغل", modules: "المنتج", driver: "تطبيق السائق", compliance: "الامتثال", faq: "أسئلة", demo: "جرّب الديمو", signIn: "تسجيل الدخول", language: "English" },
  hero: {
    eyebrow: "منصة عمليات الأساطيل · مصممة للسعودية",
    title: ["كل تنبيه في أسطولك،", "له صاحب، ويتقفل."],
    subtitle: "مسار يجمع تنبيهات الوقود والأعطال والشحنات والمستندات في بلاغ واحد، له مسؤول وموعد وخطوة تالية، ويوصّل التعليمات للسائق بلغته.",
    shot: "شاشة البلاغات في مسار: كل بلاغ بأولويته ومسؤوله والوقت المتبقي",
    toasts: [
      { k: "fuel", title: "استهلاك وقود غير طبيعي", meta: "تحوّل لبلاغ · المسؤول: الصيانة" },
      { k: "done", title: "تم حل البلاغ", meta: "زمن الحل 2س 48د" },
    ],
    primary: "جرّب الديمو المباشر",
    secondary: "شوف كيف يشتغل",
    chips: ["مبني حول متطلبات WASL", "تطبيق سائق بخمس لغات", "عربي من الأساس"],
    incident: { id: "INC-1012", title: "بلاغ واحد، بدل أربعة تنبيهات", owner: "المسؤول: الصيانة", status: "قيد المعالجة" },
  },
  problem: {
    eyebrow: "المشكلة",
    title: "الأسطول ما يوقف. لكن المعلومة تتفرّق.",
    body: "تنبيه في نظام التتبع، ومكالمة من الورشة، وجدول شحنات في إكسل، ورسالة واتساب ما أحد قرأها. كل واحد يشوف جزء، وما أحد يملك الصورة كاملة.",
    stats: [
      { n: "25–35%", l: "من تكاليف التشغيل تروح على الوقود" },
      { n: "2026", l: "بداية التطبيق الكامل لربط المركبات التجارية بمنصة WASL" },
      { n: "7", l: "لغات يتكلمها سائقو الأسطول الواحد في الخليج" },
    ],
    source: "المصادر: SuiteFleet، هيئة النقل العامة، VZone. التفاصيل في دراسة الحالة.",
  },
  tour: {
    eyebrow: "المنتج",
    title: "نظام شغال، مو صور توضيحية.",
    body: "هذي شاشات حقيقية من مسار. افتح الديمو وجرّبها بنفسك.",
    tabs: [
      { k: "incidents", label: "البلاغات", title: "كل تنبيه يصير بلاغ له صاحب", points: ["التنبيهات المتشابهة تنجمع في بلاغ واحد", "أولوية وموعد لكل بلاغ، وتصعيد تلقائي لو تأخر", "الخطوة التالية مقترحة، بضغطة وحدة"], img: "incident" },
      { k: "fuel", label: "الوقود", title: "كل تعبئة مقارنة بالمسافة والموقع", points: ["تعبئة أكثر من سعة الخزان أو بعيدة عن المحطة تنكشف", "السبب مكتوب، مو مجرد رقم أحمر", "استيراد كشوف بطاقات الوقود في دقيقة"], img: "fuel" },
      { k: "maintenance", label: "الصيانة", title: "من البلاغ للورشة وللطريق", points: ["لوحة أوامر العمل من البلاغ لين الإصلاح", "صيانة دورية بالكيلومتر أو بالتاريخ", "التكلفة والموافقات في مكان واحد"], img: "maintenance" },
      { k: "reports", label: "التقارير", title: "الأرقام اللي يسأل عنها المدير", points: ["تكلفة الكيلومتر والاستخدام وزمن الحل", "وين تروح الفلوس، أسبوع بأسبوع", "تقارير تبنيها بنفسك وتصدّرها"], img: "reports" },
    ],
  },
  calc: {
    eyebrow: "حاسبة الوقود",
    title: "كم يكلفك الوقود اللي ما تشوفه؟",
    body: "حرّك الأرقام على أسطولك. السعر من أرامكو لشهر نوفمبر 2026.",
    vehicles: "عدد المركبات",
    litres: "لتر لكل مركبة في الشهر",
    fuel: "نوع الوقود",
    fuels: { diesel: "ديزل", g91: "بنزين 91", g95: "بنزين 95" },
    leak: "نسبة الهدر المتوقعة",
    leakHint: "تلاعب، تشغيل بدون حركة، وأعطال ما انكشفت",
    monthly: "صرف الوقود شهرياً",
    yearly: "صرف الوقود سنوياً",
    atRisk: "هدر محتمل في السنة",
    sar: "ر.س",
    note: "تقدير للتوضيح فقط، مو وعد بتوفير. نسبة الهدر افتراض تختاره أنت.",
    cta: "شوف كيف يكشفها مسار",
  },
  story: {
    eyebrow: "بلاغ واحد، من البداية للنهاية",
    title: "من أول تنبيه، إلى آخر خطوة.",
    steps: [
      { t: "08:14", title: "الوقود يرتفع 42% عن المعتاد", body: "مسار يقارن كل تعبئة بالمسافة المقطوعة، ويرصد الفرق لحظة حدوثه." },
      { t: "08:15", title: "تنبيهين، بلاغ واحد", body: "كود عطل المحرك وصل بنفس الوقت. مسار يجمعهم في بلاغ واحد ويحوّله للصيانة، بدل ما يوصل لأربعة أشخاص." },
      { t: "08:40", title: "القرار بالدليل، مو بالتخمين", body: "مراقب الوقود يشوف مسار الشاحنة: ما فيه توقف عند محطة. إذن مو سرقة، عطل ميكانيكي. يفتح أمر عمل بضغطة." },
      { t: "09:05", title: "ثلاث شحنات تنتقل في دقيقة", body: "الشاحنة تدخل الورشة، وشحناتها ترجع لتحتاج مركبة، مع اقتراح أنسب مسار وسبب واضح." },
      { t: "09:06", title: "السائق يفهم التعليمات بلغته", body: "السائق يستلم «توجّه إلى الورشة» بالأردو، مع أيقونة وصوت، ويضغط «فهمت»." },
      { t: "11:02", title: "البلاغ يتقفل تلقائياً", body: "الورشة تقفل أمر العمل، والبلاغ يُحل تلقائياً. زمن الحل: ساعتين و48 دقيقة." },
    ],
    cards: {
      fuel: { label: "استهلاك الوقود · لتر/100كم", norm: "المعتاد", now: "اليوم" },
      grouped: { a: "استهلاك وقود +42%", b: "كود عطل P0172", owner: "الصيانة" },
      evidence: { title: "دليل الموقع", noStop: "لا توقف عند محطة وقود", verdict: "عطل ميكانيكي", action: "إنشاء أمر عمل" },
      dispatch: { title: "شحنات تحتاج مركبة", reason: "الأقرب · متاح · نفس الفرع" },
      message: { from: "المرسل: الشحنات", ack: "فهمت" },
      resolved: { title: "تم حل البلاغ", mttr: "زمن الحل", mttrValue: "2س 48د", cost: "تكلفة الإصلاح", costValue: "850 ر.س" },
    },
  },
  driver: {
    eyebrow: "تطبيق السائق",
    title: "السائق يقرأ بلغته. أو يسمعها.",
    body: "سائقو الأسطول الواحد يتكلمون لغات كثيرة. مسار يرسل التعليمة من قوالب مترجمة مسبقاً، مع أيقونة وصوت، بدون ترجمة آلية.",
    features: ["أيقونات وألوان بدل النصوص الطويلة", "زر استماع لكل رسالة", "بلاغ عطل في ثلاث ضغطات", "يشتغل على أبسط جوال أندرويد"],
    phoneTitle: "رسالة جديدة",
    ack: "فهمت",
    listen: "استمع",
  },
  compliance: {
    eyebrow: "الامتثال",
    title: "ما تتفاجأ بمستند منتهي.",
    body: "مسار يتابع الاستمارة والتأمين وكرت التشغيل ورخص السائقين والإقامات، ويمنع إسناد شحنة لمركبة موقوفة، مع توضيح السبب.",
    score: "درجة الامتثال",
    docs: [
      { name: "تأمين · ب ر ج 4821", days: 6, due: "باقي 6 أيام", state: "warn" },
      { name: "كرت تشغيل · د ن ص 1190", days: 21, due: "باقي 21 يوماً", state: "ok" },
      { name: "رخصة قيادة · أحمد", days: -2, due: "منتهية منذ يومين", state: "danger" },
      { name: "إقامة · رحيم", days: 45, due: "باقي 45 يوماً", state: "ok" },
    ],
    blocked: { plate: "ك س ط 3307", reason: "موقوفة: رخصة السائق منتهية", note: "ما يمكن إسناد شحنات لها حتى تُجدد" },
  },
  saudi: {
    eyebrow: "مبني للسعودية",
    title: "من أول سطر، مو ترجمة.",
    items: [
      { title: "عربي أولاً", body: "واجهة من اليمين لليسار مصممة من الأساس." },
      { title: "WASL وهيئة النقل", body: "متابعة اتصال المركبات وحالة كرت التشغيل." },
      { title: "الريال وتوقيت الرياض", body: "التكاليف والتقارير بالريال وبالتوقيت المحلي." },
      { title: "خمس لغات للسائقين", body: "عربي، إنجليزي، أردو، هندي، بنغالي." },
      { title: "الفروع", body: "الرياض وجدة والدمام في لوحة واحدة." },
      { title: "الفوترة (قريباً)", body: "تكامل مع متطلبات هيئة الزكاة والضريبة." },
    ],
  },
  who: {
    eyebrow: "لمين مسار؟",
    title: "للأساطيل من 10 إلى 500 مركبة.",
    items: [
      { title: "التوصيل و3PL", body: "شحنات كثيرة يومياً، وأي تأخير يوصل للعميل." },
      { title: "التوزيع", body: "شاحنات بين الفروع والمستودعات ونقاط البيع." },
      { title: "المقاولات والمعدات", body: "صيانة ومستندات لا تحتمل التأجيل." },
    ],
  },
  faq: {
    eyebrow: "أسئلة",
    title: "أسئلة متكررة",
    items: [
      { q: "هل مسار منتج حقيقي؟", a: "مسار مشروع تصميم وتطوير متكامل، مبني كدراسة حالة. النظام شغال فعلاً ببيانات محاكاة لشركة تجريبية، وتقدر تجربه بنفسك من غير تسجيل." },
      { q: "هل يحتاج أجهزة تتبع خاصة؟", a: "في الديمو، المركبات محاكاة. في الواقع، مسار يستقبل بيانات أجهزة التتبع وقراءات المحرك (OBD/CAN) من أي مزود." },
      { q: "كيف يتعامل مع WASL؟", a: "مسار يتابع اتصال كل مركبة بالمنصة ويرفع بلاغ إذا انقطع البث، قبل ما يتحول لمخالفة. الربط في الديمو تجريبي." },
      { q: "والسائق اللي ما يقرأ عربي ولا إنجليزي؟", a: "كل رسالة تنرسل بلغة السائق من قوالب جاهزة، مع أيقونة وزر استماع، وزر «فهمت» يأكد الاستلام." },
    ],
  },
  cta: {
    title: "جاهز تشوف المسار كامل؟",
    body: "ادخل كمدير عمليات أو موزّع أو سائق، بدون تسجيل.",
    primary: "جرّب الديمو المباشر",
  },
  footer: {
    tagline: "كل تنبيه، له نهاية.",
    madeBy: "تصميم وتطوير محمد عادل",
    note: "مشروع دراسة حالة · شركة تجريبية وبيانات محاكاة",
    demo: "الديمو",
    driverApp: "تطبيق السائق",
  },
};

export type LandingCopy = typeof ar;

const en: LandingCopy = {
  nav: { story: "How it works", modules: "Product", driver: "Driver app", compliance: "Compliance", faq: "FAQ", demo: "Try the demo", signIn: "Sign in", language: "العربية" },
  hero: {
    eyebrow: "Fleet operations platform · built for Saudi Arabia",
    title: ["Every alert in your fleet,", "owned and closed."],
    subtitle: "Masar turns fuel, engine, shipment and document alerts into one incident with an owner, a deadline and a next step, and gets the instruction to the driver in their own language.",
    shot: "The Masar incidents screen: every incident with its priority, owner and time left",
    toasts: [
      { k: "fuel", title: "Fuel use anomaly", meta: "Became an incident · owner: Maintenance" },
      { k: "done", title: "Incident resolved", meta: "Time to resolve 2h 48m" },
    ],
    primary: "Try the live demo",
    secondary: "See how it works",
    chips: ["Built around WASL requirements", "Driver app in 5 languages", "Arabic-first"],
    incident: { id: "INC-1012", title: "One incident, not four alerts", owner: "Owner: Maintenance", status: "In progress" },
  },
  problem: {
    eyebrow: "The problem",
    title: "The fleet never stops. The information scatters.",
    body: "An alert in the tracker, a call from the workshop, a shipment sheet in Excel, a WhatsApp message nobody read. Everyone sees a piece; nobody owns the whole picture.",
    stats: [
      { n: "25–35%", l: "of operating cost goes to fuel" },
      { n: "2026", l: "full enforcement of WASL live tracking for commercial vehicles" },
      { n: "7", l: "languages spoken by drivers in a single GCC fleet" },
    ],
    source: "Sources: SuiteFleet, Transport General Authority, VZone. Details in the case study.",
  },
  tour: {
    eyebrow: "Product",
    title: "A working system, not mockups.",
    body: "These are real Masar screens. Open the demo and try them yourself.",
    tabs: [
      { k: "incidents", label: "Incidents", title: "Every alert becomes an incident with an owner", points: ["Related alerts group into one incident", "A priority and a deadline for each, with automatic escalation", "The next step suggested, one click away"], img: "incident" },
      { k: "fuel", label: "Fuel", title: "Every fill-up checked against distance and location", points: ["Fills over tank size or away from the station get caught", "The reason in words, not just a red number", "Import fuel-card statements in a minute"], img: "fuel" },
      { k: "maintenance", label: "Maintenance", title: "From incident to workshop to road", points: ["A work-order board from report to repair", "Preventive service by kilometre or by date", "Cost and approvals in one place"], img: "maintenance" },
      { k: "reports", label: "Reports", title: "The numbers your manager asks for", points: ["Cost per km, utilization and time to resolve", "Where the money goes, week by week", "Build your own reports and export them"], img: "reports" },
    ],
  },
  calc: {
    eyebrow: "Fuel calculator",
    title: "What does the fuel you can't see cost you?",
    body: "Set the numbers for your fleet. Prices are Aramco's for November 2026.",
    vehicles: "Vehicles",
    litres: "Litres per vehicle per month",
    fuel: "Fuel type",
    fuels: { diesel: "Diesel", g91: "Gasoline 91", g95: "Gasoline 95" },
    leak: "Expected loss",
    leakHint: "Misuse, idling and faults nobody caught",
    monthly: "Fuel spend per month",
    yearly: "Fuel spend per year",
    atRisk: "Possible loss per year",
    sar: "SAR",
    note: "An illustration, not a savings promise. The loss rate is an assumption you choose.",
    cta: "See how Masar catches it",
  },
  story: {
    eyebrow: "One incident, start to finish",
    title: "From the first alert to the last step.",
    steps: [
      { t: "08:14", title: "Fuel use jumps 42% above normal", body: "Masar compares every fill-up with the distance driven and spots the gap the moment it happens." },
      { t: "08:15", title: "Two alerts, one incident", body: "An engine fault code arrived at the same time. Masar groups them into one incident and routes it to Maintenance, instead of pinging four people." },
      { t: "08:40", title: "Decided on evidence, not guesses", body: "The fuel controller sees the truck's route: no stop at a station. Not theft, a mechanical fault. One click opens a work order." },
      { t: "09:05", title: "Three shipments move in a minute", body: "The truck checks into the workshop and its shipments need a vehicle again, with the best route suggested and the reason shown." },
      { t: "09:06", title: "The driver understands, in their language", body: "The driver gets “Go to the workshop” in Urdu, with an icon and audio, and taps “Understood”." },
      { t: "11:02", title: "The incident closes itself", body: "The workshop closes the work order and the incident resolves automatically. Time to resolve: 2 h 48 m." },
    ],
    cards: {
      fuel: { label: "Fuel use · L/100 km", norm: "Normal", now: "Today" },
      grouped: { a: "Fuel use +42%", b: "Engine code P0172", owner: "Maintenance" },
      evidence: { title: "Location evidence", noStop: "No stop at a fuel station", verdict: "Mechanical fault", action: "Create work order" },
      dispatch: { title: "Shipments need a vehicle", reason: "Nearest · available · same branch" },
      message: { from: "From: Shipments", ack: "Understood" },
      resolved: { title: "Incident resolved", mttr: "Time to resolve", mttrValue: "2h 48m", cost: "Repair cost", costValue: "SAR 850" },
    },
  },
  driver: {
    eyebrow: "Driver app",
    title: "Drivers read it in their language. Or hear it.",
    body: "One fleet's drivers speak many languages. Masar sends instructions from pre-translated templates, with an icon and audio, and no machine translation.",
    features: ["Icons and color over long text", "A listen button on every message", "Report a breakdown in three taps", "Runs on the most basic Android phone"],
    phoneTitle: "New message",
    ack: "Understood",
    listen: "Listen",
  },
  compliance: {
    eyebrow: "Compliance",
    title: "Never surprised by an expired document.",
    body: "Masar tracks registrations, insurance, operating cards, driver licenses and iqamas, and blocks shipments for a vehicle that isn't allowed on the road, with the reason shown.",
    score: "Compliance score",
    docs: [
      { name: "Insurance · 4821 BRJ", days: 6, due: "6 days left", state: "warn" },
      { name: "Operating card · 1190 DNS", days: 21, due: "21 days left", state: "ok" },
      { name: "Driving license · Ahmed", days: -2, due: "Expired 2 days ago", state: "danger" },
      { name: "Iqama · Rahim", days: 45, due: "45 days left", state: "ok" },
    ],
    blocked: { plate: "3307 KST", reason: "Blocked: driver's license expired", note: "No shipments can be assigned until it's renewed" },
  },
  saudi: {
    eyebrow: "Built for Saudi",
    title: "From the first line, not translated.",
    items: [
      { title: "Arabic first", body: "A right-to-left interface designed from the start." },
      { title: "WASL & TGA", body: "Vehicle connection and operating-card status tracked." },
      { title: "SAR & Riyadh time", body: "Costs and reports in riyals, on local time." },
      { title: "Five driver languages", body: "Arabic, English, Urdu, Hindi, Bengali." },
      { title: "Branches", body: "Riyadh, Jeddah and Dammam in one view." },
      { title: "E-invoicing (soon)", body: "Integration with ZATCA requirements." },
    ],
  },
  who: {
    eyebrow: "Who it's for",
    title: "Fleets of 10 to 500 vehicles.",
    items: [
      { title: "Delivery & 3PL", body: "Many shipments a day; every delay reaches the customer." },
      { title: "Distribution", body: "Trucks between branches, warehouses and stores." },
      { title: "Contracting & equipment", body: "Maintenance and documents that can't wait." },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Common questions",
    items: [
      { q: "Is Masar a real product?", a: "Masar is a complete design-and-build project, made as a case study. The system really runs, on simulated data for a demo company, and you can try it yourself without signing up." },
      { q: "Does it need special tracking devices?", a: "In the demo the vehicles are simulated. In reality, Masar takes GPS and engine (OBD/CAN) data from any tracking provider." },
      { q: "How does it handle WASL?", a: "Masar watches each vehicle's connection to the platform and raises an incident when transmission drops, before it becomes a violation. The link is mocked in the demo." },
      { q: "What about drivers who don't read Arabic or English?", a: "Every message goes out in the driver's language from ready templates, with an icon, a listen button, and an “Understood” button that confirms receipt." },
    ],
  },
  cta: {
    title: "Ready to see the whole path?",
    body: "Enter as an ops manager, a dispatcher or a driver. No sign-up.",
    primary: "Try the live demo",
  },
  footer: {
    tagline: "Every alert, to its end.",
    madeBy: "Designed and built by Mohamed Adel",
    note: "Case study project · demo company and simulated data",
    demo: "Demo",
    driverApp: "Driver app",
  },
};

export const LANDING: Record<Locale, LandingCopy> = { ar, en };
