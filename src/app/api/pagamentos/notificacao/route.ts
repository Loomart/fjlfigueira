import { obterDb } from "@/db";
import { prestadorAtual } from "@/lib/pagamentos";
import { confirmarPagamento } from "@/lib/vendas";

/**
 * Notificação do prestador de pagamentos (webhook). Só aceita notificações
 * assinadas. É idempotente: repetir a mesma notificação não tem efeito.
 */
export async function POST(pedido: Request) {
  const confirmacao = await prestadorAtual().lerNotificacao(pedido);
  if (!confirmacao) return Response.json({ erro: "Notificação inválida." }, { status: 401 });
  try {
    const resultado = await confirmarPagamento(obterDb(), confirmacao);
    return Response.json({ resultado });
  } catch (erro) {
    console.error("[pagamentos] erro ao confirmar:", erro);
    return Response.json({ erro: "Erro ao processar." }, { status: 500 });
  }
}
