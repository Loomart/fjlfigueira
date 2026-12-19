import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerCuradoria } from "./curadoria";
import { lerExportacao, taxaIva } from "./facturama";
import { decidirVisibilidade } from "./regras";

const exemplo = readFileSync(new URL("../../../dados-exemplo/exportacao-exemplo.csv", import.meta.url), "utf-8");
const curadoriaExemplo = readFileSync(
  new URL("../../../dados-exemplo/curadoria-exemplo.csv", import.meta.url),
  "utf-8",
);

describe("leitura da exportação", () => {
  const { artigos, erros } = lerExportacao(exemplo);

  it("lê todas as linhas do exemplo sem erros", () => {
    expect(erros).toEqual([]);
    expect(artigos).toHaveLength(13);
  });

  it("converte os campos principais", () => {
    const toner = artigos.find((a) => a.codigo === "TONER-01");
    expect(toner).toMatchObject({
      ativo: true,
      tipo: "produto",
      precoSemIvaCentimos: 3685,
      taxaIva: 23,
      unidade: "UN",
      existencias: 2,
    });
  });

  it("usa a taxa reduzida de IVA", () => {
    expect(artigos.find((a) => a.codigo === "COLCHAO-90")?.taxaIva).toBe(6);
  });

  it("não guarda colunas internas", () => {
    const qualquer = artigos[0] as unknown as Record<string, unknown>;
    expect(qualquer).not.toHaveProperty("Observações");
    expect(qualquer).not.toHaveProperty("Criado Por");
  });

  it("assinala linhas inválidas sem parar a leitura", () => {
    const csv = "Código,Estado,Tipo,Descrição,Preço,Unidade,IVA\nA1,Ativo,P,ARTIGO,1.00,UN,NOR\nA2,Ativo,P,OUTRO,x,UN,NOR\n";
    const resultado = lerExportacao(csv);
    expect(resultado.artigos).toHaveLength(1);
    expect(resultado.erros).toEqual([{ linha: 3, mensagem: 'Preço inválido: "x"' }]);
  });
});

describe("taxas de IVA", () => {
  it("conhece as taxas de Portugal continental", () => {
    expect(taxaIva("NOR", "")).toBe(23);
    expect(taxaIva("INT", "")).toBe(13);
    expect(taxaIva("RED", "")).toBe(6);
  });

  it("artigo isento fica com 0%", () => {
    expect(taxaIva("NOR", "M07")).toBe(0);
  });

  it("recusa códigos desconhecidos", () => {
    expect(() => taxaIva("XYZ", "")).toThrow();
  });
});

describe("artigos que vão para o site", () => {
  const { artigos } = lerExportacao(exemplo);
  const decisao = (codigo: string) => decidirVisibilidade(artigos.find((a) => a.codigo === codigo)!);

  it("artigos vendáveis vão para o site", () => {
    expect(decisao("ESF-AZ").visivel).toBe(true);
    // Sem stock continua no site, como "sob encomenda".
    expect(decisao("ESF-PT").visivel).toBe(true);
    expect(decisao("SEC-160").visivel).toBe(true);
  });

  it("ficam de fora serviços, alugueres, inativos e artigos sem preço", () => {
    expect(decisao("ENCAD")).toEqual({ visivel: false, motivo: "Serviço" });
    expect(decisao("ALUG-01").visivel).toBe(false);
    expect(decisao("ANTIGO-01")).toEqual({ visivel: false, motivo: "Artigo inativo" });
    expect(decisao("SEM-PRECO")).toEqual({ visivel: false, motivo: "Sem preço" });
  });
});

describe("curadoria", () => {
  it("lê nome, categoria e marca por código", () => {
    const mapa = lerCuradoria(curadoriaExemplo);
    expect(mapa.get("TONER-01")).toEqual({
      nome: "Toner compatível modelo 01",
      categoria: "Informática",
      subcategoria: "Consumíveis de impressão",
      marca: "Genérica (compatível)",
      vendaOnline: undefined,
    });
  });

  it("aceita Sim/Não na coluna venda_online", () => {
    const mapa = lerCuradoria("codigo,venda_online\nA,Não\nB,sim\n");
    expect(mapa.get("A")?.vendaOnline).toBe(false);
    expect(mapa.get("B")?.vendaOnline).toBe(true);
  });
});
