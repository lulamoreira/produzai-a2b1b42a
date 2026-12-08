import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";
import { ensureCampaignLocations } from "@/lib/ensureCampaignLocations";
import type { CampaignPiece, CampaignKit } from "@/hooks/useMultiClientData";

export interface KitLocationEditorProps {
  kit: CampaignKit;
  category: string | null;
  sub: string | null;
  pieces: CampaignPiece[];
  allPieces: CampaignPiece[];
  existingKits: CampaignKit[];
  focusLocation?: boolean;
  onLocalChange: (category: string | null, sub: string | null) => void;
  onUpdateKit: (k: { id: string; category?: string | null; sub_location?: string | null }) => Promise<unknown>;
  onUpdatePiece?: (p: { id: string; category?: string; sub_location?: string | null }) => Promise<unknown>;
}

const norm = (s: string | null | undefined) => (s ?? "").trim();

/** Edição de local/sublocal do kit, propagando às peças dele. */
export function KitLocationEditor({
  kit, category, sub, pieces, allPieces, existingKits, focusLocation, onLocalChange, onUpdateKit, onUpdatePiece,
}: KitLocationEditorProps) {
  const qc = useQueryClient();
  const campaignId = kit.campaign_id;
  const rootRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLInputElement>(null);
  const [catInput, setCatInput] = useState(category ?? "");
  const [subInput, setSubInput] = useState(sub ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => { setCatInput(category ?? ""); }, [category]);
  useEffect(() => { setSubInput(sub ?? ""); }, [sub]);

  useEffect(() => {
    if (!focusLocation) return;
    const id = window.setTimeout(() => {
      rootRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      catRef.current?.focus();
    }, 150);
    return () => window.clearTimeout(id);
  }, [focusLocation, kit.id]);

  const { data: registry } = useQuery({
    queryKey: ["campaign_piece_sub_locations", campaignId, "kit-editor"],
    enabled: !!campaignId,
    queryFn: async () => {
      const [locs, subs] = await Promise.all([
        supabasePaginate<{ id: string; name: string }>((from, to) =>
          supabase.from("campaign_piece_locations").select("id, name", { count: "exact" })
            .eq("campaign_id", campaignId).order("id").range(from, to)),
        supabasePaginate<{ id: string; location_id: string; name: string }>((from, to) =>
          supabase.from("campaign_piece_sub_locations").select("id, location_id, name", { count: "exact" })
            .eq("campaign_id", campaignId).order("id").range(from, to)),
      ]);
      return { locs, subs };
    },
  });

  const locationSuggestions = useMemo(() => {
    const set = new Set<string>();
    registry?.locs.forEach((l) => norm(l.name) && set.add(norm(l.name)));
    allPieces.filter((p) => p.campaign_id === campaignId).forEach((p) => norm(p.category) && set.add(norm(p.category)));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [registry, allPieces, campaignId]);

  const subSuggestions = useMemo(() => {
    const cat = norm(catInput).toUpperCase();
    if (!cat) return [];
    const set = new Set<string>();
    const locIds = new Set((registry?.locs ?? []).filter((l) => norm(l.name).toUpperCase() === cat).map((l) => l.id));
    registry?.subs.forEach((s) => locIds.has(s.location_id) && norm(s.name) && set.add(norm(s.name)));
    allPieces.forEach((p) => p.campaign_id === campaignId && norm(p.category).toUpperCase() === cat && norm(p.sub_location) && set.add(norm(p.sub_location)));
    existingKits.forEach((k) => k.campaign_id === campaignId && norm(k.category).toUpperCase() === cat && norm(k.sub_location) && set.add(norm(k.sub_location)));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [catInput, registry, allPieces, existingKits, campaignId]);

  const save = async (nextCat: string | null, nextSub: string | null, message: string) => {
    if (nextCat === (category ?? null) && nextSub === (sub ?? null)) return;
    setSaving(true);
    onLocalChange(nextCat, nextSub);
    try {
      await onUpdateKit({ id: kit.id, category: nextCat, sub_location: nextSub });
      if (onUpdatePiece) {
        for (const p of pieces) {
          await onUpdatePiece({ id: p.id, category: nextCat || p.category, sub_location: nextSub });
        }
      }
      if (nextSub || nextCat) {
        await ensureCampaignLocations(campaignId);
        qc.invalidateQueries({ queryKey: ["campaign_piece_locations"] });
        qc.invalidateQueries({ queryKey: ["campaign_piece_sub_locations"] });
      }
      toast.success(message);
    } catch (err) {
      console.error("Falha ao salvar localização do kit:", err);
      toast.error("Não foi possível salvar a localização do kit");
      onLocalChange(category, sub);
    } finally {
      setSaving(false);
    }
  };

  const commitCategory = () => {
    const v = norm(catInput).toUpperCase() || null;
    if (v === (category ?? null)) { setCatInput(category ?? ""); return; }
    // Trocar o local limpa o sublocal (mesmo comportamento anterior)
    void save(v, null, "Local do kit atualizado");
  };
  const commitSub = (raw: string) => {
    const v = norm(raw) || null;
    void save(category ?? null, v, "Sublocal do kit atualizado");
  };

  const listId = `kit-loc-${kit.id}`;
  const subListId = `kit-subloc-${kit.id}`;
  return (
    <div ref={rootRef} className="space-y-2 p-3 rounded-lg border border-border bg-muted/20">
      <label className="text-xs font-medium text-foreground" htmlFor={`${listId}-input`}>Localização do kit</label>
      <p className="text-[10px] text-muted-foreground">Alterar aqui atualiza também as peças do kit.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <span className="text-[10px] text-muted-foreground">Local</span>
          <Input
            id={`${listId}-input`}
            ref={catRef}
            list={listId}
            value={catInput}
            disabled={saving}
            placeholder="Local"
            className="h-8 text-xs"
            onChange={(e) => setCatInput(e.target.value)}
            onBlur={commitCategory}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
          />
          <datalist id={listId}>{locationSuggestions.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        {norm(category) && (
          <div className="space-y-1">
            <span className="text-[10px] text-muted-foreground">Sublocal</span>
            <div className="flex gap-1">
              <Input
                aria-label="Sublocal"
                list={subListId}
                value={subInput}
                disabled={saving}
                placeholder="Sem sublocal"
                className="h-8 text-xs"
                onChange={(e) => setSubInput(e.target.value)}
                onBlur={(e) => commitSub(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
              />
              <Button
                type="button" variant="outline" size="sm" className="h-8 text-[11px] shrink-0"
                disabled={saving || !sub}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { setSubInput(""); commitSub(""); }}
              >
                Sem sublocal
              </Button>
            </div>
            <datalist id={subListId}>{subSuggestions.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
        )}
      </div>
    </div>
  );
}
