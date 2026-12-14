import { describe, it, expect } from "vitest";
import { buildAdjustChanges, applyAdjustOp, findAdjustConflicts } from "./matrixAdjustExisting";

const p = (id: string, code: number) => ({ id, type: "piece" as const, code, name: `P${code}` });

describe("ajustar quantidades existentes", () => {
  it("exemplo Cenco: multiplica por 2 só onde já existe quantidade", () => {
    const qtyMap = { "cost-p2": 2, "cost-p4": 1, "cost-p5": 1, "alto-p3": 1, "alto-p4": 1 };
    const { changes, storesWithoutQty } = buildAdjustChanges({
      storeIds: ["cost", "alto", "vazia"], items: [p("p2", 2), p("p3", 3), p("p4", 4), p("p5", 5)],
      kitPieces: [], qtyMap, pieceLabel: id => id, config: { operation: "multiply", value: 2 },
    });
    const m = Object.fromEntries(changes.map(c => [`${c.storeId}-${c.pieceId}`, c.after]));
    expect(m).toEqual({ "cost-p2": 4, "cost-p4": 2, "cost-p5": 2, "alto-p3": 2, "alto-p4": 2 });
    expect(storesWithoutQty).toBe(1);
  });
  it("operações e arredondamento para cima; resultado ≤ 0 esvazia", () => {
    expect(applyAdjustOp(5, "divide", 2)).toBe(3);
    expect(applyAdjustOp(5, "add", 2)).toBe(7);
    expect(applyAdjustOp(2, "subtract", 2)).toBe(0);
    expect(applyAdjustOp(3, "multiply", 1.5)).toBe(5);
  });
  it("kit: altera componentes preservando sobra avulsa", () => {
    const { changes } = buildAdjustChanges({
      storeIds: ["s"], items: [{ id: "k", type: "kit", code: 9, name: "K" }],
      kitPieces: [{ kit_id: "k", piece_id: "a", quantity: 2 }, { kit_id: "k", piece_id: "b", quantity: 1 }],
      qtyMap: { "s-a": 5, "s-b": 2 }, pieceLabel: id => id, config: { operation: "multiply", value: 2 },
    });
    // kit atual = min(floor(5/2), 2) = 2 → 4; a: 5 + 2*2 = 9; b: 2 + 2 = 4
    expect(changes.map(c => [c.pieceId, c.after])).toEqual([["a", 9], ["b", 4]]);
  });
  it("detecta peça marcada que está num kit marcado", () => {
    const c = findAdjustConflicts([p("a", 1), { id: "k", type: "kit", code: 2, name: "K" }], [{ kit_id: "k", piece_id: "a", quantity: 1 }]);
    expect(c).toHaveLength(1);
  });
});
