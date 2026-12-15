import type { CampaignKit, CampaignKitPiece, CampaignPiece } from "@/hooks/useMultiClientData";

export const KIT_EXPANDED_STORAGE_PREFIX = "pieces_kit_expanded:";

export function kitExpandedStorageKey(campaignId: string): string {
  return `${KIT_EXPANDED_STORAGE_PREFIX}${campaignId}`;
}

export function loadExpandedKitIds(campaignId: string): Set<string> {
  if (!campaignId || typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(kitExpandedStorageKey(campaignId));
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === "string" && v.length > 0));
  } catch {
    return new Set();
  }
}

export function saveExpandedKitIds(campaignId: string, ids: Iterable<string>): void {
  if (!campaignId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kitExpandedStorageKey(campaignId), JSON.stringify(Array.from(ids)));
  } catch {
    // Storage quota or private-mode error — ignore safely.
  }
}

export function kitChildRowId(kitId: string, pieceId: string): string {
  return `kitchild-${kitId}-${pieceId}`;
}

export interface KitChildItem {
  piece: CampaignPiece;
  quantity: number;
  kitPieceId: string;
  displayOrder: number;
}

/**
 * Returns the pieces of a kit ordered by kit_pieces.display_order,
 * falling back to piece.code (ascending) when display_order is equal or absent.
 */
export function orderedKitChildren(
  kitId: string,
  kitPieces: CampaignKitPiece[],
  allPieces: CampaignPiece[],
): KitChildItem[] {
  const pieceById = new Map<string, CampaignPiece>();
  for (const p of allPieces) pieceById.set(p.id, p);

  const items: KitChildItem[] = [];
  const seenPieceIds = new Set<string>();

  for (const kp of kitPieces) {
    if (kp.kit_id !== kitId) continue;
    const piece = pieceById.get(kp.piece_id);
    if (!piece || seenPieceIds.has(piece.id)) continue;
    seenPieceIds.add(piece.id);
    items.push({
      piece,
      quantity: Number(kp.quantity) || 1,
      kitPieceId: kp.id,
      displayOrder: typeof kp.display_order === "number" ? kp.display_order : 0,
    });
  }

  items.sort(
    (a, b) =>
      a.displayOrder - b.displayOrder ||
      Number(a.piece.code ?? 0) - Number(b.piece.code ?? 0) ||
      a.kitPieceId.localeCompare(b.kitPieceId),
  );

  return items;
}

export type SearchableItem = {
  name?: string | null;
  code?: number | null;
  category?: string | null;
};

export interface KitSearchFilterResult {
  kits: CampaignKit[];
  autoExpandedKitIds: Set<string>;
  /**
   * When a kit only matched because of child piece(s) (the kit itself did not match),
   * maps kitId -> set of matching child piece IDs so those pieces are shown directly.
   */
  onlyMatchedPieceIdsByKit: Map<string, Set<string>>;
}

/**
 * Filters kits for the table when showKitPieces is OFF.
 * Includes a kit if the kit itself matches OR any of its child pieces matches;
 * marks kits with matching child pieces as auto-expanded during search.
 */
export function filterKitsForPiecesSearch(
  kits: CampaignKit[],
  kitPieces: CampaignKitPiece[],
  allPieces: CampaignPiece[],
  searchTerm: string,
  matchesSearch: (item: SearchableItem) => boolean,
): KitSearchFilterResult {
  const trimmed = searchTerm.trim();
  if (!trimmed) {
    return {
      kits,
      autoExpandedKitIds: new Set(),
      onlyMatchedPieceIdsByKit: new Map(),
    };
  }

  const pieceById = new Map<string, CampaignPiece>();
  for (const p of allPieces) pieceById.set(p.id, p);

  const matchedPiecesByKit = new Map<string, Set<string>>();
  for (const kp of kitPieces) {
    const piece = pieceById.get(kp.piece_id);
    if (!piece) continue;
    if (matchesSearch(piece)) {
      let set = matchedPiecesByKit.get(kp.kit_id);
      if (!set) {
        set = new Set<string>();
        matchedPiecesByKit.set(kp.kit_id, set);
      }
      set.add(piece.id);
    }
  }

  const filtered: CampaignKit[] = [];
  const autoExpandedKitIds = new Set<string>();
  const onlyMatchedPieceIdsByKit = new Map<string, Set<string>>();

  for (const kit of kits) {
    const kitMatches = matchesSearch(kit);
    const matchedChildIds = matchedPiecesByKit.get(kit.id);
    const hasMatchedChild = !!matchedChildIds && matchedChildIds.size > 0;

    if (!kitMatches && !hasMatchedChild) continue;
    filtered.push(kit);

    if (hasMatchedChild) {
      autoExpandedKitIds.add(kit.id);
      if (!kitMatches) {
        onlyMatchedPieceIdsByKit.set(kit.id, matchedChildIds);
      }
    }
  }

  return { kits: filtered, autoExpandedKitIds, onlyMatchedPieceIdsByKit };
}

/**
 * Collects all selectable piece IDs for the header "select all" checkbox:
 * visible top-level pieces + child pieces of currently expanded kits (when showKitPieces is false).
 */
export function collectSelectablePieceIds(
  visiblePieces: CampaignPiece[],
  visibleKits: CampaignKit[],
  expandedKitIds: Set<string>,
  childrenByKitId: Map<string, KitChildItem[]>,
  showKitPieces: boolean,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const p of visiblePieces) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      result.push(p.id);
    }
  }

  if (!showKitPieces) {
    for (const kit of visibleKits) {
      if (!expandedKitIds.has(kit.id)) continue;
      const children = childrenByKitId.get(kit.id);
      if (!children) continue;
      for (const child of children) {
        if (!seen.has(child.piece.id)) {
          seen.add(child.piece.id);
          result.push(child.piece.id);
        }
      }
    }
  }

  return result;
}