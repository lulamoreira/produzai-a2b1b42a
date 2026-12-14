import { describe, it, expect } from "vitest";
import { pushHistory, planHistoryStep, defaultHistoryLabel, serializeHistory, rateioHistoryKey, EMPTY_HISTORY, type RateioHistoryEntry } from "./rateioHistory";

const entry = (id: string, changes = [{ storeId: "s", pieceId: "p", oldVal: 1, newVal: 2 }]): RateioHistoryEntry =>
  ({ id, label: id, createdAt: "", changes });

describe("rateioHistory", () => {
  it("separa o histórico por versão", () => {
    expect(rateioHistoryKey("c", "original")).not.toBe(rateioHistoryKey("c", "negotiation", null, "f"));
  });
  it("limita a 50 passos e descarta o refazer ao gravar", () => {
    let s = EMPTY_HISTORY;
    for (let i = 0; i < 60; i++) s = pushHistory(s, entry(String(i)));
    expect(s.entries).toHaveLength(50);
    expect(s.entries[0].id).toBe("10");
    s = pushHistory({ ...s, index: 10 }, entry("x"));
    expect(s.entries).toHaveLength(12);
    expect(s.index).toBe(11);
  });
  it("desfazer mantém células alteradas depois", () => {
    const e = entry("a", [
      { storeId: "s1", pieceId: "p", oldVal: 1, newVal: 2 },
      { storeId: "s2", pieceId: "p", oldVal: 0, newVal: 4 },
    ]);
    const cur: Record<string, number> = { s1: 2, s2: 7 };
    const r = planHistoryStep(e, "undo", (s) => cur[s]);
    expect(r.apply).toEqual([{ storeId: "s1", pieceId: "p", quantity: 1 }]);
    expect(r.skipped).toBe(1);
  });
  it("refazer compara com o valor antigo", () => {
    const r = planHistoryStep(entry("a"), "redo", () => 1);
    expect(r.apply[0].quantity).toBe(2);
    expect(planHistoryStep(entry("a"), "redo", () => 5).skipped).toBe(1);
  });
  it("label padrão", () => {
    expect(defaultHistoryLabel(undefined, 1)).toBe("Edição manual");
    expect(defaultHistoryLabel("", 3)).toBe("Edição em lote");
    expect(defaultHistoryLabel("Automação (ajustar existentes)", 3)).toBe("Automação (ajustar existentes)");
  });
  it("corta entradas antigas quando passa do limite de bytes", () => {
    let s = EMPTY_HISTORY;
    for (let i = 0; i < 20; i++) s = pushHistory(s, entry(String(i)));
    const json = serializeHistory(s, 600);
    expect(json.length).toBeLessThanOrEqual(600);
    const parsed = JSON.parse(json);
    expect(parsed.entries.at(-1).id).toBe("19");
    expect(parsed.index).toBe(parsed.entries.length - 1);
  });
});
