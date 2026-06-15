import { requireProfile } from "@/lib/auth";
import { ACTIVE_LANGUAGES } from "@/lib/constants";
import { updateProfile } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PushToggle } from "@/components/profile/push-toggle";

export default async function ProfilePage() {
  const profile = await requireProfile();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile & Branding</CardTitle>
          <p className="text-sm text-muted-foreground">
            These details are automatically added to every creative you export.
          </p>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd: FormData) => {
              "use server";
              await updateProfile(fd);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="full_name" label="Agent name" defaultValue={profile.full_name} required />
              <Field name="company_name" label="Company name" defaultValue={profile.company_name} required />
              <Field name="mobile" label="Mobile number" defaultValue={profile.mobile} required />
              <Field name="email" label="Email" type="email" defaultValue={profile.email} />
              <Field name="website" label="Website" defaultValue={profile.website} />
              <div className="space-y-1">
                <Label htmlFor="preferred_language">Language</Label>
                <select
                  id="preferred_language"
                  name="preferred_language"
                  defaultValue={profile.preferred_language}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {ACTIVE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.native})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="logo">Company logo</Label>
              <Input id="logo" name="logo" type="file" accept="image/*" />
              {profile.logo_url && (
                <p className="text-xs text-muted-foreground">
                  Current logo uploaded. Choose a new file to replace it.
                </p>
              )}
            </div>

            <Button type="submit" className="bg-brand-primary hover:bg-brand-primary/90">
              Save profile
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <p className="text-sm text-muted-foreground">
            Get push alerts for new creatives, renewals and broadcasts.
          </p>
        </CardHeader>
        <CardContent>
          <PushToggle />
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  name,
  label,
  defaultValue,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} />
    </div>
  );
}
