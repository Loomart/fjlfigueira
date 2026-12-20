import { describe, expect, it } from "vitest";
import { criarHash, palavraPasseValida, verificarPalavraPasse } from "./palavra-passe";

describe("palavras-passe", () => {
  it("verifica a palavra-passe certa e recusa a errada", async () => {
    const hash = await criarHash("uma-palavra-passe-longa");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verificarPalavraPasse("uma-palavra-passe-longa", hash)).toBe(true);
    expect(await verificarPalavraPasse("outra-palavra-passe", hash)).toBe(false);
  });

  it("exige pelo menos 12 caracteres", () => {
    expect(palavraPasseValida("curta")).not.toBeNull();
    expect(palavraPasseValida("suficientemente-longa")).toBeNull();
  });
});

describe("palavra-passe provisória", () => {
  it("é longa o suficiente e muda de cada vez", async () => {
    const { gerarPalavraPasseProvisoria } = await import("./contas");
    const a = gerarPalavraPasseProvisoria();
    expect(a).toMatch(/^[a-z2-9]{4}(-[a-z2-9]{4}){3}$/);
    expect(palavraPasseValida(a)).toBeNull();
    expect(gerarPalavraPasseProvisoria()).not.toBe(a);
  });
});
