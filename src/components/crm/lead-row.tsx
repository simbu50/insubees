"use client";

import { useTransition } from "react";
import { UserPlus } from "lucide-react";
import { updateLeadStatus, convertLeadToCustomer } from "@/app/(dashboard)/crm/actions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { Lead } from "@/types/database";

const STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;

export function LeadRow({ lead }: { lead: Lead }) {
  const [pending, startTransition] = useTransition();

  function onStatus(e: React.ChangeEvent<HTMLSelectElement>) {
    const status = e.target.value;
    startTransition(async () => {
      const res = await updateLeadStatus(lead.id, status);
      if (!res.ok) toast.error(res.error ?? "Failed");
    });
  }

  function onConvert() {
    startTransition(async () => {
      const res = await convertLeadToCustomer(lead.id);
      if (res.ok) toast.success(`${lead.name} added to customers`);
      else toast.error(res.error ?? "Failed");
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate font-medium">{lead.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[lead.mobile, lead.email, lead.category].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <select
          defaultValue={lead.status}
          onChange={onStatus}
          disabled={pending}
          className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          variant="outline"
          onClick={onConvert}
          disabled={pending}
          title="Convert to customer"
        >
          <UserPlus className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
