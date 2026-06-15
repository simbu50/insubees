"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * Enables browser push notifications: requests permission, registers the FCM
 * token, and persists it to the agent's profile. No-op if the browser lacks
 * support or Firebase env vars aren't configured.
 */
export function PushToggle() {
  const [state, setState] = useState<"idle" | "working" | "enabled">("idle");

  async function enable() {
    setState("working");
    try {
      const { registerForPush } = await import("@/lib/firebase/client");
      const token = await registerForPush();
      if (token) {
        setState("enabled");
        toast.success("Notifications enabled on this device");
      } else {
        setState("idle");
        toast.error("Permission denied or notifications unavailable");
      }
    } catch {
      setState("idle");
      toast.error("Push not configured. Add Firebase env vars to enable.");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={enable}
      disabled={state !== "idle"}
    >
      <Bell className="h-4 w-4" />
      {state === "enabled"
        ? "Notifications enabled"
        : state === "working"
          ? "Enabling…"
          : "Enable notifications"}
    </Button>
  );
}
