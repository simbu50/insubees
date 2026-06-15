import { requireProfile } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { AGENT_NAV } from "@/lib/constants";
import { I18nProvider } from "@/lib/i18n/provider";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireProfile();
  const dict = getDictionary(profile.preferred_language);

  return (
    <I18nProvider locale={profile.preferred_language} dict={dict}>
      <div className="flex min-h-screen bg-brand-bg">
        <Sidebar items={AGENT_NAV} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar profile={profile} />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </I18nProvider>
  );
}
