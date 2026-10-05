// Short feedback after an action (toasts) and the error / not-found screens.
// Client-safe: no server imports, so any client component can read it.
import type { DriverLocale } from "./config";

export type Feedback = {
  done: string;
  saved: string;
  sent: string;
  assigned: string;
  failed: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
  notFoundTitle: string;
  notFoundBody: string;
  back: string;
  assign: Record<"blocked" | "not_available" | "over_capacity" | "no_driver" | "not_open", string>;
  incident: Record<"not_allowed" | "not_available", string>;
};

const en: Feedback = {
  done: "Done",
  saved: "Saved",
  sent: "Sent",
  assigned: "Shipment assigned",
  failed: "That didn't go through. The data may have just changed; refresh and try again.",
  errorTitle: "This page couldn't load",
  errorBody: "Something went wrong while loading the data. Nothing was lost; try again.",
  retry: "Try again",
  notFoundTitle: "We couldn't find that",
  notFoundBody: "It may have been removed, or the link is wrong.",
  back: "Back",
  assign: {
    blocked: "This vehicle is blocked and can't take shipments.",
    not_available: "This vehicle is no longer available.",
    over_capacity: "The load is heavier than this vehicle can carry.",
    no_driver: "This vehicle has no driver assigned.",
    not_open: "This shipment has already left or is finished.",
  },
  incident: {
    not_allowed: "Only the person on this incident, or a manager above them, can do that.",
    not_available: "This incident just changed. Refresh to see where it is now.",
  },
};

const ar: Feedback = {
  done: "تم",
  saved: "تم الحفظ",
  sent: "تم الإرسال",
  assigned: "تم إسناد الشحنة",
  failed: "لم تتم العملية. ربما تغيّرت البيانات للتو؛ حدّث الصفحة وحاول مرة أخرى.",
  errorTitle: "تعذر تحميل الصفحة",
  errorBody: "حدث خطأ أثناء تحميل البيانات. لم يُفقد شيء؛ حاول مرة أخرى.",
  retry: "حاول مرة أخرى",
  notFoundTitle: "لم نجد ما تبحث عنه",
  notFoundBody: "ربما حُذف، أو أن الرابط غير صحيح.",
  back: "رجوع",
  assign: {
    blocked: "هذه المركبة موقوفة ولا يمكن إسناد شحنات لها.",
    not_available: "هذه المركبة لم تعد متاحة.",
    over_capacity: "الحمولة أثقل مما تتحمله هذه المركبة.",
    no_driver: "لا يوجد سائق مسند لهذه المركبة.",
    not_open: "هذه الشحنة غادرت أو انتهت.",
  },
  incident: {
    not_allowed: "لا يقوم بذلك إلا المسؤول عن هذا البلاغ أو مدير أعلى منه.",
    not_available: "تغيّر هذا البلاغ للتو. حدّث الصفحة لترى حالته الآن.",
  },
};

// Drivers only see the short messages and the error screens, so the office-only
// strings fall back to English in their languages.
const ur: Feedback = {
  ...en,
  done: "ہو گیا",
  saved: "محفوظ ہو گیا",
  sent: "بھیج دیا گیا",
  failed: "نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
  errorTitle: "صفحہ نہیں کھل سکا",
  errorBody: "کچھ غلط ہو گیا۔ آپ کا ڈیٹا محفوظ ہے۔",
  retry: "دوبارہ کوشش کریں",
  notFoundTitle: "یہ صفحہ نہیں ملا",
  notFoundBody: "",
  back: "واپس",
};

const hi: Feedback = {
  ...en,
  done: "हो गया",
  saved: "सेव हो गया",
  sent: "भेज दिया गया",
  failed: "नहीं हो सका। फिर से कोशिश करें।",
  errorTitle: "पेज नहीं खुल सका",
  errorBody: "कुछ गलत हो गया। आपका डेटा सुरक्षित है।",
  retry: "फिर से कोशिश करें",
  notFoundTitle: "यह पेज नहीं मिला",
  notFoundBody: "",
  back: "वापस",
};

const bn: Feedback = {
  ...en,
  done: "হয়ে গেছে",
  saved: "সংরক্ষিত হয়েছে",
  sent: "পাঠানো হয়েছে",
  failed: "হয়নি। আবার চেষ্টা করুন।",
  errorTitle: "পেজটি খোলা যায়নি",
  errorBody: "কিছু ভুল হয়েছে। আপনার ডেটা নিরাপদ।",
  retry: "আবার চেষ্টা করুন",
  notFoundTitle: "এই পেজটি পাওয়া যায়নি",
  notFoundBody: "",
  back: "ফিরে যান",
};

const all: Record<DriverLocale, Feedback> = { en, ar, ur, hi, bn };

export function getFeedback(lang: string | undefined): Feedback {
  return all[(lang ?? "ar") as DriverLocale] ?? ar;
}
