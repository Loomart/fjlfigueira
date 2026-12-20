import { randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { artigos, categorias, encomendas, linhasEncomenda, movimentosStock, pagamentos } from "@/db/schema";
import type { Administrador } from "./auth/sessao";
import type { LinhaCarrinho } from "./carrinho";
import { fichaParaCompraOnline, fichaParaVendaBalcao } from "./clientes";
import { enviarEmail } from "./email";
import { prestadorAtual, type MetodoOnline } from "./pagamentos";
import type { Confirmacao, InstrucoesPagamento } from "./pagamentos/tipos";
import { formatarEuros, precoComIvaCentimos } from "./precos";
import { urlEncomenda } from "./site";
import { normalizarTelefone, telemovelValido } from "./validacao";

type Transacao = Parameters<Parameters<Db["transaction"]>[0]>[0];
type DbOuTransacao = Db | Transacao;

export type Encomenda = typeof encomendas.$inferSelect;
export type TipoMovimento = (typeof movimentosStock.$inferInsert)["tipo"];

export interface ItemResolvido {
  artigoId: number;
  codigo: string;
  nome: string;
  quantidade: number;
  precoSemIvaCentimos: number;
  taxaIva: number;
  precoComIvaCentimos: number;
  totalCentimos: number;
  stock: number;
  exigeOrcamentoPortes: boolean;
}

export function totalEncomenda(e: Pick<Encomenda, "subtotalCentimos" | "portesCentimos">): number {
  return e.subtotalCentimos + (e.portesCentimos ?? 0);
}

/** Lê os artigos do carrinho da base de dados (preços sempre atuais, só artigos à venda). */
export async function resolverCarrinho(
  db: DbOuTransacao,
  linhas: LinhaCarrinho[],
  opcoes: { soVisiveisOnline: boolean } = { soVisiveisOnline: true },
): Promise<{ itens: ItemResolvido[]; subtotalCentimos: number; temArtigosComOrcamento: boolean }> {
  if (linhas.length === 0) return { itens: [], subtotalCentimos: 0, temArtigosComOrcamento: false };
  const pai = sql<boolean>`coalesce((select c2.exige_orcamento_portes from categorias c2 where c2.id = ${categorias.paiId}), false)`;
  const encontrados = await db
    .select({
      id: artigos.id,
      codigo: artigos.codigo,
      nome: artigos.nome,
      preco: artigos.precoSemIvaCentimos,
      taxaIva: artigos.taxaIva,
      stock: artigos.stock,
      visivel: artigos.visivelOnline,
      ativo: artigos.ativo,
      orcamentoCategoria: categorias.exigeOrcamentoPortes,
      orcamentoPai: pai,
    })
    .from(artigos)
    .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
    .where(inArray(artigos.codigo, linhas.map((l) => l.codigo)));

  const itens: ItemResolvido[] = [];
  for (const linha of linhas) {
    const a = encontrados.find((x) => x.codigo === linha.codigo);
    if (!a || !a.ativo || a.preco <= 0 || (opcoes.soVisiveisOnline && !a.visivel)) continue;
    const unitario = precoComIvaCentimos(a.preco, a.taxaIva);
    itens.push({
      artigoId: a.id,
      codigo: a.codigo,
      nome: a.nome,
      quantidade: linha.quantidade,
      precoSemIvaCentimos: a.preco,
      taxaIva: a.taxaIva,
      precoComIvaCentimos: unitario,
      totalCentimos: unitario * linha.quantidade,
      stock: Number(a.stock),
      exigeOrcamentoPortes: Boolean(a.orcamentoCategoria) || Boolean(a.orcamentoPai),
    });
  }
  return {
    itens,
    subtotalCentimos: itens.reduce((soma, i) => soma + i.totalCentimos, 0),
    temArtigosComOrcamento: itens.some((i) => i.exigeOrcamentoPortes),
  };
}

/** Regista um movimento de stock e atualiza o stock do artigo, na mesma transação. */
export async function movimentarStock(
  tx: Transacao,
  artigoId: number,
  tipo: TipoMovimento,
  quantidade: number,
  referencia: string | null,
): Promise<void> {
  await tx.insert(movimentosStock).values({ artigoId, tipo, quantidade: String(quantidade), referencia });
  await tx
    .update(artigos)
    .set({ stock: sql`${artigos.stock} + ${String(quantidade)}`, atualizadoEm: new Date() })
    .where(eq(artigos.id, artigoId));
}

function novoToken(): string {
  return randomBytes(24).toString("base64url");
}

async function criarEncomendaBase(
  tx: Transacao,
  valores: Omit<typeof encomendas.$inferInsert, "numero" | "tokenAcesso">,
  itens: ItemResolvido[],
): Promise<Encomenda> {
  const temporario = `tmp-${novoToken()}`;
  const [criada] = await tx
    .insert(encomendas)
    .values({ ...valores, numero: temporario, tokenAcesso: novoToken() })
    .returning();
  const prefixo = valores.canal === "online" ? "W" : "B";
  const numero = `${prefixo}${new Date().getFullYear()}-${String(criada.id).padStart(6, "0")}`;
  const [final] = await tx.update(encomendas).set({ numero }).where(eq(encomendas.id, criada.id)).returning();
  await tx.insert(linhasEncomenda).values(
    itens.map((i) => ({
      encomendaId: final.id,
      artigoId: i.artigoId,
      codigo: i.codigo,
      nome: i.nome,
      quantidade: i.quantidade,
      precoSemIvaCentimos: i.precoSemIvaCentimos,
      taxaIva: i.taxaIva,
      precoComIvaCentimos: i.precoComIvaCentimos,
    })),
  );
  return final;
}

export interface DadosCliente {
  nome: string;
  email: string;
  telefone: string;
  nif: string;
  morada: string;
  codigoPostal: string;
  localidade: string;
  notas: string;
}

/** Encomenda do site. Com portes por orçamentar fica a aguardar orçamento; senão, a aguardar pagamento. */
export async function criarEncomendaOnline(
  db: Db,
  cliente: DadosCliente,
  itens: ItemResolvido[],
  entrega: { modo: "levantamento" | "local" | "transportadora"; portesCentimos: number | null },
): Promise<Encomenda> {
  if (itens.length === 0) throw new Error("O carrinho está vazio.");
  const subtotal = itens.reduce((s, i) => s + i.totalCentimos, 0);
  const encomenda = await db.transaction(async (tx) =>
    criarEncomendaBase(
      tx,
      {
        canal: "online",
        clienteId: await fichaParaCompraOnline(tx, {
          ...cliente,
          morada: entrega.modo === "levantamento" ? "" : cliente.morada,
        }),
        estado: entrega.portesCentimos === null ? "aguarda_orcamento" : "aguarda_pagamento",
        nome: cliente.nome,
        email: cliente.email,
        telefone: cliente.telefone || null,
        nif: cliente.nif || null,
        morada: entrega.modo === "levantamento" ? null : cliente.morada,
        codigoPostal: cliente.codigoPostal || null,
        localidade: cliente.localidade || null,
        modoEntrega: entrega.modo,
        portesCentimos: entrega.portesCentimos,
        subtotalCentimos: subtotal,
        notasCliente: cliente.notas || null,
      },
      itens,
    ),
  );

  await enviarEmail({
    para: encomenda.email ?? "",
    assunto: `Encomenda ${encomenda.numero} recebida`,
    texto:
      encomenda.estado === "aguarda_orcamento"
        ? `Recebemos a sua encomenda. Vamos calcular os portes e enviar-lhe o valor final para pagar.\nAcompanhe aqui: ${urlEncomenda(encomenda.tokenAcesso)}`
        : `Recebemos a sua encomenda. Total: ${formatarEuros(totalEncomenda(encomenda))}.\nPague e acompanhe aqui: ${urlEncomenda(encomenda.tokenAcesso)}`,
  });
  return encomenda;
}

/** Cria um pagamento no prestador para uma encomenda que aguarda pagamento. */
export async function iniciarPagamento(
  db: Db,
  encomenda: Encomenda,
  metodo: MetodoOnline,
  urlRetorno: string,
  telefone?: string,
): Promise<InstrucoesPagamento> {
  if (encomenda.estado !== "aguarda_pagamento" || encomenda.portesCentimos === null) {
    throw new Error("Esta encomenda não está a aguardar pagamento.");
  }
  const telemovel = normalizarTelefone(telefone ?? "");
  if (metodo === "mbway" && !telemovelValido(telemovel)) {
    throw new Error("Indique um número de telemóvel português para o MB WAY.");
  }
  const prestador = prestadorAtual();
  const valor = totalEncomenda(encomenda);
  const [pagamento] = await db
    .insert(pagamentos)
    .values({ encomendaId: encomenda.id, prestador: prestador.nome, metodo, valorCentimos: valor })
    .returning();

  const instrucoes = await prestador.criar({
    pagamentoId: pagamento.id,
    numeroEncomenda: encomenda.numero,
    valorCentimos: valor,
    metodo,
    email: encomenda.email ?? "",
    telefone: telemovel || undefined,
    urlRetorno,
  });

  const dados: Record<string, string> =
    instrucoes.tipo === "referencia"
      ? { entidade: instrucoes.entidade, referencia: instrucoes.referencia }
      : instrucoes.tipo === "mbway"
        ? { telefone: instrucoes.telefone }
        : { url: instrucoes.url };
  await db
    .update(pagamentos)
    .set({
      referenciaExterna: instrucoes.referenciaExterna,
      dados,
      expiraEm: instrucoes.tipo === "redirecionar" ? null : instrucoes.expiraEm,
      atualizadoEm: new Date(),
    })
    .where(eq(pagamentos.id, pagamento.id));
  await db.update(encomendas).set({ metodoPagamento: metodo, atualizadoEm: new Date() }).where(eq(encomendas.id, encomenda.id));
  return instrucoes;
}

/**
 * Trata a confirmação do prestador. É idempotente: a mesma notificação
 * recebida duas vezes não desconta o stock duas vezes.
 * Só depois de paga é que a encomenda entra na lista de vendas por faturar.
 */
export async function confirmarPagamento(db: Db, confirmacao: Confirmacao): Promise<"ok" | "ignorado"> {
  const resultado = await db.transaction(async (tx) => {
    const [pagamento] = await tx
      .select()
      .from(pagamentos)
      .where(eq(pagamentos.referenciaExterna, confirmacao.referenciaExterna))
      .for("update")
      .limit(1);
    if (!pagamento || pagamento.estado !== "pendente") return null;
    if (confirmacao.valorCentimos !== undefined && confirmacao.valorCentimos !== pagamento.valorCentimos) {
      throw new Error(`Valor pago diferente do esperado no pagamento ${pagamento.id}.`);
    }

    await tx
      .update(pagamentos)
      .set({ estado: confirmacao.estado, atualizadoEm: new Date() })
      .where(eq(pagamentos.id, pagamento.id));
    if (confirmacao.estado !== "pago") return null;

    const [encomenda] = await tx
      .update(encomendas)
      .set({ estado: "paga", pagaEm: new Date(), metodoPagamento: pagamento.metodo, atualizadoEm: new Date() })
      .where(and(eq(encomendas.id, pagamento.encomendaId), eq(encomendas.estado, "aguarda_pagamento")))
      .returning();
    if (!encomenda) return null;

    const linhas = await tx.select().from(linhasEncomenda).where(eq(linhasEncomenda.encomendaId, encomenda.id));
    for (const l of linhas) {
      await movimentarStock(tx, l.artigoId, "venda_online", -l.quantidade, encomenda.numero);
    }
    return encomenda;
  });

  if (!resultado) return "ignorado";
  await enviarEmail({
    para: resultado.email ?? "",
    assunto: `Pagamento recebido · encomenda ${resultado.numero}`,
    texto: `Recebemos o pagamento. Vamos preparar a sua encomenda e avisamos quando estiver pronta ou enviada.\nAcompanhe aqui: ${urlEncomenda(resultado.tokenAcesso)}`,
  });
  return "ok";
}

/** Venda ao balcão: fica paga e entregue de imediato, desconta o stock e entra nas vendas por faturar. */
export async function criarVendaBalcao(
  db: Db,
  admin: Administrador,
  itens: ItemResolvido[],
  dados: { metodo: "numerario" | "tpa" | "mbway" | "cartao" | "multibanco"; nif: string; nome: string },
): Promise<Encomenda> {
  if (itens.length === 0) throw new Error("A venda não tem artigos.");
  const subtotal = itens.reduce((s, i) => s + i.totalCentimos, 0);
  return db.transaction(async (tx) => {
    const venda = await criarEncomendaBase(
      tx,
      {
        canal: "balcao",
        estado: "entregue",
        clienteId: await fichaParaVendaBalcao(tx, dados.nif, dados.nome),
        nome: dados.nome || null,
        nif: dados.nif || null,
        modoEntrega: "levantamento",
        portesCentimos: 0,
        subtotalCentimos: subtotal,
        metodoPagamento: dados.metodo,
        pagaEm: new Date(),
        criadoPor: admin.id,
      },
      itens,
    );
    for (const i of itens) {
      await movimentarStock(tx, i.artigoId, "venda_balcao", -i.quantidade, venda.numero);
    }
    return venda;
  });
}

/** O responsável indica os portes de uma encomenda com orçamento; o cliente recebe o valor para pagar. */
export async function definirPortes(db: Db, id: number, portesCentimos: number) {
  const [e] = await db
    .update(encomendas)
    .set({ portesCentimos, estado: "aguarda_pagamento", atualizadoEm: new Date() })
    .where(and(eq(encomendas.id, id), eq(encomendas.estado, "aguarda_orcamento")))
    .returning();
  if (!e) throw new Error("A encomenda já não está a aguardar orçamento.");
  await enviarEmail({
    para: e.email ?? "",
    assunto: `Portes da encomenda ${e.numero}`,
    texto: `Os portes são ${formatarEuros(portesCentimos)}. Total a pagar: ${formatarEuros(totalEncomenda(e))}.\nPode pagar aqui: ${urlEncomenda(e.tokenAcesso)}`,
  });
  return e;
}

export async function marcarFaturada(db: Db, id: number, numeroFatura: string): Promise<void> {
  const numero = numeroFatura.trim();
  if (!numero) throw new Error("Indique o número da fatura.");
  const [repetida] = await db
    .select({ numero: encomendas.numero })
    .from(encomendas)
    .where(sql`upper(${encomendas.numeroFatura}) = upper(${numero})`)
    .limit(1);
  if (repetida) throw new Error(`A fatura ${numero} já foi associada à venda ${repetida.numero}. Verifique o número.`);
  const [e] = await db
    .update(encomendas)
    .set({ numeroFatura: numero, faturadaEm: new Date(), atualizadoEm: new Date() })
    .where(and(eq(encomendas.id, id), sql`${encomendas.pagaEm} is not null`))
    .returning({ id: encomendas.id });
  if (!e) throw new Error("Só se fatura uma venda depois de paga.");
}

const TEXTOS_ESTADO = {
  pronta_levantamento: { assunto: "pronta para levantar", texto: "A sua encomenda está pronta. Pode levantá-la na loja." },
  enviada: { assunto: "enviada", texto: "A sua encomenda foi enviada." },
} as const;

export async function mudarEstado(
  db: Db,
  id: number,
  estado: "pronta_levantamento" | "enviada" | "entregue",
  numeroSeguimento?: string,
): Promise<void> {
  const [e] = await db
    .update(encomendas)
    .set({ estado, numeroSeguimento: numeroSeguimento || null, atualizadoEm: new Date() })
    .where(and(eq(encomendas.id, id), sql`${encomendas.pagaEm} is not null`))
    .returning();
  if (!e) throw new Error("Só se avança uma encomenda depois de paga.");
  if (estado in TEXTOS_ESTADO) {
    const t = TEXTOS_ESTADO[estado as keyof typeof TEXTOS_ESTADO];
    await enviarEmail({
      para: e.email ?? "",
      assunto: `Encomenda ${e.numero} ${t.assunto}`,
      texto: t.texto + (numeroSeguimento ? `\nNúmero de seguimento: ${numeroSeguimento}` : "") + `\n${urlEncomenda(e.tokenAcesso)}`,
    });
  }
}

/** Cancela uma encomenda. Se já estava paga, repõe o stock (o reembolso faz-se no prestador). */
export async function cancelar(db: Db, id: number): Promise<{ eraPaga: boolean }> {
  return db.transaction(async (tx) => {
    const [e] = await tx.select().from(encomendas).where(eq(encomendas.id, id)).for("update");
    if (!e || e.estado === "cancelada") throw new Error("Encomenda não encontrada ou já cancelada.");
    if (e.numeroFatura) throw new Error("Esta venda já foi faturada: anule primeiro a fatura no programa de faturação.");
    await tx.update(encomendas).set({ estado: "cancelada", atualizadoEm: new Date() }).where(eq(encomendas.id, id));
    const eraPaga = e.pagaEm !== null;
    if (eraPaga) {
      const linhas = await tx.select().from(linhasEncomenda).where(eq(linhasEncomenda.encomendaId, id));
      for (const l of linhas) await movimentarStock(tx, l.artigoId, "acerto", l.quantidade, `Cancelamento ${e.numero}`);
    }
    return { eraPaga };
  });
}
