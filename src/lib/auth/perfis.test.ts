import { describe, expect, it } from "vitest";
import { ePerfil, podeVerCaminho, problemaNaMudanca, temAcesso } from "./perfis";

describe("perfis", () => {
  it("o vendedor só faz vendas", () => {
    expect(temAcesso("vendedor", "vendas")).toBe(true);
    expect(temAcesso("vendedor", "clientes")).toBe(true);
    expect(temAcesso("vendedor", "catalogo")).toBe(false);
    expect(temAcesso("vendedor", "registo")).toBe(false);
    expect(temAcesso("vendedor", "utilizadores")).toBe(false);
  });

  it("o gestor não gere utilizadores e o administrador faz tudo", () => {
    expect(temAcesso("gestor", "catalogo")).toBe(true);
    expect(temAcesso("gestor", "utilizadores")).toBe(false);
    expect(temAcesso("administrador", "utilizadores")).toBe(true);
  });

  it("decide o acesso pelo endereço", () => {
    expect(podeVerCaminho("vendedor", "/admin")).toBe(true);
    expect(podeVerCaminho("vendedor", "/admin/conta")).toBe(true);
    expect(podeVerCaminho("vendedor", "/admin/balcao")).toBe(true);
    expect(podeVerCaminho("vendedor", "/admin/encomendas/3")).toBe(true);
    expect(podeVerCaminho("vendedor", "/admin/artigos/12")).toBe(false);
    expect(podeVerCaminho("gestor", "/admin/utilizadores")).toBe(false);
    // Secção desconhecida: só para administradores.
    expect(podeVerCaminho("gestor", "/admin/outra")).toBe(false);
    expect(podeVerCaminho("administrador", "/admin/outra")).toBe(true);
  });

  it("reconhece só perfis válidos", () => {
    expect(ePerfil("gestor")).toBe(true);
    expect(ePerfil("dono")).toBe(false);
    expect(ePerfil(undefined)).toBe(false);
  });

  it("não deixa ficar sem administradores nem tirar o acesso a si próprio", () => {
    const base = { propriaConta: false, perfilAtual: "administrador" as const, ativoAtual: true, novoAtivo: true };
    expect(problemaNaMudanca({ ...base, novoPerfil: "gestor", administradoresAtivos: 1 })).not.toBeNull();
    expect(problemaNaMudanca({ ...base, novoPerfil: "gestor", administradoresAtivos: 2 })).toBeNull();
    expect(problemaNaMudanca({ ...base, novoPerfil: "administrador", novoAtivo: false, administradoresAtivos: 1 })).not.toBeNull();
    expect(problemaNaMudanca({ ...base, propriaConta: true, novoPerfil: "gestor", administradoresAtivos: 3 })).not.toBeNull();
    expect(
      problemaNaMudanca({ ...base, propriaConta: true, novoPerfil: "administrador", novoAtivo: false, administradoresAtivos: 3 }),
    ).not.toBeNull();
    expect(
      problemaNaMudanca({
        propriaConta: false,
        perfilAtual: "vendedor",
        ativoAtual: true,
        novoPerfil: "vendedor",
        novoAtivo: false,
        administradoresAtivos: 1,
      }),
    ).toBeNull();
  });
});
