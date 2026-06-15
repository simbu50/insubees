"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { ACTIVE_LANGUAGES } from "@/lib/constants";
import { setLocale } from "@/lib/i18n/actions";

export function LanguageSwitcher({ current }: { current: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const code = e.target.value;
    startTransition(async () => {
      await setLocale(code);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1 text-muted-foreground">
      <Languages className="h-4 w-4" />
      <select
        value={current}
        onChange={onChange}
        disabled={pending}
        aria-label="Language"
        className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
      >
        {ACTIVE_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.native}
          </option>
        ))}
      </select>
    </div>
  );
}
