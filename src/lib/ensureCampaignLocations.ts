import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";

/** Normaliza para comparação de sublocal (sem forçar caixa na gravação). */
const subKey = (locationId: string, name: string) => `${locationId}::${name.trim().toLowerCase()}`;

/**
 * Garante que todo local (campaign_pieces.category) e todo par
 * (local, sublocal) usado pelas peças da campanha exista em
 * campaign_piece_locations / campaign_piece_sub_locations.
 * - Só insere o que falta (idempotente, não duplica).
 * - Nunca apaga nem renomeia nada.
 * - Leituras paginadas com count exato e ordem estável.
 */
export async function ensureCampaignLocations(campaignId: string): Promise<void> {
  if (!campaignId) return;

  try {
    const pieces = await supabasePaginate<{ id: string; category: string | null; sub_location: string | null }>((from, to) =>
      supabase
        .from("campaign_pieces")
        .select("id, category, sub_location", { count: "exact" })
        .eq("campaign_id", campaignId)
        .eq("is_deleted", false)
        .order("id")
        .range(from, to),
    );

    const cats = [...new Set(pieces.map((p) => (p.category || "").trim()).filter((c) => c.length > 0))];
    if (cats.length === 0) return;

    const loadLocations = () =>
      supabasePaginate<{ id: string; name: string }>((from, to) =>
        supabase
          .from("campaign_piece_locations")
          .select("id, name", { count: "exact" })
          .eq("campaign_id", campaignId)
          .order("id")
          .range(from, to),
      );

    let locations = await loadLocations();
    const have = new Set(locations.map((l) => (l.name || "").trim()));
    const toAdd = cats.filter((c) => !have.has(c)).map((c) => ({ campaign_id: campaignId, name: c }));
    if (toAdd.length > 0) {
      const { error } = await supabase.from("campaign_piece_locations").insert(toAdd);
      if (error) {
        console.error("ensureCampaignLocations: falha ao inserir localizações", error);
        return;
      }
      locations = await loadLocations();
    }

    // Sublocais
    const locIdByName = new Map<string, string>();
    for (const l of locations) {
      const n = (l.name || "").trim();
      if (n && !locIdByName.has(n)) locIdByName.set(n, l.id);
    }

    const subs = await supabasePaginate<{ id: string; location_id: string; name: string }>((from, to) =>
      supabase
        .from("campaign_piece_sub_locations")
        .select("id, location_id, name", { count: "exact" })
        .eq("campaign_id", campaignId)
        .order("id")
        .range(from, to),
    );
    const haveSub = new Set(subs.map((s) => subKey(s.location_id, s.name || "")));

    const subsToAdd: { campaign_id: string; location_id: string; name: string }[] = [];
    for (const p of pieces) {
      const cat = (p.category || "").trim();
      const sub = (p.sub_location || "").trim();
      if (!cat || !sub) continue;
      const locId = locIdByName.get(cat);
      if (!locId) continue;
      const k = subKey(locId, sub);
      if (haveSub.has(k)) continue;
      haveSub.add(k);
      subsToAdd.push({ campaign_id: campaignId, location_id: locId, name: sub });
    }
    if (subsToAdd.length > 0) {
      const { error } = await supabase.from("campaign_piece_sub_locations").insert(subsToAdd);
      if (error) console.error("ensureCampaignLocations: falha ao inserir sublocais", error);
    }
  } catch (err) {
    console.error("ensureCampaignLocations: falha", err);
  }
}
