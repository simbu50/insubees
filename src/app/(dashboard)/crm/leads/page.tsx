import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { createLead } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { LeadRow } from "@/components/crm/lead-row";
import type { Lead } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });
  const leads = (data ?? []) as Lead[];

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Add Lead</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await createLead(fd);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mobile">Mobile</Label>
              <Input id="mobile" name="mobile" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="category">Interested in</Label>
              <select
                id="category"
                name="category"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="next_follow_up">Follow-up date</Label>
              <Input id="next_follow_up" name="next_follow_up" type="date" />
            </div>
            <Button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/90">
              Save lead
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Leads ({leads.length})</h2>
        <Card>
          <div className="divide-y">
            {leads.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No leads yet. Add your first one.
              </p>
            )}
            {leads.map((lead) => (
              <LeadRow key={lead.id} lead={lead} />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
