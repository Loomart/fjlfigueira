import { describe, expect, it } from "vitest";
import { cp4, lerIntervalos, opcoesEntrega, precoPorEscalao, regiao, type ZonaPortes } from "./portes";

const local: ZonaPortes = {
  id: 1,
  nome: "Entrega na cidade",
  modo: "local",
  codigosPostais: "1500-1599",
  escaloes: [{ ateCentimos: null, precoCentimos: 300 }],
  gratisAPartirDeCentimos: 5000,
  prazo: "1 a 2 dias úteis",
  ativa: true,
};

const transportadora: ZonaPortes = {
  id: 2,
  nome: "Transportadora (Continente)",
  modo: "transportadora",
  codigosPostais: "",
  escaloes: [
    { ateCentimos: 2000, precoCentimos: 650 },
    { ateCentimos: 10000, precoCentimos: 450 },
    { ateCentimos: null, precoCentimos: 0 },
  ],
  gratisAPartirDeCentimos: null,
  prazo: "2 a 3 dias úteis",
  ativa: true,
};

describe("códigos postais", () => {
  it("lê os 4 primeiros dígitos", () => {
    expect(cp4("1500-123")).toBe(1500);
    expect(cp4("1500")).toBe(1500);
    expect(cp4("15001")).toBeNull();
  });

  it("identifica a região", () => {
    expect(regiao("1000-001")).toBe("continente");
    expect(regiao("9000-001")).toBe("madeira");
    expect(regiao("9500-001")).toBe("acores");
    expect(regiao("abc")).toBeNull();
  });

  it("lê intervalos e recusa texto inválido", () => {
    expect(lerIntervalos("1000-1999, 2700;2900-2800")).toEqual([
      [1000, 1999],
      [2700, 2700],
      [2800, 2900],
    ]);
    expect(() => lerIntervalos("lisboa")).toThrow();
  });
});

describe("escalões", () => {
  it("escolhe o escalão pelo valor e aplica portes grátis", () => {
    expect(precoPorEscalao(transportadora, 1500)).toBe(650);
    expect(precoPorEscalao(transportadora, 5000)).toBe(450);
    expect(precoPorEscalao(transportadora, 20000)).toBe(0);
    expect(precoPorEscalao(local, 4999)).toBe(300);
    expect(precoPorEscalao(local, 5000)).toBe(0);
  });
});

describe("opções de entrega", () => {
  const zonas = [local, transportadora];

  it("na cidade há levantamento, entrega local e transportadora", () => {
    const opcoes = opcoesEntrega({ zonas, codigoPostal: "1500-100", subtotalCentimos: 1000, temArtigosComOrcamento: false });
    expect(opcoes.map((o) => o.modo)).toEqual(["levantamento", "local", "transportadora"]);
  });

  it("fora da cidade não há entrega local", () => {
    const opcoes = opcoesEntrega({ zonas, codigoPostal: "1000-001", subtotalCentimos: 1000, temArtigosComOrcamento: false });
    expect(opcoes.map((o) => o.modo)).toEqual(["levantamento", "transportadora"]);
  });

  it("ilhas e mobiliário pedem orçamento", () => {
    const ilhas = opcoesEntrega({ zonas, codigoPostal: "9500-001", subtotalCentimos: 1000, temArtigosComOrcamento: false });
    expect(ilhas[1]).toMatchObject({ modo: "transportadora", orcamento: true });
    const mobiliario = opcoesEntrega({ zonas, codigoPostal: "1000-001", subtotalCentimos: 1000, temArtigosComOrcamento: true });
    expect(mobiliario[1]).toMatchObject({ modo: "transportadora", orcamento: true });
  });
});

describe("escalões escritos no painel", () => {
  it("lê e volta a escrever", async () => {
    const { lerEscaloes, escreverEscaloes } = await import("./portes");
    const e = lerEscaloes("resto: 7,50\n50: 4,90\n");
    expect(e).toEqual([
      { ateCentimos: null, precoCentimos: 750 },
      { ateCentimos: 5000, precoCentimos: 490 },
    ]);
    expect(escreverEscaloes(e)).toBe("50,00: 4,90\nresto: 7,50");
  });

  it("recusa linhas inválidas", async () => {
    const { lerEscaloes } = await import("./portes");
    expect(() => lerEscaloes("abc")).toThrow(/inválida/);
    expect(() => lerEscaloes("")).toThrow();
  });
});
