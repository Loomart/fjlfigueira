"use server";

import { and, eq, ilike, or, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { obterDb } from "@/db";
import { artigos } from "@/db/schema";
import { exigirAdministrador, registar } from "@/lib/auth/sessao";
import { adicionar, alterarQuantidade, escreverCarrinho, lerCarrinho, type LinhaCarrinho } from "@/lib/carrinho";
import { campo, inteiro, mensagemDeErro, voltar } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { criarVendaBalcao, resolverCarrinho, totalEncomenda } from "@/lib/vendas";

const COOKIE = "balcao";
const CAMINHO = "/admin/balcao";

export async function lerVendaAtual(): Promise<LinhaCarrinho[]> {
  return lerCarrinho((await cookies()).get(COOKIE)?.value);
}

async function gravar(linhas: LinhaCarrinho[]) {
  (await cookies()).set(COOKIE, escreverCarrinho(linhas), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 12 * 3600,
  });
}

/** Leitura do código de barras (ou código do artigo, ou parte do nome). */
export async function adicionarAoBalcao(dados: FormData) {
  await exigirAdministrador();
  const termo = campo(dados, "codigo", 100);
  const quantidade = Math.max(1, inteiro(dados, "quantidade") ?? 1);
  if (!termo) voltar(CAMINHO, {});
  const db = obterDb();
  const exatos = await db
    .select({ codigo: artigos.codigo })
    .from(artigos)
    .where(
      and(
        eq(artigos.ativo, true),
        or(eq(artigos.codigoBarras, termo), sql`upper(${artigos.codigo}) = upper(${termo})`),
      ),
    )
    .limit(2);
  if (exatos.length === 1) {
    await gravar(adicionar(await lerVendaAtual(), exatos[0].codigo, quantidade));
    voltar(CAMINHO, {});
  }
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(artigos)
    .where(and(eq(artigos.ativo, true), ilike(artigos.nome, `%${termo.replace(/[%_]/g, "")}%`)));
  if (n === 0) voltar(CAMINHO, { erro: `Nenhum artigo encontrado para “${termo}”.` });
  voltar(`${CAMINHO}?procura=${encodeURIComponent(termo)}`, {});
}

export async function adicionarCodigo(codigo: string) {
  await exigirAdministrador();
  await gravar(adicionar(await lerVendaAtual(), codigo, 1));
  voltar(CAMINHO, {});
}

export async function mudarQuantidadeBalcao(codigo: string, dados: FormData) {
  await exigirAdministrador();
  await gravar(alterarQuantidade(await lerVendaAtual(), codigo, inteiro(dados, "quantidade") ?? 0));
  voltar(CAMINHO, {});
}

export async function limparBalcao() {
  await exigirAdministrador();
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  voltar(CAMINHO, {});
}

export async function finalizarVenda(dados: FormData) {
  const admin = await exigirAdministrador();
  const metodo = campo(dados, "metodo") as "numerario" | "tpa" | "mbway";
  let resumo = "";
  try {
    if (!["numerario", "tpa", "mbway"].includes(metodo)) throw new Error("Escolha a forma de pagamento.");
    const nif = campo(dados, "nif", 20).replace(/\s/g, "");
    if (nif && !/^\d{9}$/.test(nif)) throw new Error("O NIF tem de ter 9 dígitos.");
    const db = obterDb();
    const { itens } = await resolverCarrinho(db, await lerVendaAtual(), { soVisiveisOnline: false });
    const venda = await criarVendaBalcao(db, admin, itens, { metodo, nif, nome: campo(dados, "nome", 200) });
    await registar(admin, "venda ao balcão", `${venda.numero}: ${formatarEuros(totalEncomenda(venda))}`);
    resumo = `Venda ${venda.numero} registada (${formatarEuros(totalEncomenda(venda))}). Já está na lista de vendas por faturar.`;
  } catch (erro) {
    voltar(CAMINHO, { erro: mensagemDeErro(erro) });
  }
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  voltar(CAMINHO, { ok: resumo });
}
