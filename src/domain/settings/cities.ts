// Cities a branch can be in (Settings → Branches → Add branch). The label is
// translated in the dictionaries (settings.cities); the point is where the
// depot map opens before the admin picks the exact spot. Pure.
export const CITIES = {
  riyadh: { lat: 24.7136, lng: 46.6753 },
  jeddah: { lat: 21.4858, lng: 39.1925 },
  dammam: { lat: 26.4207, lng: 50.0888 },
  makkah: { lat: 21.3891, lng: 39.8579 },
  madinah: { lat: 24.5247, lng: 39.5692 },
  khobar: { lat: 26.2172, lng: 50.1971 },
  jubail: { lat: 27.0046, lng: 49.646 },
  ahsa: { lat: 25.3833, lng: 49.5861 },
  qassim: { lat: 26.3592, lng: 43.9818 },
  taif: { lat: 21.2703, lng: 40.4158 },
  tabuk: { lat: 28.3838, lng: 36.555 },
  abha: { lat: 18.2164, lng: 42.5053 },
  jazan: { lat: 16.8892, lng: 42.5511 },
  hail: { lat: 27.5114, lng: 41.7208 },
  yanbu: { lat: 24.0895, lng: 38.0618 },
} as const;

export type CityKey = keyof typeof CITIES;
export const CITY_KEYS = Object.keys(CITIES) as CityKey[];
export const isCity = (v: string): v is CityKey => v in CITIES;

// Inside Saudi Arabia, roughly: a depot dropped in the sea or abroad is a typo.
export function inSaudiArabia(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 16 && lat <= 32.2 && lng >= 34.5 && lng <= 55.7;
}
