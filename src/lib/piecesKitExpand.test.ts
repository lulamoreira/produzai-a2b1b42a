import { describe, it, expect, beforeEach } from "vitest";
import type { CampaignKit, CampaignKitPiece, CampaignPiece } from "@/hooks/useMultiClientData";
import {
  kitChildRowId,
  kitExpandedStorageKey,
  loadExpandedKitIds,
  saveExpandedKitIds,
  orderedKitChildren,
  filterKitsForPiecesSearch,
  collectSelectablePieceIds,
  type SearchableItem,
} from "./piecesKitExpand";

const makePiece = (overrides: Partial<CampaignPiece> & { id: string; code: number; name: string }): CampaignPiece =>
  ({
    campaign_id: "camp-1",
    category: "Vitrine",
    sub_location: null,
    size: "",
    store_category: "",
    specification: "",
    installation_instructions: "",
    image_url: null,
    display_order: 0,
    kit_only: true,
    is_mockup: false,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }) as CampaignPiece;

const makeKit = (overrides: Partial<CampaignKit> & { id: string; code: number; name: string }): CampaignKit =>
  ({
    campaign_id: "camp-1",
    category: "Vitrine",
    image_url: null,
    display_order: 0,
    is_mockup: false,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }) as CampaignKit;

const makeKp = (id: string, kit_id: string, piece_id: string, display_order = 0, quantity = 1): CampaignKitPiece => ({
  id,
  kit_id,
  piece_id,
  display_order,
  quantity,
  created_at: "2026-01-01T00:00:00Z",
});

const matcher = (term: string) => (item: SearchableItem) => {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  return (
    (item.name || "").toLowerCase().includes(q) ||
    String(item.code ?? "").toLowerCase().includes(q) ||
    (item.category || "").toLowerCase().includes(q)
  );
};

describe("piecesKitExpand", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("orders kit children by display_order and falls back to piece code", () => {
    const p16 = makePiece({ id: "p16", code: 16, name: "Peça 16" });
    const p17 = makePiece({ id: "p17", code: 17, name: "Peça 17" });
    const p18 = makePiece({ id: "p18", code: 18, name: "Peça 18" });
    const p19 = makePiece({ id: "p19", code: 19, name: "Peça 19" });

    // Equal display_order -> sorted by code ascending
    const byCode = orderedKitChildren(
      "kit-15",
      [
        makeKp("kp1", "kit-15", "p19", 0, 1),
        makeKp("kp2", "kit-15", "p16", 0, 2),
        makeKp("kp3", "kit-15", "p18", 0, 1),
        makeKp("kp4", "kit-15", "p17", 0, 3),
      ],
      [p16, p17, p18, p19],
    );
    expect(byCode.map((c) => c.piece.code)).toEqual([16, 17, 18, 19]);
    expect(byCode[0]?.quantity).toBe(2);
    expect(byCode[1]?.quantity).toBe(3);

    // Explicit display_order takes precedence
    const byOrder = orderedKitChildren(
      "kit-15",
      [
        makeKp("kp1", "kit-15", "p16", 2, 1),
        makeKp("kp2", "kit-15", "p19", 1, 1),
      ],
      [p16, p19],
    );
    expect(byOrder.map((c) => c.piece.code)).toEqual([19, 16]);
  });

  it("persists expanded kit ids per campaign in localStorage", () => {
    expect(kitExpandedStorageKey("camp-abc")).toBe("pieces_kit_expanded:camp-abc");
    expect(loadExpandedKitIds("camp-abc").size).toBe(0);

    saveExpandedKitIds("camp-abc", ["kit-1", "kit-2"]);
    expect(Array.from(loadExpandedKitIds("camp-abc"))).toEqual(["kit-1", "kit-2"]);
    expect(loadExpandedKitIds("camp-other").size).toBe(0);
  });

  it("generates unique non-conflicting child row ids", () => {
    expect(kitChildRowId("kit-1", "piece-1")).toBe("kitchild-kit-1-piece-1");
    expect(kitChildRowId("kit-1", "piece-1")).not.toBe("piece-1");
  });

  it("includes and auto-expands a kit when search matches only a child piece", () => {
    const kit = makeKit({ id: "kit-15", code: 15, name: "KIT Madres Marco Adesivo" });
    const p16 = makePiece({ id: "p16", code: 16, name: "Faixa Lateral Esquerda" });
    const p17 = makePiece({ id: "p17", code: 17, name: "Topo Floral" });
    const kps = [makeKp("kp1", "kit-15", "p16", 1), makeKp("kp2", "kit-15", "p17", 2)];

    const res = filterKitsForPiecesSearch([kit], kps, [p16, p17], "Floral", matcher("Floral"));
    expect(res.kits.map((k) => k.id)).toEqual(["kit-15"]);
    expect(res.autoExpandedKitIds.has("kit-15")).toBe(true);
    expect(Array.from(res.onlyMatchedPieceIdsByKit.get("kit-15") ?? [])).toEqual(["p17"]);

    // Clearing search returns all kits with no auto-expanded overrides
    const cleared = filterKitsForPiecesSearch([kit], kps, [p16, p17], "", matcher(""));
    expect(cleared.kits.map((k) => k.id)).toEqual(["kit-15"]);
    expect(cleared.autoExpandedKitIds.size).toBe(0);
  });

  it("collects selectable piece ids from visible pieces plus expanded kit children only", () => {
    const standalone = makePiece({ id: "p1", code: 1, name: "Banner", kit_only: false });
    const shared = makePiece({ id: "p2", code: 2, name: "Adesivo", kit_only: false });
    const kitOnlyA = makePiece({ id: "p16", code: 16, name: "Filha A", kit_only: true });
    const kitOnlyB = makePiece({ id: "p17", code: 17, name: "Filha B", kit_only: true });
    const kit1 = makeKit({ id: "kit-1", code: 10, name: "Kit 1" });
    const kit2 = makeKit({ id: "kit-2", code: 20, name: "Kit 2" });

    const childrenByKit = new Map([
      ["kit-1", [{ piece: shared, quantity: 1, kitPieceId: "kp1", displayOrder: 1 }, { piece: kitOnlyA, quantity: 2, kitPieceId: "kp2", displayOrder: 2 }]],
      ["kit-2", [{ piece: kitOnlyB, quantity: 1, kitPieceId: "kp3", displayOrder: 1 }]],
    ]);

    // Only kit-1 expanded: p1, p2 (no duplicate), p16; p17 is collapsed so excluded
    const ids = collectSelectablePieceIds([standalone, shared], [kit1, kit2], new Set(["kit-1"]), childrenByKit, false);
    expect(ids).toEqual(["p1", "p2", "p16"]);

    // With showKitPieces ON: only visiblePieces are counted
    const idsToggleOn = collectSelectablePieceIds([standalone], [kit1], new Set(["kit-1"]), childrenByKit, true);
    expect(idsToggleOn).toEqual(["p1"]);
  });
});