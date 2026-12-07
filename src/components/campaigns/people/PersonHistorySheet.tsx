import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchAllExact, fmtDateTime, moduleLabel, type PersonRow } from "@/lib/campaignPeople";

export interface PersonHistorySheetProps { campaignId: string; person: PersonRow | null; onClose: () => void }
interface Entry { id: string; created_at: string; module: string; text: string }

export function PersonHistorySheet({ campaignId, person, onClose }: PersonHistorySheetProps) {
  const userId = person?.user_id;
  const q = useQuery({
    queryKey: ["campaign_person_history", campaignId, userId],
    enabled: !!userId,
    queryFn: async (): Promise<Entry[]> => {
      const [a, b] = await Promise.all([
        fetchAllExact<{ id: string; created_at: string; action: string; description: string | null }>((f, t) =>
          supabase.from("campaign_activity_log").select("id, created_at, action, description", { count: "exact" })
            .eq("campaign_id", campaignId).eq("user_id", userId!).order("created_at", { ascending: false }).order("id").range(f, t) as never),
        fetchAllExact<{ id: string; created_at: string; module: string; action: string; details: string | null }>((f, t) =>
          supabase.from("activity_logs").select("id, created_at, module, action, details", { count: "exact" })
            .eq("campaign_id", campaignId).eq("user_id", userId!).order("created_at", { ascending: false }).order("id").range(f, t) as never),
      ]);
      return [
        ...a.map((r) => ({ id: r.id, created_at: r.created_at, module: r.action, text: r.description ?? "" })),
        ...b.map((r) => ({ id: r.id, created_at: r.created_at, module: r.module, text: [r.action, r.details].filter(Boolean).join(" — ") })),
      ].sort((x, y) => y.created_at.localeCompare(x.created_at) || x.id.localeCompare(y.id));
    },
  });
  return (
    <Sheet open={!!person} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader><SheetTitle>{person?.display_name || "Pessoa"} — histórico nesta campanha</SheetTitle></SheetHeader>
        <div className="mt-4 space-y-2">
          {q.isLoading && <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" aria-label="Carregando" />}
          {q.error && <p className="text-sm text-destructive">{(q.error as Error).message}</p>}
          {q.data?.length === 0 && <p className="text-sm text-muted-foreground">Nada registrado</p>}
          {q.data?.map((e) => (
            <div key={e.id} className="rounded-md border border-border p-2 text-sm">
              <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>{moduleLabel(e.module)}</span><span>{fmtDateTime(e.created_at)}</span></div>
              {e.text && <div className="text-foreground">{e.text}</div>}
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
