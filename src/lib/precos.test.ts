import { describe, expect, it } from "vitest";
import { formatarEuros, paraCentimos, precoComIvaCentimos } from "./precos";

describe("preços", () => {
  it("converte texto para cêntimos", () => {
    expect(paraCentimos("0.41")).toBe(41);
    expect(paraCentimos("36,85")).toBe(3685);
    expect(paraCentimos("8341.12")).toBe(834112);
    expect(paraCentimos("")).toBe(0);
  });

  it("recusa preços que não são números", () => {
    expect(() => paraCentimos("abc")).toThrow();
  });

  it("calcula o preço com IVA arredondado ao cêntimo", () => {
    expect(precoComIvaCentimos(41, 23)).toBe(50);
    expect(precoComIvaCentimos(3685, 23)).toBe(4533);
    expect(precoComIvaCentimos(15094, 6)).toBe(16000);
    expect(precoComIvaCentimos(1000, 0)).toBe(1000);
  });

  it("formata em euros à portuguesa", () => {
    expect(formatarEuros(4533).replace(/\s/g, " ")).toBe("45,33 €");
  });
});
