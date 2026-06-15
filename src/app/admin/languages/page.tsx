import { requireStaff } from "@/lib/auth";
import { LANGUAGES } from "@/lib/constants";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminLanguagesPage() {
  await requireStaff();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Language Management</h1>
      <p className="text-sm text-muted-foreground">
        Currently live: <span className="font-medium">English, Hindi, Tamil</span>.
        The rest are queued — translate them in{" "}
        <span className="font-medium">src/lib/i18n/dictionaries.ts</span> and flip
        their <span className="font-medium">active</span> flag to enable.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {LANGUAGES.map((l) => (
          <Card key={l.code} className={l.active ? "" : "opacity-60"}>
            <CardContent className="p-4">
              <div className="text-lg font-semibold">{l.native}</div>
              <div className="text-xs text-muted-foreground">{l.name}</div>
              <Badge
                variant={l.active ? "default" : "outline"}
                className="mt-2"
              >
                {l.active ? "Active" : "Coming soon"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
