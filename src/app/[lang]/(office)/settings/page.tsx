import { redirect } from "next/navigation";
import { getLocale } from "@/i18n/dictionary";

// Settings opens on the first Account page.
export default async function SettingsPage() {
  redirect(`/${await getLocale()}/settings/profile`);
}
