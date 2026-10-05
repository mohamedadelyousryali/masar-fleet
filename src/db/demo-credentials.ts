// Sign-in details for the demo company. These are test accounts in a portfolio
// demo with simulated data, and the login page shows them on purpose so a
// reviewer can try the real sign-in. Every office user shares one password;
// every driver shares one PIN. Hashes are made from these at startup
// (ensureCredentials), never stored in plain text.
export const DEMO_PASSWORD = "masar-demo-2026";
export const DEMO_PIN = "2026";

// One demo account per office role, in the order a visitor should explore
// them (the hero scenario starts with ops). Ids and emails match seed-data.ts.
export const DEMO_ACCOUNTS = [
  { id: "u-ops", email: "ops@masar.demo" },
  { id: "u-dispatch", email: "dispatch@masar.demo" },
  { id: "u-maint", email: "maintenance@masar.demo" },
  { id: "u-finance", email: "finance@masar.demo" },
  { id: "u-admin", email: "admin@masar.demo" },
] as const;
