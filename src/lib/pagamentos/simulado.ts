import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { Confirmacao, InstrucoesPagamento, PedidoPagamento, PrestadorPagamentos } from "./tipos";

/**
 * Prestador simulado, para desenvolvimento e testes: não cobra nada.
 * Gera referências fictícias e uma página onde se confirma o pagamento à mão.
 * As notificações são assinadas com PAGAMENTOS_SEGREDO, como num prestador real.
 */
function segredo(): string {
  return process.env.PAGAMENTOS_SEGREDO ?? "segredo-de-desenvolvimento";
}

export function assinar(corpo: string): string {
  return createHmac("sha256", segredo()).update(corpo).digest("hex");
}

export function assinaturaValida(corpo: string, assinatura: string | null): boolean {
  if (!assinatura) return false;
  const esperada = Buffer.from(assinar(corpo));
  const recebida = Buffer.from(assinatura);
  return esperada.length === recebida.length && timingSafeEqual(esperada, recebida);
}

export const prestadorSimulado: PrestadorPagamentos = {
  nome: "simulado",

  async criar(pedido: PedidoPagamento): Promise<InstrucoesPagamento> {
    const referenciaExterna = `SIM-${pedido.pagamentoId}`;
    switch (pedido.metodo) {
      case "cartao":
        return { tipo: "redirecionar", url: `/pagamentos/simulado/${pedido.pagamentoId}`, referenciaExterna };
      case "multibanco":
        return {
          tipo: "referencia",
          entidade: "12345",
          referencia: String(randomInt(100_000_000, 999_999_999)).replace(/(\d{3})(?=\d)/g, "$1 "),
          expiraEm: new Date(Date.now() + 3 * 24 * 3_600_000),
          referenciaExterna,
        };
      case "mbway":
        return {
          tipo: "mbway",
          telefone: pedido.telefone ?? "",
          expiraEm: new Date(Date.now() + 5 * 60_000),
          referenciaExterna,
        };
    }
  },

  async lerNotificacao(pedido: Request): Promise<Confirmacao | null> {
    const corpo = await pedido.text();
    if (!assinaturaValida(corpo, pedido.headers.get("x-assinatura"))) return null;
    const dados = JSON.parse(corpo) as Confirmacao;
    if (!dados.referenciaExterna || !["pago", "falhado", "expirado"].includes(dados.estado)) return null;
    return dados;
  },
};
