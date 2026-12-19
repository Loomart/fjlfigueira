"use server";

import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { obterDb } from "@/db";
import { encomendas, pagamentos } from "@/db/schema";
import { pagamentosSimulados, prestadorAtual } from "@/lib/pagamentos";
import { assinar } from "@/lib/pagamentos/simulado";
import { confirmarPagamento } from "@/lib/vendas";

/**
 * Só em modo de testes: faz o papel do prestador e envia uma notificação
 * assinada, que passa pela mesma validação que uma notificação real.
 */
export async function simular(pagamentoId: number, estado: "pago" | "falhado") {
  if (!pagamentosSimulados()) notFound();
  const db = obterDb();
  const [p] = await db
    .select({ ref: pagamentos.referenciaExterna, valor: pagamentos.valorCentimos, token: encomendas.tokenAcesso })
    .from(pagamentos)
    .innerJoin(encomendas, eq(pagamentos.encomendaId, encomendas.id))
    .where(eq(pagamentos.id, pagamentoId));
  if (!p?.ref) notFound();
  const corpo = JSON.stringify({ referenciaExterna: p.ref, estado, valorCentimos: p.valor });
  const notificacao = await prestadorAtual().lerNotificacao(
    new Request("http://localhost/api/pagamentos/notificacao", {
      method: "POST",
      headers: { "x-assinatura": assinar(corpo) },
      body: corpo,
    }),
  );
  if (notificacao) await confirmarPagamento(db, notificacao);
  redirect(`/encomenda/${p.token}`);
}
