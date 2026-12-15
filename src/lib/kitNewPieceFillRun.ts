import { supabase } from "@/integrations/supabase/client";
import { supabasePaginate } from "@/lib/supabasePaginate";
import { planKitNewPieceFill } from "@/lib/kitNewPieceFill";
import type { MatrixImportQuantity, MatrixKitLink } from "@/lib/matrixImportPrefill";

const CHUNK = 500;

/**
 * Depois de incluir uma peça num kit, grava nela a quantidade que o kit já
 * tinha em cada loja (rateio oficial e cópias de negociação por fornecedor),
 * para o kit não aparecer zerado. Só aumenta quantidades; nunca apaga.
 * Devolve o número de lojas preenchidas no rateio oficial.
 */
export async function fillNewKitPieceQuantities(params: {
  kitId: string;
  pieceId: string;
  qtyPerKit: number;
}): Promise<number> {
  const { kitId, pieceId, qtyPerKit } = params;

  const { data: kit, error: kitErr } = await supabase
    .from("campaign_kits")
    .select("campaign_id")
    .eq("id", kitId)
    .maybeSingle();
  if (kitErr) throw kitErr;
  if (!kit?.campaign_id) return 0;
  const campaignId = kit.campaign_id as string;

  const { data: linkRows, error: linkErr } = await supabase
    .from("campaign_kit_pieces")
    .select("kit_id, piece_id, quantity")
    .eq("kit_id", kitId)
    .order("id");
  if (linkErr) throw linkErr;
  const links: MatrixKitLink[] = (linkRows ?? []).map((l) => ({
    kit_id: l.kit_id,
    piece_id: l.piece_id,
    quantity: Number(l.quantity) || 1,
  }));
  if (!links.some((l) => l.piece_id !== pieceId)) return 0;

  // A peça também pertence a outro kit ativo?
  const { data: otherLinks, error: otherErr } = await supabase
    .from("campaign_kit_pieces")
    .select("kit_id")
    .eq("piece_id", pieceId)
    .neq("kit_id", kitId);
  if (otherErr) throw otherErr;
  let pieceIsShared = false;
  const otherKitIds = Array.from(new Set((otherLinks ?? []).map((l) => l.kit_id)));
  if (otherKitIds.length > 0) {
    const { data: activeKits, error: activeErr } = await supabase
      .from("campaign_kits")
      .select("id")
      .in("id", otherKitIds)
      .eq("is_deleted", false)
      .limit(1);
    if (activeErr) throw activeErr;
    pieceIsShared = (activeKits?.length ?? 0) > 0;
  }

  const pieceIds = Array.from(new Set([...links.map((l) => l.piece_id), pieceId]));

  // Rateio oficial
  const official = await supabasePaginate<MatrixImportQuantity & { id: string }>((from, to) =>
    supabase
      .from("campaign_store_pieces")
      .select("id, store_id, piece_id, quantity", { count: "exact" })
      .eq("campaign_id", campaignId)
      .in("piece_id", pieceIds)
      .order("id")
      .range(from, to) as never,
  );
  const changes = planKitNewPieceFill({ kitId, pieceId, qtyPerKit, links, quantities: official, pieceIsShared });
  for (let i = 0; i < changes.length; i += CHUNK) {
    const part = changes.slice(i, i + CHUNK).map((c) => ({
      campaign_id: campaignId,
      store_id: c.storeId,
      piece_id: c.pieceId,
      quantity: c.quantity,
    }));
    const { error } = await supabase
      .from("campaign_store_pieces")
      .upsert(part, { onConflict: "campaign_id,store_id,piece_id" });
    if (error) throw error;
  }

  // Cópias de negociação (uma por fornecedor)
  const negotiation = await supabasePaginate<MatrixImportQuantity & { id: string; supplier_id: string }>((from, to) =>
    supabase
      .from("budget_negotiation_store_pieces")
      .select("id, supplier_id, store_id, piece_id, quantity", { count: "exact" })
      .eq("campaign_id", campaignId)
      .in("piece_id", pieceIds)
      .order("id")
      .range(from, to) as never,
  );
  const bySupplier = new Map<string, MatrixImportQuantity[]>();
  for (const row of negotiation) {
    const list = bySupplier.get(row.supplier_id) ?? [];
    list.push({ store_id: row.store_id, piece_id: row.piece_id, quantity: Number(row.quantity) || 0 });
    bySupplier.set(row.supplier_id, list);
  }
  for (const [supplierId, quantities] of bySupplier) {
    const negChanges = planKitNewPieceFill({ kitId, pieceId, qtyPerKit, links, quantities, pieceIsShared });
    for (let i = 0; i < negChanges.length; i += CHUNK) {
      const part = negChanges.slice(i, i + CHUNK).map((c) => ({
        supplier_id: supplierId,
        campaign_id: campaignId,
        store_id: c.storeId,
        piece_id: c.pieceId,
        quantity: c.quantity,
      }));
      const { error } = await supabase
        .from("budget_negotiation_store_pieces")
        .upsert(part, { onConflict: "supplier_id,store_id,piece_id" });
      if (error) throw error;
    }
  }

  return changes.length;
}
