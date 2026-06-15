"use client";

import { useRef, useTransition } from "react";
import { replyToTicket } from "@/app/(dashboard)/support/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await replyToTicket(fd);
      if (res.ok) formRef.current?.reset();
      else toast.error(res.error ?? "Failed to send");
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex gap-2 p-4">
      <input type="hidden" name="ticket_id" value={ticketId} />
      <Input name="body" placeholder="Type your reply…" required />
      <Button type="submit" disabled={pending} className="bg-brand-primary hover:bg-brand-primary/90">
        {pending ? "…" : "Send"}
      </Button>
    </form>
  );
}
