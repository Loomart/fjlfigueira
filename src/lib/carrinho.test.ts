import { describe, expect, it } from "vitest";
import { adicionar, alterarQuantidade, escreverCarrinho, lerCarrinho } from "./carrinho";

describe("carrinho", () => {
  it("lê e escreve o cookie", () => {
    const linhas = [{ codigo: "A", quantidade: 2 }];
    expect(lerCarrinho(escreverCarrinho(linhas))).toEqual(linhas);
  });

  it("ignora conteúdo inválido", () => {
    expect(lerCarrinho("não é json")).toEqual([]);
    expect(lerCarrinho('[{"codigo":"A","quantidade":-1},{"codigo":3},{"codigo":"B","quantidade":1.5}]')).toEqual([]);
  });

  it("soma quantidades do mesmo artigo", () => {
    const linhas = adicionar(adicionar([], "A", 1), "A", 2);
    expect(linhas).toEqual([{ codigo: "A", quantidade: 3 }]);
  });

  it("remove o artigo quando a quantidade é zero", () => {
    expect(alterarQuantidade([{ codigo: "A", quantidade: 3 }], "A", 0)).toEqual([]);
  });
});
