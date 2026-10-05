// Engine fault codes that can't wait (docs/ux/incidents.md, "Rules"). A
// fault code is Medium; these are High, because driving on can wreck the
// engine or make the truck unsafe within minutes. Standard OBD-II codes,
// fixed in the product (not a setting).
export const CRITICAL_FAULT_CODES: Record<string, string> = {
  P0217: "Engine overheating",
  P0218: "Transmission overheating",
  P0219: "Engine overspeed",
  P0300: "Random / multiple cylinder misfire",
  P0301: "Cylinder 1 misfire",
  P0302: "Cylinder 2 misfire",
  P0303: "Cylinder 3 misfire",
  P0304: "Cylinder 4 misfire",
  P0305: "Cylinder 5 misfire",
  P0306: "Cylinder 6 misfire",
  P0520: "Oil pressure sensor circuit",
  P0521: "Oil pressure out of range",
  P0522: "Oil pressure low",
  P0524: "Oil pressure too low",
  C0035: "ABS wheel speed sensor, front left",
  C0040: "ABS wheel speed sensor, front right",
  C0110: "ABS pump motor circuit",
};

export function isCriticalFaultCode(code: string) {
  return code.trim().toUpperCase() in CRITICAL_FAULT_CODES;
}
