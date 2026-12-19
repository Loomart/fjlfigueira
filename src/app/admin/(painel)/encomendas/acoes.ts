"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { encomendas } from "@/db/schema";
import { obterDb } from "@/db";
import { exigirAdministrador, registar } from "@/lib/auth/sessao";
import { campo, mensagemDeErro, voltar } from "@/lib/formularios";
import { paraCentimos } from "@/lib/precos";
import { cancelar, definirPortes, marcarFaturada, mudarEstado } from "@/lib/vendas";

async function executar(caminho: string, acao: string, detalhe: string, ok: string, fn: () => Promise<unknown>) {
  const admin = await exigirAdministrador();
  try {
    await fn();
    await registar(admin, acao, detalhe);
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  revalidatePath("/admin", "layout");
  voltar(caminho, { ok });
}

export async function acaoDefinirPortes(id: number, dados: FormData) {
  const valor = campo(dados, "portes", 20);
  await executar(`/admin/encomendas/${id}`, "portes definidos", `${id}: ${valor} €`, "Portes enviados ao cliente por email.", async () => {
    const centimos = paraCentimos(valor);
    if (centimos < 0) throw new Error("Valor inválido.");
    await definirPortes(obterDb(), id, centimos);
  });
}

export async function acaoMudarEstado(id: number, estado: "pronta_levantamento" | "enviada" | "entregue", dados: FormData) {
  const seguimento = campo(dados, "seguimento", 100);
  await executar(`/admin/encomendas/${id}`, "estado alterado", `${id}: ${estado}`, "Estado atualizado.", () =>
    mudarEstado(obterDb(), id, estado, seguimento),
  );
}

export async function acaoCancelar(id: number) {
  await executar(`/admin/encomendas/${id}`, "encomenda cancelada", String(id), "Encomenda cancelada. Se já estava paga, faça o reembolso no prestador de pagamentos.", () =>
    cancelar(obterDb(), id),
  );
}

export async function acaoGuardarNotas(id: number, dados: FormData) {
  const notas = campo(dados, "notas", 2000);
  await executar(`/admin/encomendas/${id}`, "notas internas", String(id), "Notas guardadas.", async () => {
    await obterDb().update(encomendas).set({ notasInternas: notas || null }).where(eq(encomendas.id, id));
  });
}

/** Depois de passar a fatura no programa de faturação, indica-se aqui o número dela. */
export async function acaoMarcarFaturada(id: number, origem: string, dados: FormData) {
  const numero = campo(dados, "numeroFatura", 50);
  const destino = origem === "lista" ? "/admin/por-faturar" : `/admin/encomendas/${id}`;
  await executar(destino, "venda faturada", `${id}: ${numero}`, `Venda marcada como faturada (${numero}).`, () =>
    marcarFaturada(obterDb(), id, numero),
  );
}
