"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Icons from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useI18n } from "@/lib/i18n/provider";

type NavItem = { href: string; label: string; icon: string };

export function Sidebar({
  items,
  badge,
}: {
  items: readonly NavItem[];
  /** Optional chip shown next to the logo (e.g. "Admin"). */
  badge?: string;
}) {
  const pathname = usePathname();
  const { dict } = useI18n();

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card md:block">
      <div className="flex h-16 items-center gap-2 border-b px-5">
        <BrandLogo className="h-8 w-auto" />
        {badge && (
          <span className="rounded bg-brand-secondary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-secondary">
            {badge}
          </span>
        )}
      </div>
      <nav className="space-y-1 p-3">
        {items.map((item) => {
          const Icon =
            (Icons[item.icon as keyof typeof Icons] as React.ElementType) ??
            Icons.Circle;
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-primary/10 text-brand-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {dict.nav[item.href] ?? item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
