// Supabase's pooler has two modes on the same host: transaction (6543) and
// session (5432). Transaction mode left queries stuck mid-protocol on
// Vercel functions (504 after 300 s), so we use session mode, which
// behaves like a normal Postgres connection.
export function sessionPooler(url: string) {
  return url.includes("pooler.supabase.com:6543") ? url.replace(":6543", ":5432") : url;
}
