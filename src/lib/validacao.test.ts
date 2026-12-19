import { describe, expect, it } from "vitest";
import { emailValido, nifValido, normalizarTelefone, telemovelValido } from "./validacao";

describe("validação", () => {
  it("NIF com dígito de controlo", () => {
    expect(nifValido("123456789")).toBe(true);
    expect(nifValido("123456780")).toBe(false);
    expect(nifValido("12345678")).toBe(false);
    expect(nifValido("500000000")).toBe(true);
  });

  it("email", () => {
    expect(emailValido("cliente@exemplo.pt")).toBe(true);
    expect(emailValido("cliente@exemplo")).toBe(false);
  });

  it("telemóvel", () => {
    expect(telemovelValido("912 345 678")).toBe(true);
    expect(telemovelValido("+351 912345678")).toBe(true);
    expect(telemovelValido("212345678")).toBe(false);
    expect(normalizarTelefone("+351 91 234 5678")).toBe("912345678");
  });
});
