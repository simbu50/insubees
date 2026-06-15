import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-brand-bg p-4 text-center">
      <h1 className="text-5xl font-bold text-brand-primary">404</h1>
      <p className="text-muted-foreground">This page could not be found.</p>
      <Button asChild className="bg-brand-primary hover:bg-brand-primary/90">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
