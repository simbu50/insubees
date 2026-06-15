import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { createCustomer } from "@/app/(dashboard)/crm/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false });
  const customers = data ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Add Customer</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await createCustomer(fd);
            }}
            className="space-y-3"
          >
            <Field name="name" label="Name" required />
            <Field name="mobile" label="Mobile" />
            <Field name="email" label="Email" type="email" />
            <Field name="dob" label="Date of birth" type="date" />
            <Field name="address" label="Address" />
            <Button type="submit" className="w-full bg-brand-primary hover:bg-brand-primary/90">
              Save customer
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h1 className="mb-3 text-2xl font-bold">Customer Database ({customers.length})</h1>
        <Card>
          <div className="divide-y">
            {customers.length === 0 && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No customers yet. Add one or convert a won lead.
              </p>
            )}
            {customers.map((c) => (
              <div key={c.id as string} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{c.name as string}</p>
                  <p className="text-xs text-muted-foreground">
                    {[c.mobile, c.email].filter(Boolean).join(" · ")}
                  </p>
                </div>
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
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required={required} />
    </div>
  );
}
