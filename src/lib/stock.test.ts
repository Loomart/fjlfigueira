import { describe, expect, it } from "vitest";
import { estadoStock } from "./stock";

describe("estado do stock", () => {
  it("sem stock fica sob encomenda", () => {
    expect(estadoStock(0)).toBe("sob_encomenda");
    expect(estadoStock(-1)).toBe("sob_encomenda");
  });

  it("até 5 unidades mostra poucas unidades", () => {
    expect(estadoStock(1)).toBe("poucas_unidades");
    expect(estadoStock(5)).toBe("poucas_unidades");
  });

  it("mais de 5 unidades está disponível", () => {
    expect(estadoStock(6)).toBe("disponivel");
  });
});
