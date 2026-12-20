import { describe, expect, it } from "vitest";
import { porEnviar, validarDados } from "./clientes";

const base = {
  nome: " Cliente Exemplo ",
  email: " Cliente@Exemplo.PT ",
  telefone: "+351 912 345 678",
  nif: "123 456 789",
  morada: " Rua de Exemplo, 1 ",
  codigoPostal: "1000-001",
  localidade: "Lisboa",
};

describe("validarDados", () => {
  it("limpa espaços, põe o email em minúsculas e normaliza o telefone e o NIF", () => {
    expect(validarDados(base)).toEqual({
      nome: "Cliente Exemplo",
      email: "cliente@exemplo.pt",
      telefone: "912345678",
      nif: "123456789",
      morada: "Rua de Exemplo, 1",
      codigoPostal: "1000-001",
      localidade: "Lisboa",
    });
  });

  it("aceita campos opcionais vazios", () => {
    expect(() => validarDados({ ...base, email: "", telefone: "", nif: "", codigoPostal: "" })).not.toThrow();
  });

  it("recusa dados inválidos", () => {
    expect(() => validarDados({ ...base, nome: " " })).toThrow(/nome/);
    expect(() => validarDados({ ...base, email: "sem-arroba" })).toThrow(/email/);
    expect(() => validarDados({ ...base, nif: "123456780" })).toThrow(/NIF/);
    expect(() => validarDados({ ...base, codigoPostal: "1000" })).toThrow(/código postal/);
    expect(() => validarDados({ ...base, telefone: "12345" })).toThrow(/telefone/);
  });
});

describe("porEnviar", () => {
  it("só deixa corrigir encomendas que ainda não saíram da loja", () => {
    expect(porEnviar("paga")).toBe(true);
    expect(porEnviar("aguarda_pagamento")).toBe(true);
    expect(porEnviar("enviada")).toBe(false);
    expect(porEnviar("entregue")).toBe(false);
    expect(porEnviar("cancelada")).toBe(false);
  });
});
