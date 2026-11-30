import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";

/**
 * Suggests each store's preferred installation period from the client's
 * other campaigns: for every store, the most recent campaign (by created_at)
 * where the period was informed wins. Read-only.
 */
export function useScheduleInheritance(clientId: string, currentCampaignId: string) {
  return useQuery({
    queryKey: ["schedule-inheritance", clientId, currentCampaignId],
    queryFn: async () => {
      if (!clientId || !currentCampaignId) return null;

      const { data: campaigns, error: campaignError } = await supabase
        .from("campaigns")
        .select("id, name, created_at")
        .eq("client_id", clientId)
        .neq("id", currentCampaignId)
        .order("created_at", { ascending: false });
      if (campaignError) throw campaignError;
      if (!campaigns || campaigns.length === 0) return null;

      const rank = new Map<string, number>(campaigns.map((c, i) => [c.id, i]));
      const rows = await supabasePaginate<{ id: string; store_id: string; campaign_id: string; installation_preference: string | null }>((from, to) =>
        supabase
          .from("campaign_schedules")
          .select("id, store_id, campaign_id, installation_preference", { count: "exact" })
          .in("campaign_id", campaigns.map((c) => c.id))
          .not("installation_preference", "is", null)
          .neq("installation_preference", "not_informed")
          .order("id")
          .range(from, to) as any,
      );

      const best: Record<string, { pref: string; rank: number }> = {};
      for (const r of rows) {
        const rk = rank.get(r.campaign_id) ?? Infinity;
        if (!r.installation_preference) continue;
        if (!best[r.store_id] || rk < best[r.store_id].rank) best[r.store_id] = { pref: r.installation_preference, rank: rk };
      }
      const preferencesMap: Record<string, string> = {};
      for (const [storeId, v] of Object.entries(best)) preferencesMap[storeId] = v.pref;

      return {
        previousCampaign: { id: campaigns[0].id, name: campaigns[0].name },
        preferencesMap,
        hasPreferences: Object.keys(preferencesMap).length > 0,
      };
    },
    enabled: !!clientId && !!currentCampaignId,
    staleTime: 1000 * 60 * 5,
  });
}
