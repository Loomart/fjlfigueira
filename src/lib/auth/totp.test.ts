import { describe, expect, it } from "vitest";
import { base32Codificar, base32Descodificar, codigoParaPasso, gerarSegredo, verificarCodigo } from "./totp";

// Vetores de teste da RFC 6238 (SHA-1, segredo "12345678901234567890").
const SEGREDO_RFC = base32Codificar(Buffer.from("12345678901234567890"));

describe("TOTP", () => {
  it("base32 ida e volta", () => {
    const dados = Buffer.from("olá, mundo");
    expect(base32Descodificar(base32Codificar(dados)).equals(dados)).toBe(true);
    expect(base32Codificar(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
  });

  it("gera os códigos da RFC 6238", () => {
    expect(codigoParaPasso(SEGREDO_RFC, Math.floor(59 / 30))).toBe("287082");
    expect(codigoParaPasso(SEGREDO_RFC, Math.floor(1111111109 / 30))).toBe("081804");
    expect(codigoParaPasso(SEGREDO_RFC, Math.floor(1234567890 / 30))).toBe("005924");
  });

  it("aceita o código atual e o anterior, e recusa os outros", () => {
    const segredo = gerarSegredo();
    const agora = 1_700_000_000_000;
    const passo = Math.floor(agora / 30000);
    expect(verificarCodigo(segredo, codigoParaPasso(segredo, passo), 0, agora)).toBe(passo);
    expect(verificarCodigo(segredo, codigoParaPasso(segredo, passo - 1), 0, agora)).toBe(passo - 1);
    expect(verificarCodigo(segredo, codigoParaPasso(segredo, passo - 3), 0, agora)).toBeNull();
    expect(verificarCodigo(segredo, "abc", 0, agora)).toBeNull();
  });

  it("não deixa reutilizar um código já usado", () => {
    const segredo = gerarSegredo();
    const agora = 1_700_000_000_000;
    const passo = Math.floor(agora / 30000);
    const codigo = codigoParaPasso(segredo, passo);
    expect(verificarCodigo(segredo, codigo, passo, agora)).toBeNull();
  });
});
