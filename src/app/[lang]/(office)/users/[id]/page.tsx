import { redirect } from "next/navigation";
import { getLocale } from "@/i18n/dictionary";

// A user's details open as a sheet on the Users list now; old links land there.
export default async function UserPage({ params }: PageProps<"/[lang]/users/[id]">) {
  const [locale, { id }] = await Promise.all([getLocale(), params]);
  redirect(`/${locale}/users?user=${encodeURIComponent(id)}`);
}
