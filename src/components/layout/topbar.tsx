import Link from "next/link";
import { LogOut, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/(auth)/login/actions";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import type { Profile } from "@/types/database";

export function Topbar({ profile }: { profile: Profile }) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-6">
      <div className="text-sm text-muted-foreground">
        {profile.company_name ?? "Complete your profile"}
      </div>
      <div className="flex items-center gap-3">
        <LanguageSwitcher current={profile.preferred_language} />
        <Link
          href="/profile"
          className="flex items-center gap-2 text-sm font-medium hover:text-brand-primary"
        >
          <UserCircle className="h-5 w-5" />
          {profile.full_name ?? profile.mobile ?? "Agent"}
        </Link>
        <form
          action={async () => {
            "use server";
            await signOut();
          }}
        >
          <Button variant="ghost" size="icon" type="submit" title="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
