// Real places the demo fleet drives between. Each branch has one depot
// (in its industrial area, where Saudi logistics yards actually sit) and
// several delivery destinations. Coordinates are approximate; the router
// snaps them to the nearest road.

export type Place = { id: string; nameAr: string; nameEn: string; lat: number; lng: number };

export const DEPOTS: Record<string, Place> = {
  ruh: { id: "ruh-depot", nameAr: "مستودع المدينة الصناعية الثانية", nameEn: "2nd Industrial City depot", lat: 24.569, lng: 46.848 },
  jed: { id: "jed-depot", nameAr: "مستودع المدينة الصناعية بجدة", nameEn: "Jeddah Industrial City depot", lat: 21.4, lng: 39.235 },
  dmm: { id: "dmm-depot", nameAr: "مستودع المدينة الصناعية الثانية بالدمام", nameEn: "Dammam 2nd Industrial City depot", lat: 26.29, lng: 50.07 },
};

export const DESTINATIONS: Record<string, Place[]> = {
  ruh: [
    { id: "ruh-riyadh-park", nameAr: "الرياض بارك", nameEn: "Riyadh Park", lat: 24.7556, lng: 46.629 },
    { id: "ruh-granada", nameAr: "غرناطة مول", nameEn: "Granada Mall", lat: 24.781, lng: 46.727 },
    { id: "ruh-kafd", nameAr: "مركز الملك عبدالله المالي", nameEn: "KAFD", lat: 24.763, lng: 46.64 },
    { id: "ruh-airport-cargo", nameAr: "شحن مطار الملك خالد", nameEn: "King Khalid Airport cargo", lat: 24.942, lng: 46.7 },
    { id: "ruh-nakheel", nameAr: "النخيل مول", nameEn: "Al Nakheel Mall", lat: 24.771, lng: 46.712 },
    { id: "ruh-diriyah", nameAr: "الدرعية", nameEn: "Diriyah", lat: 24.737, lng: 46.576 },
    { id: "ruh-kharj-road", nameAr: "مستودعات طريق الخرج", nameEn: "Al-Kharj Road warehouses", lat: 24.52, lng: 46.93 },
  ],
  jed: [
    { id: "jed-red-sea-mall", nameAr: "رد سي مول", nameEn: "Red Sea Mall", lat: 21.627, lng: 39.111 },
    { id: "jed-port", nameAr: "ميناء جدة الإسلامي", nameEn: "Jeddah Islamic Port", lat: 21.47, lng: 39.17 },
    { id: "jed-andalus", nameAr: "الأندلس مول", nameEn: "Al Andalus Mall", lat: 21.517, lng: 39.219 },
    { id: "jed-obhur", nameAr: "أبحر", nameEn: "Obhur", lat: 21.73, lng: 39.1 },
    { id: "jed-balad", nameAr: "البلد", nameEn: "Al-Balad", lat: 21.485, lng: 39.187 },
    { id: "jed-airport", nameAr: "مطار الملك عبدالعزيز", nameEn: "King Abdulaziz Airport", lat: 21.67, lng: 39.15 },
  ],
  dmm: [
    { id: "dmm-port", nameAr: "ميناء الملك عبدالعزيز", nameEn: "King Abdulaziz Port", lat: 26.49, lng: 50.2 },
    { id: "dmm-khobar", nameAr: "كورنيش الخبر", nameEn: "Al Khobar Corniche", lat: 26.29, lng: 50.215 },
    { id: "dmm-dhahran-mall", nameAr: "الظهران مول", nameEn: "Dhahran Mall", lat: 26.303, lng: 50.168 },
    { id: "dmm-qatif", nameAr: "القطيف", nameEn: "Qatif", lat: 26.565, lng: 50.01 },
    { id: "dmm-airport", nameAr: "مطار الملك فهد", nameEn: "King Fahd Airport", lat: 26.471, lng: 49.798 },
    { id: "dmm-othaim", nameAr: "العثيم مول الدمام", nameEn: "Othaim Mall Dammam", lat: 26.399, lng: 50.13 },
  ],
};
