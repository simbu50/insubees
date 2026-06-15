"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function BroadcastForm() {
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const res = await fetch("/api/notifications/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fd.get("title"),
          body: fd.get("body"),
          audience: fd.get("audience"),
        }),
      });
      const json = await res.json();
      if (res.ok)
        toast.success(`Sent to ${json.recipients} devices (${json.sent} ok)`);
      else toast.error(json.error ?? "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="body">Message</Label>
        <Input id="body" name="body" required />
      </div>
      <div className="space-y-1">
        <Label htmlFor="audience">Audience</Label>
        <select
          id="audience"
          name="audience"
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="all">All agents</option>
          <option value="trial">Trial users</option>
          <option value="active">Active subscribers</option>
        </select>
      </div>
      <Button
        type="submit"
        disabled={busy}
        className="bg-brand-primary hover:bg-brand-primary/90"
      >
        {busy ? "Sending…" : "Send broadcast"}
      </Button>
    </form>
  );
}
