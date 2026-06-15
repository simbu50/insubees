import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { formatINR } from "@/lib/utils";
import { Check } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  await requireProfile();
  const supabase = await createClient();

  const [{ data: plans }, { data: sub }] = await Promise.all([
    supabase.from("plans").select("*").eq("is_active", true).order("price_inr"),
    supabase
      .from("subscriptions")
      .select("*, plans(name)")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Subscription</h1>
        {sub && (
          <p className="text-muted-foreground">
            Current plan:{" "}
            <Badge variant={sub.status === "active" ? "default" : "secondary"}>
              {sub.status}
            </Badge>
            {sub.current_period_end && (
              <>
                {" "}
                · renews{" "}
                {new Date(sub.current_period_end).toLocaleDateString("en-IN")}
              </>
            )}
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {(plans ?? []).map((plan) => {
          const features = (plan.features ?? {}) as Record<string, unknown>;
          const isFree = plan.price_inr === 0;
          return (
            <Card key={plan.id} className="flex flex-col">
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <div className="text-2xl font-bold">
                  {isFree ? "Free" : formatINR(plan.price_inr)}
                  {!isFree && (
                    <span className="text-sm font-normal text-muted-foreground">
                      /{plan.interval}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <ul className="space-y-1 text-sm">
                  {features.crm ? <Feat text="Agent CRM" /> : null}
                  {features.watermark === false ? (
                    <Feat text="No watermark" />
                  ) : (
                    <Feat text="Watermarked downloads" />
                  )}
                  {features.priority_support ? (
                    <Feat text="Priority support" />
                  ) : null}
                  <Feat
                    text={
                      features.downloads_per_month === -1
                        ? "Unlimited downloads"
                        : `${features.downloads_per_month ?? 0} downloads/mo`
                    }
                  />
                </ul>
                {isFree ? (
                  <Badge variant="outline" className="justify-center py-2">
                    Included on signup
                  </Badge>
                ) : (
                  <CheckoutButton
                    planId={plan.id}
                    planName={plan.name}
                    label={`Subscribe — ${formatINR(plan.price_inr)}`}
                  />
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Feat({ text }: { text: string }) {
  return (
    <li className="flex items-center gap-2">
      <Check className="h-4 w-4 text-brand-secondary" /> {text}
    </li>
  );
}
