"use client";

import { useTransition, useState } from "react";
import { Check } from "lucide-react";
import { toggleReminder } from "@/app/(dashboard)/crm/actions";
import { cn } from "@/lib/utils";

export function ReminderItem({
  id,
  title,
  dueAt,
  done,
}: {
  id: string;
  title: string;
  dueAt: string;
  done: boolean;
}) {
  const [isDone, setIsDone] = useState(done);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !isDone;
    setIsDone(next);
    startTransition(async () => {
      const res = await toggleReminder(id, next);
      if (!res.ok) setIsDone(!next);
    });
  }

  return (
    <div className="flex items-center gap-3 p-4">
      <button
        onClick={toggle}
        disabled={pending}
        className={cn(
          "flex h-5 w-5 items-center justify-center rounded border",
          isDone ? "border-brand-secondary bg-brand-secondary text-white" : "border-input",
        )}
        aria-label="Toggle done"
      >
        {isDone && <Check className="h-3.5 w-3.5" />}
      </button>
      <div className={cn(isDone && "opacity-50 line-through")}>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">
          Due {new Date(dueAt).toLocaleDateString("en-IN")}
        </p>
      </div>
    </div>
  );
}
