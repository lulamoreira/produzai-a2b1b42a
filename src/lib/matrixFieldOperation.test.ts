import { describe, it, expect } from "vitest";
import { computeFieldQuantity, parseFieldOperation } from "./matrixFieldOperation";

describe("computeFieldQuantity", () => {
  it("campo 5, fator 2", () => {
    expect(computeFieldQuantity(5, 2, "multiply")).toBe(10);
    expect(computeFieldQuantity(5, 2, "divide")).toBe(3);
    expect(computeFieldQuantity(5, 2, "add")).toBe(7);
    expect(computeFieldQuantity(5, 2, "subtract")).toBe(3);
  });
  it("subtrair com fator 5 não aplica", () => {
    expect(computeFieldQuantity(5, 5, "subtract")).toBe(0);
  });
  it("campo vazio ou fator inválido ignora", () => {
    expect(computeFieldQuantity(0, 2, "add")).toBe(0);
    expect(computeFieldQuantity(NaN, 2, "add")).toBe(0);
    expect(computeFieldQuantity(5, 0, "add")).toBe(0);
  });
  it("operação desconhecida vira multiplicar", () => {
    expect(parseFieldOperation("xyz")).toBe("multiply");
    expect(parseFieldOperation(undefined)).toBe("multiply");
    expect(parseFieldOperation("subtract")).toBe("subtract");
  });
});
