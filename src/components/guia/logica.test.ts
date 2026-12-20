import { describe, expect, it } from "vitest";
import { deveAbrirSozinho, lerEstado, posicionarCartao } from "./logica";

describe("guia: quando abre sozinho", () => {
  it("abre na primeira visita", () => {
    expect(deveAbrirSozinho(lerEstado(null), false)).toBe(true);
  });

  it("não abre depois de concluído ou de 'Não mostrar mais'", () => {
    expect(deveAbrirSozinho(lerEstado("concluido"), false)).toBe(false);
    expect(deveAbrirSozinho(lerEstado("nunca"), false)).toBe(false);
  });

  it("'Ver mais tarde' só adia nesta visita", () => {
    expect(deveAbrirSozinho(null, true)).toBe(false);
    expect(deveAbrirSozinho(null, false)).toBe(true);
  });

  it("ignora valores estranhos guardados", () => {
    expect(lerEstado("talvez")).toBeNull();
  });
});

describe("guia: posição do cartão", () => {
  const cartao = { width: 340, height: 200 };
  const ecra = { width: 1280, height: 800 };

  it("fica ao centro quando o passo não aponta para nada", () => {
    const p = posicionarCartao(null, cartao, ecra);
    expect(p.modo).toBe("centro");
    expect(p.left).toBe(470);
    expect(p.top).toBe(300);
  });

  it("fica à direita de um item do menu lateral", () => {
    const p = posicionarCartao({ top: 200, left: 12, width: 220, height: 36 }, cartao, ecra);
    expect(p.modo).toBe("junto");
    expect(p.left).toBeGreaterThan(232);
    expect(p.top).toBeGreaterThanOrEqual(12);
  });

  it("fica por baixo de um elemento largo no topo", () => {
    const p = posicionarCartao({ top: 20, left: 300, width: 900, height: 44 }, cartao, ecra);
    expect(p.top).toBeGreaterThan(64);
    expect(p.left + cartao.width).toBeLessThanOrEqual(ecra.width - 12);
  });

  it("nunca sai do ecrã", () => {
    const p = posicionarCartao({ top: 760, left: 1200, width: 70, height: 30 }, cartao, ecra);
    expect(p.top).toBeGreaterThanOrEqual(12);
    expect(p.top + cartao.height).toBeLessThanOrEqual(ecra.height);
    expect(p.left + cartao.width).toBeLessThanOrEqual(ecra.width);
  });

  it("no telemóvel fica em baixo, ou em cima se o elemento estiver em baixo", () => {
    const telemovel = { width: 390, height: 800 };
    const pequeno = { width: 366, height: 220 };
    expect(posicionarCartao({ top: 40, left: 10, width: 200, height: 40 }, pequeno, telemovel).top).toBe(568);
    expect(posicionarCartao({ top: 700, left: 10, width: 200, height: 40 }, pequeno, telemovel).top).toBe(12);
  });
});
