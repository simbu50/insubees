"use client";

import { useTransition } from "react";
import { setStatus } from "@/app/admin/creatives/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const NEXT: Record<string, { label: string; to: "draft" | "published" | "archived" }> = {
  draft: { label: "Publish", to: "published" },
  scheduled: { label: "Publish now", to: "published" },
  published: { label: "Unpublish", to: "draft" },
  archived: { label: "Restore", to: "draft" },
};

export function StatusToggle({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const next = NEXT[status] ?? NEXT.draft;

  function go(to: "draft" | "published" | "archived") {
    startTransition(async () => {
      const res = await setStatus(id, to);
      if (res?.ok) toast.success(`Status: ${to}`);
    });
  }

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        onClick={() => go(next.to)}
        disabled={pending}
        className="bg-brand-primary hover:bg-brand-primary/90"
      >
        {next.label}
      </Button>
      {status !== "archived" && (
        <Button size="sm" variant="outline" onClick={() => go("archived")} disabled={pending}>
          Archive
        </Button>
      )}
    </div>
  );
}
