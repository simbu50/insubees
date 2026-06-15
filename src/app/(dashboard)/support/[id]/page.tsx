import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TicketThread } from "@/components/support/ticket-thread";
import { ReplyForm } from "@/components/support/reply-form";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: ticket } = await supabase
    .from("support_tickets")
    .select("*")
    .eq("id", id)
    .single();
  if (!ticket) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/support" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to tickets
      </Link>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">{ticket.subject as string}</CardTitle>
          <Badge>{ticket.status as string}</Badge>
        </CardHeader>
        <div className="border-t">
          <TicketThread ticketId={id} currentUserId={profile.id} />
        </div>
        {ticket.status !== "closed" && (
          <div className="border-t">
            <ReplyForm ticketId={id} />
          </div>
        )}
      </Card>
    </div>
  );
}
