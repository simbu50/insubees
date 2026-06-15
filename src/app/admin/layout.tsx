import { requireStaff } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ADMIN_NAV } from "@/lib/constants";
import { I18nProvider } from "@/lib/i18n/provider";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireStaff();
  const dict = getDictionary(profile.preferred_language);

  return (
    <I18nProvider locale={profile.preferred_language} dict={dict}>
      <div className="flex min-h-screen bg-brand-bg">
        <Sidebar items={ADMIN_NAV} badge="Admin" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar profile={profile} />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </I18nProvider>
  );
}
