import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { createPolicy } from "@/app/(dashboard)/crm/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import type { Policy } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PoliciesPage() {
  await requireProfile();
  const supabase = await createClient();

  const [{ data: policyData }, { data: customerData }] = await Promise.all([
    supabase.from("policies").select("*").order("renewal_date", { ascending: true }),
    supabase.from("customers").select("id, name").order("name"),
  ]);
  const policies = (policyData ?? []) as Policy[];
  const customers = (customerData ?? []) as { id: string; name: string }[];

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Add Policy</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await createPolicy(fd);
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label htmlFor="customer_id">Customer</Label>
              <select
                id="customer_id"
                name="customer_id"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">— none —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Field name="policy_number" label="Policy number" />
            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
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
            <Field name="insurer" label="Insurer" />
            <Field name="premium_inr" label="Premium (₹)" type="number" />
            <Field name="start_date" label="Start date" type="date" />
            <Field name="renewal_date" label="Renewal date" type="date" />
            <Button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/90">
              Save policy
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h1 className="mb-3 text-2xl font-bold">Policy Tracking ({policies.length})</h1>
        <Card>
          <div className="divide-y">
            {policies.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No policies tracked yet.
              </p>
            )}
            {policies.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">
                    {p.policy_number ?? "—"}{" "}
                    <span className="text-xs text-muted-foreground">
                      {p.insurer} · {p.category}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.premium_inr ? `Premium ${formatINR(p.premium_inr)}` : ""}
                    {p.renewal_date
                      ? ` · Renews ${new Date(p.renewal_date).toLocaleDateString("en-IN")}`
                      : ""}
                  </p>
                </div>
                <Badge variant={p.status === "active" ? "default" : "secondary"}>
                  {p.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
}: {
  name: string;
  label: string;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} />
    </div>
  );
}
