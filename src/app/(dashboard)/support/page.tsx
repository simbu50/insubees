import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { createTicket } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const VARIANT: Record<string, "default" | "secondary" | "accent" | "outline"> = {
  open: "accent",
  pending: "secondary",
  resolved: "default",
  closed: "outline",
};

export default async function SupportPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false });
  const tickets = (data ?? []) as Array<Record<string, any>>;

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>New Support Ticket</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await createTicket(fd);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" name="subject" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                name="priority"
                defaultValue="normal"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="message">Message</Label>
              <textarea
                id="message"
                name="message"
                required
                rows={4}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/90">
              Submit ticket
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h1 className="mb-3 text-2xl font-bold">Your Tickets</h1>
        <Card>
          <div className="divide-y">
            {tickets.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No tickets yet.
              </p>
            )}
            {tickets.map((t) => (
              <Link
                key={t.id}
                href={`/support/${t.id}`}
                className="flex items-center justify-between p-4 hover:bg-muted"
              >
                <div>
                  <p className="font-medium">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(t.created_at).toLocaleDateString("en-IN")} · {t.priority}
                  </p>
                </div>
                <Badge variant={VARIANT[t.status] ?? "outline"}>{t.status}</Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
