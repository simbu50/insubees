"use client";

import { useTransition } from "react";
import { setTicketStatus } from "@/app/(dashboard)/support/actions";
import { toast } from "sonner";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;

export function StatusControl({
  ticketId,
  current,
}: {
  ticketId: string;
  current: string;
}) {
  const [pending, startTransition] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const status = e.target.value as (typeof STATUSES)[number];
    startTransition(async () => {
      const res = await setTicketStatus(ticketId, status);
      if (res.ok) toast.success(`Marked ${status}`);
      else toast.error(res.error ?? "Failed");
    });
  }

  return (
    <select
      defaultValue={current}
      onChange={onChange}
      disabled={pending}
      className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
