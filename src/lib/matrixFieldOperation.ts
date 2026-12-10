/**
 * Operações da automação "Calcular por campo da loja" (pura, sem UI).
 * baseValue = valor numérico do campo da loja; factor = quantidade digitada no item.
 */
export type FieldOperation = "multiply" | "divide" | "add" | "subtract";

export const FIELD_OPERATIONS: {
  key: FieldOperation; label: string; hint: string; symbol: string; verb: string; factorTitle: string;
}[] = [
  { key: "multiply", label: "Multiplicar", hint: "fator × valor do campo", symbol: "×", verb: "multiplicar por", factorTitle: "Fator multiplicador" },
  { key: "divide", label: "Dividir", hint: "valor do campo ÷ fator (arredonda p/ cima)", symbol: "÷", verb: "dividir", factorTitle: "Fator divisor (valor do campo ÷ fator)" },
  { key: "add", label: "Somar", hint: "valor do campo + fator", symbol: "+", verb: "somar a", factorTitle: "Fator a somar" },
  { key: "subtract", label: "Subtrair", hint: "valor do campo − fator (resultado ≤ 0 não aplica)", symbol: "−", verb: "subtrair de", factorTitle: "Fator a subtrair" },
];

export function opMeta(op: FieldOperation) {
  return FIELD_OPERATIONS.find(o => o.key === op) ?? FIELD_OPERATIONS[0];
}

/** Valores desconhecidos ou ausentes viram "multiply" (automações antigas). */
export function parseFieldOperation(v: unknown): FieldOperation {
  return v === "divide" || v === "add" || v === "subtract" || v === "multiply" ? v : "multiply";
}

/** Quantidade inteira da loja; 0 = loja não recebe o item. */
export function computeFieldQuantity(baseValue: number, factor: number, op: FieldOperation): number {
  if (!Number.isFinite(baseValue) || baseValue <= 0) return 0;
  if (!Number.isFinite(factor) || factor <= 0) return 0;
  let q: number;
  switch (op) {
    case "divide": q = baseValue / factor; break;
    case "add": q = baseValue + factor; break;
    case "subtract": q = baseValue - factor; break;
    default: q = factor * baseValue;
  }
  return q > 0 ? Math.ceil(q) : 0;
}
