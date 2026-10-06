// Office → driver messages as TEMPLATES, not free text. The dispatcher
// picks "Go to workshop", and each driver reads it in their own language.
// It's free (no translation API) and never mistranslated, because every
// sentence was written once per language. Free text is still possible, but
// it's shown as written and labelled "not translated".
//
// ⚠️ Urdu / Hindi / Bengali copy must be reviewed by native speakers before real use.
import type { Language } from "@/db/schema";

export type TemplateKey =
  | "go_to_workshop"
  | "trip_assigned"
  | "trip_removed"
  | "shipment_changed"
  | "shipment_cancelled"
  | "call_dispatcher"
  | "issue_received"
  | "send_fuel_receipt"
  | "take_break"
  | "fuel_question"
  | "fuel_behavior_warning";

export const TEMPLATE_ICON: Record<TemplateKey, string> = {
  go_to_workshop: "wrench",
  trip_assigned: "package-plus",
  trip_removed: "package-minus",
  shipment_changed: "pencil",
  shipment_cancelled: "package-x",
  call_dispatcher: "phone",
  issue_received: "check",
  send_fuel_receipt: "receipt",
  take_break: "coffee",
  fuel_question: "fuel",
  fuel_behavior_warning: "triangle-alert",
};

const T: Record<TemplateKey, Record<Language, string>> = {
  go_to_workshop: {
    ar: "توجّه إلى الورشة الآن: {workshop}",
    en: "Go to the workshop now: {workshop}",
    ur: "فوراً ورکشاپ جائیں: {workshop}",
    hi: "तुरंत वर्कशॉप जाएँ: {workshop}",
    bn: "এখনই ওয়ার্কশপে যান: {workshop}",
  },
  trip_assigned: {
    ar: "لديك شحنة جديدة: {trip} · {customer}",
    en: "You have a new shipment: {trip} · {customer}",
    ur: "آپ کو نئی شپمنٹ ملی ہے: {trip} · {customer}",
    hi: "आपको नई शिपमेंट मिली है: {trip} · {customer}",
    bn: "আপনি একটি নতুন শিপমেন্ট পেয়েছেন: {trip} · {customer}",
  },
  trip_removed: {
    ar: "تم نقل الشحنة {trip} إلى سائق آخر",
    en: "Shipment {trip} was moved to another driver",
    ur: "شپمنٹ {trip} کسی اور ڈرائیور کو دے دی گئی ہے",
    hi: "शिपमेंट {trip} किसी दूसरे ड्राइवर को दे दी गई है",
    bn: "শিপমেন্ট {trip} অন্য ড্রাইভারকে দেওয়া হয়েছে",
  },
  shipment_changed: {
    ar: "تغيّرت الشحنة {trip} · {customer}: راجع الوقت والعنوان ({place})",
    en: "Shipment {trip} · {customer} changed: check the time and address ({place})",
    ur: "شپمنٹ {trip} · {customer} بدل گئی ہے: وقت اور پتہ دیکھیں ({place})",
    hi: "शिपमेंट {trip} · {customer} बदल गई है: समय और पता देखें ({place})",
    bn: "শিপমেন্ট {trip} · {customer} বদলেছে: সময় ও ঠিকানা দেখুন ({place})",
  },
  shipment_cancelled: {
    ar: "أُلغيت الشحنة {trip} · {customer}. لا تذهب إليها",
    en: "Shipment {trip} · {customer} was cancelled. Don't go there",
    ur: "شپمنٹ {trip} · {customer} منسوخ ہو گئی ہے۔ وہاں نہ جائیں",
    hi: "शिपमेंट {trip} · {customer} रद्द हो गई है। वहाँ न जाएँ",
    bn: "শিপমেন্ট {trip} · {customer} বাতিল হয়েছে। সেখানে যাবেন না",
  },
  call_dispatcher: {
    ar: "من فضلك اتصل بمنسق الرحلات",
    en: "Please call the dispatcher",
    ur: "براہ کرم ڈسپیچر کو کال کریں",
    hi: "कृपया डिस्पैचर को कॉल करें",
    bn: "অনুগ্রহ করে ডিসপ্যাচারকে কল করুন",
  },
  issue_received: {
    ar: "وصلنا بلاغك. شكرًا لك",
    en: "We received your report. Thank you",
    ur: "آپ کی رپورٹ مل گئی ہے۔ شکریہ",
    hi: "आपकी रिपोर्ट मिल गई है। धन्यवाद",
    bn: "আপনার রিপোর্ট পাওয়া গেছে। ধন্যবাদ",
  },
  send_fuel_receipt: {
    ar: "من فضلك أرسل صورة إيصال الوقود",
    en: "Please send a photo of the fuel receipt",
    ur: "براہ کرم ایندھن کی رسید کی تصویر بھیجیں",
    hi: "कृपया ईंधन की रसीद की फ़ोटो भेजें",
    bn: "অনুগ্রহ করে জ্বালানির রসিদের ছবি পাঠান",
  },
  take_break: {
    ar: "خذ استراحة ١٥ دقيقة",
    en: "Take a 15-minute rest",
    ur: "15 منٹ آرام کریں",
    hi: "15 मिनट आराम करें",
    bn: "১৫ মিনিট বিশ্রাম নিন",
  },
  fuel_question: {
    ar: "لدينا سؤال عن تعبئة الوقود {date} في {station} ({liters} لتر). من فضلك اتصل بمدير العمليات",
    en: "We have a question about the fuel fill on {date} at {station} ({liters} L). Please call the operations manager",
    ur: "{date} کو {station} پر ایندھن ({liters} لیٹر) کے بارے میں سوال ہے۔ براہ کرم آپریشنز مینیجر کو کال کریں",
    hi: "{date} को {station} पर ईंधन ({liters} लीटर) के बारे में एक सवाल है। कृपया ऑपरेशंस मैनेजर को कॉल करें",
    bn: "{date} তারিখে {station}-এ জ্বালানি ({liters} লিটার) নিয়ে একটি প্রশ্ন আছে। অনুগ্রহ করে অপারেশনস ম্যানেজারকে কল করুন",
  },
  fuel_behavior_warning: {
    ar: "تنبيه: استهلاك الوقود في شاحنتك أعلى من الطبيعي. تجنّب ترك المحرك يعمل أثناء التوقف والقيادة العنيفة",
    en: "Warning: your truck is using more fuel than normal. Don't leave the engine running when stopped, and drive smoothly",
    ur: "انتباہ: آپ کے ٹرک میں ایندھن معمول سے زیادہ خرچ ہو رہا ہے۔ رکتے وقت انجن بند کریں اور آرام سے چلائیں",
    hi: "चेतावनी: आपके ट्रक में सामान्य से ज़्यादा ईंधन खर्च हो रहा है। रुकने पर इंजन बंद करें और आराम से चलाएँ",
    bn: "সতর্কতা: আপনার ট্রাকে স্বাভাবিকের চেয়ে বেশি জ্বালানি খরচ হচ্ছে। থামলে ইঞ্জিন বন্ধ রাখুন এবং ধীরে চালান",
  },
};

// Templates the office can send by hand (no parameters needed). The others
// are sent automatically by the system with the right details filled in.
export const MANUAL_TEMPLATES: TemplateKey[] = ["call_dispatcher", "send_fuel_receipt", "take_break"];

// Params can carry both scripts: { customer_ar, customer_en }. Arabic-script
// readers (ar, ur) get the Arabic name, the others get the Latin one.
export function renderTemplate(key: TemplateKey, lang: Language, params: Record<string, string>) {
  const arabicScript = lang === "ar" || lang === "ur";
  return T[key][lang].replace(/\{(\w+)\}/g, (_, k: string) => {
    return (arabicScript ? params[`${k}_ar`] : params[`${k}_en`]) ?? params[k] ?? "";
  });
}

// Urdu is written right-to-left like Arabic.
export const isRtl = (lang: Language) => lang === "ar" || lang === "ur";

// BCP-47 tags for the browser's speech synthesis (read-aloud for drivers).
export const SPEECH_LANG: Record<Language, string> = {
  ar: "ar-SA",
  en: "en-US",
  ur: "ur-PK",
  hi: "hi-IN",
  bn: "bn-BD",
};
