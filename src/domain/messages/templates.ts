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
  | "workshop_booked"
  | "pickup_ready"
  | "trip_assigned"
  | "trip_removed"
  | "shipment_changed"
  | "shipment_cancelled"
  | "call_dispatcher"
  | "issue_received"
  | "send_fuel_receipt"
  | "take_break"
  | "fuel_question"
  | "fuel_behavior_warning"
  | "fuel_ask_over_tank"
  | "fuel_ask_location_mismatch"
  | "fuel_ask_high_consumption"
  | "fuel_ask_wrong_fuel"
  | "fuel_ask_repeat_fill";

export const TEMPLATE_ICON: Record<TemplateKey, string> = {
  go_to_workshop: "wrench",
  workshop_booked: "calendar",
  pickup_ready: "wrench",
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
  fuel_ask_over_tank: "fuel",
  fuel_ask_location_mismatch: "fuel",
  fuel_ask_high_consumption: "fuel",
  fuel_ask_wrong_fuel: "fuel",
  fuel_ask_repeat_fill: "fuel",
};

const T: Record<TemplateKey, Record<Language, string>> = {
  go_to_workshop: {
    ar: "توجّه إلى الورشة الآن: {workshop}",
    en: "Go to the workshop now: {workshop}",
    ur: "فوراً ورکشاپ جائیں: {workshop}",
    hi: "तुरंत वर्कशॉप जाएँ: {workshop}",
    bn: "এখনই ওয়ার্কশপে যান: {workshop}",
  },
  // A booked service: where and which day, so the driver plans around it.
  workshop_booked: {
    ar: "موعد صيانة لشاحنتك يوم {day} في الورشة: {workshop}",
    en: "Your truck is booked for service on {day} at: {workshop}",
    ur: "{day} کو آپ کے ٹرک کی سروس ہے، ورکشاپ: {workshop}",
    hi: "{day} को आपके ट्रक की सर्विस है, वर्कशॉप: {workshop}",
    bn: "{day} তারিখে আপনার ট্রাকের সার্ভিস, ওয়ার্কশপ: {workshop}",
  },
  // The repair is done: the driver collects the truck (maintenance cycle,
  // "Ready for pickup"); the home card has the location and the button.
  pickup_ready: {
    ar: "شاحنتك جاهزة للاستلام من الورشة: {workshop}",
    en: "Your truck is ready to collect at: {workshop}",
    ur: "آپ کا ٹرک ورکشاپ سے لینے کے لیے تیار ہے: {workshop}",
    hi: "आपका ट्रक वर्कशॉप से लेने के लिए तैयार है: {workshop}",
    bn: "আপনার ট্রাক ওয়ার্কশপ থেকে নেওয়ার জন্য প্রস্তুত: {workshop}",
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
  // Fuel page → "Contact driver": one question per reason, asked plainly.
  // It asks what happened; it never accuses.
  fuel_ask_over_tank: {
    ar: "سُجّلت تعبئة {liters} لتر في {station} بتاريخ {date}، وهذا أكثر من سعة خزان شاحنتك ({tank} لتر). هل يمكنك توضيح ما حدث؟",
    en: "A fill of {liters} L was recorded at {station} on {date}. That's more than your truck's tank holds ({tank} L). Can you tell us what happened?",
    ur: "{date} کو {station} پر {liters} لیٹر کی فلنگ درج ہوئی، جو آپ کے ٹرک کے ٹینک ({tank} لیٹر) سے زیادہ ہے۔ کیا آپ بتا سکتے ہیں کیا ہوا؟",
    hi: "{date} को {station} पर {liters} लीटर की फ़िलिंग दर्ज हुई, जो आपके ट्रक के टैंक ({tank} लीटर) से ज़्यादा है। क्या आप बता सकते हैं क्या हुआ?",
    bn: "{date} তারিখে {station}-এ {liters} লিটার জ্বালানি নেওয়া হয়েছে, যা আপনার ট্রাকের ট্যাংকের ({tank} লিটার) চেয়ে বেশি। কী হয়েছিল বলতে পারবেন?",
  },
  fuel_ask_location_mismatch: {
    ar: "سُجّلت تعبئة في {station} بتاريخ {date}، لكن موقع شاحنتك كان على بُعد {km} كم من المحطة. هل يمكنك توضيح ما حدث؟",
    en: "A fill was recorded at {station} on {date}, but your truck was {km} km away from the station. Can you tell us what happened?",
    ur: "{date} کو {station} پر فلنگ درج ہوئی، لیکن آپ کا ٹرک اسٹیشن سے {km} کلومیٹر دور تھا۔ کیا آپ بتا سکتے ہیں کیا ہوا؟",
    hi: "{date} को {station} पर फ़िलिंग दर्ज हुई, लेकिन आपका ट्रक स्टेशन से {km} किमी दूर था। क्या आप बता सकते हैं क्या हुआ?",
    bn: "{date} তারিখে {station}-এ জ্বালানি নেওয়া হয়েছে, কিন্তু আপনার ট্রাক স্টেশন থেকে {km} কিমি দূরে ছিল। কী হয়েছিল বলতে পারবেন?",
  },
  fuel_ask_high_consumption: {
    ar: "شاحنتك تستهلك وقوداً أكثر من المعتاد منذ تعبئة {date} في {station}. هل لاحظت أي مشكلة في الشاحنة؟",
    en: "Your truck has been using more fuel than usual since the fill on {date} at {station}. Have you noticed any problem with the truck?",
    ur: "{date} کو {station} پر فلنگ کے بعد سے آپ کا ٹرک معمول سے زیادہ ایندھن خرچ کر رہا ہے۔ کیا آپ نے ٹرک میں کوئی مسئلہ دیکھا ہے؟",
    hi: "{date} को {station} पर फ़िलिंग के बाद से आपका ट्रक सामान्य से ज़्यादा ईंधन खर्च कर रहा है। क्या आपने ट्रक में कोई समस्या देखी है?",
    bn: "{date} তারিখে {station}-এ জ্বালানি নেওয়ার পর থেকে আপনার ট্রাক স্বাভাবিকের চেয়ে বেশি জ্বালানি খরচ করছে। ট্রাকে কোনো সমস্যা দেখেছেন?",
  },
  fuel_ask_wrong_fuel: {
    ar: "تعبئة {date} في {station} سُجّلت بنوع وقود {fuel}، وشاحنتك تعمل بـ{expected}. هل يمكنك توضيح ما حدث؟",
    en: "The fill on {date} at {station} was recorded as {fuel}, but your truck runs on {expected}. Can you tell us what happened?",
    ur: "{date} کو {station} پر فلنگ {fuel} درج ہوئی، لیکن آپ کا ٹرک {expected} پر چلتا ہے۔ کیا آپ بتا سکتے ہیں کیا ہوا؟",
    hi: "{date} को {station} पर फ़िलिंग {fuel} दर्ज हुई, लेकिन आपका ट्रक {expected} पर चलता है। क्या आप बता सकते हैं क्या हुआ?",
    bn: "{date} তারিখে {station}-এ জ্বালানি {fuel} হিসেবে নথিভুক্ত হয়েছে, কিন্তু আপনার ট্রাক {expected}-এ চলে। কী হয়েছিল বলতে পারবেন?",
  },
  fuel_ask_repeat_fill: {
    ar: "سُجّلت تعبئتان في {station} بتاريخ {date} بينهما {min} دقيقة فقط. هل يمكنك توضيح ما حدث؟",
    en: "Two fills were recorded at {station} on {date}, only {min} minutes apart. Can you tell us what happened?",
    ur: "{date} کو {station} پر صرف {min} منٹ کے فرق سے دو فلنگ درج ہوئیں۔ کیا آپ بتا سکتے ہیں کیا ہوا؟",
    hi: "{date} को {station} पर सिर्फ़ {min} मिनट के अंतर पर दो फ़िलिंग दर्ज हुईं। क्या आप बता सकते हैं क्या हुआ?",
    bn: "{date} তারিখে {station}-এ মাত্র {min} মিনিটের ব্যবধানে দুবার জ্বালানি নেওয়া হয়েছে। কী হয়েছিল বলতে পারবেন?",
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
