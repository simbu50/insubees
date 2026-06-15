import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { CreativeEditor } from "@/components/editor/creative-editor";
import type { Creative } from "@/types/database";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: creative } = await supabase
    .from("creatives")
    .select("*")
    .eq("id", id)
    .single();

  if (!creative) notFound();

  return (
    <CreativeEditor creative={creative as Creative} profile={profile} />
  );
}
