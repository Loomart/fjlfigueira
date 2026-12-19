"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { encomendas } from "@/db/schema";
import { campo, mensagemDeErro, urlSite, voltar } from "@/lib/formularios";
import type { MetodoOnline } from "@/lib/pagamentos";
import { iniciarPagamento } from "@/lib/vendas";

export async function pagar(token: string, dados: FormData) {
  const caminho = `/encomenda/${token}`;
  const metodo = campo(dados, "metodo") as MetodoOnline;
  let destino = caminho;
  try {
    if (!["mbway", "cartao", "multibanco"].includes(metodo)) throw new Error("Escolha como quer pagar.");
    const db = obterDb();
    const [encomenda] = await db.select().from(encomendas).where(eq(encomendas.tokenAcesso, token)).limit(1);
    if (!encomenda) throw new Error("Encomenda não encontrada.");
    const instrucoes = await iniciarPagamento(db, encomenda, metodo, `${urlSite()}${caminho}`, campo(dados, "telefone", 30));
    if (instrucoes.tipo === "redirecionar") destino = instrucoes.url;
  } catch (erro) {
    voltar(caminho, { erro: mensagemDeErro(erro) });
  }
  redirect(destino);
}
