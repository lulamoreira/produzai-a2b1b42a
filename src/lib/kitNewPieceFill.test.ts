import { describe, expect, it } from "vitest";
import { planKitNewPieceFill } from "./kitNewPieceFill";
import { sourceQuantityPerStore } from "./matrixImportPrefill";

const KIT = "kit57";
const base = {
  kitId: KIT,
  pieceId: "p67",
  qtyPerKit: 1,
  pieceIsShared: false,
};

describe("planKitNewPieceFill", () => {
  it("incluir peça no kit mantém a quantidade do kit em todas as lojas", () => {
    const links = [
      { kit_id: KIT, piece_id: "p58", quantity: 1 },
      { kit_id: KIT, piece_id: "p67", quantity: 1 },
    ];
    const quantities = [
      { store_id: "a", piece_id: "p58", quantity: 18 },
      { store_id: "b", piece_id: "p58", quantity: 24 },
      { store_id: "c", piece_id: "p58", quantity: 1 },
    ];
    const changes = planKitNewPieceFill({ ...base, links, quantities });
    expect(changes).toEqual([
      { storeId: "a", pieceId: "p67", quantity: 18 },
      { storeId: "b", pieceId: "p67", quantity: 24 },
      { storeId: "c", pieceId: "p67", quantity: 1 },
    ]);
    const after = [...quantities, ...changes.map((c) => ({ store_id: c.storeId, piece_id: c.pieceId, quantity: c.quantity }))];
    const kit = sourceQuantityPerStore("kit", KIT, links, after, ["a", "b", "c"]);
    expect([kit.get("a"), kit.get("b"), kit.get("c")]).toEqual([18, 24, 1]);
  });

  it("multiplica pela quantidade da peça por kit", () => {
    const changes = planKitNewPieceFill({
      ...base,
      qtyPerKit: 3,
      links: [{ kit_id: KIT, piece_id: "p58", quantity: 2 }],
      quantities: [{ store_id: "a", piece_id: "p58", quantity: 10 }],
    });
    expect(changes).toEqual([{ storeId: "a", pieceId: "p67", quantity: 15 }]);
  });

  it("nunca reduz o que a peça já tinha e não mexe em loja sem kit", () => {
    const changes = planKitNewPieceFill({
      ...base,
      links: [{ kit_id: KIT, piece_id: "p58", quantity: 1 }],
      quantities: [
        { store_id: "a", piece_id: "p58", quantity: 4 },
        { store_id: "a", piece_id: "p67", quantity: 9 },
        { store_id: "b", piece_id: "p67", quantity: 2 },
      ],
    });
    expect(changes).toEqual([]);
  });

  it("peça compartilhada com outro kit soma o necessário", () => {
    const changes = planKitNewPieceFill({
      ...base,
      pieceIsShared: true,
      links: [{ kit_id: KIT, piece_id: "p58", quantity: 1 }],
      quantities: [
        { store_id: "a", piece_id: "p58", quantity: 4 },
        { store_id: "a", piece_id: "p67", quantity: 6 },
      ],
    });
    expect(changes).toEqual([{ storeId: "a", pieceId: "p67", quantity: 10 }]);
  });

  it("kit novo, sem outros componentes, não altera nada", () => {
    const changes = planKitNewPieceFill({
      ...base,
      links: [{ kit_id: KIT, piece_id: "p67", quantity: 1 }],
      quantities: [{ store_id: "a", piece_id: "p99", quantity: 4 }],
    });
    expect(changes).toEqual([]);
  });
});
