import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TicketThread } from "@/components/support/ticket-thread";
import { ReplyForm } from "@/components/support/reply-form";
import { StatusControl } from "@/components/support/status-control";

export const dynamic = "force-dynamic";

export default async function AdminTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const staff = await requireStaff();
  const admin = createAdminClient();

  const { data: ticket } = await admin
    .from("support_tickets")
    .select("*, profiles(full_name, mobile)")
    .eq("id", id)
    .single();
  if (!ticket) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/admin/tickets" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to tickets
      </Link>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">{ticket.subject as string}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {(ticket as any).profiles?.full_name ?? (ticket as any).profiles?.mobile}
            </p>
          </div>
          <StatusControl ticketId={id} current={ticket.status as string} />
        </CardHeader>
        <div className="border-t">
          <TicketThread ticketId={id} currentUserId={staff.id} />
        </div>
        <div className="border-t">
          <ReplyForm ticketId={id} />
        </div>
      </Card>
    </div>
  );
}
