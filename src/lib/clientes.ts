import { and, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { clientes, encomendas } from "@/db/schema";
import { codigoPostalValido } from "./portes";
import { emailValido, nifValido, normalizarTelefone, telemovelValido } from "./validacao";

type Transacao = Parameters<Parameters<Db["transaction"]>[0]>[0];
type DbOuTransacao = Db | Transacao;

export type Cliente = typeof clientes.$inferSelect;

/** Estados em que a encomenda ainda não saiu da loja: a morada ainda pode ser corrigida. */
export const ESTADOS_POR_ENVIAR = ["aguarda_orcamento", "aguarda_pagamento", "paga", "pronta_levantamento"] as const;

export function porEnviar(estado: string): boolean {
  return (ESTADOS_POR_ENVIAR as readonly string[]).includes(estado);
}

export interface DadosFicha {
  nome: string;
  email: string;
  telefone: string;
  nif: string;
  morada: string;
  codigoPostal: string;
  localidade: string;
}

/** Limpa e valida os dados de uma ficha (ou de uma encomenda) escritos na gestão. */
export function validarDados(d: DadosFicha): DadosFicha {
  const limpo: DadosFicha = {
    nome: d.nome.trim(),
    email: d.email.trim().toLowerCase(),
    telefone: normalizarTelefone(d.telefone.trim()),
    nif: d.nif.replace(/\s/g, ""),
    morada: d.morada.trim(),
    codigoPostal: d.codigoPostal.trim(),
    localidade: d.localidade.trim(),
  };
  if (!limpo.nome) throw new Error("Indique o nome do cliente.");
  if (limpo.email && !emailValido(limpo.email)) throw new Error("O email não é válido.");
  if (limpo.telefone && !telemovelValido(limpo.telefone) && !/^2\d{8}$/.test(limpo.telefone)) {
    throw new Error("O número de telefone não parece válido.");
  }
  if (limpo.nif && !nifValido(limpo.nif)) throw new Error("O NIF não é válido.");
  if (limpo.codigoPostal && !codigoPostalValido(limpo.codigoPostal)) {
    throw new Error("Indique o código postal no formato 0000-000.");
  }
  return limpo;
}

const vazioANull = (v: string) => v || null;

function paraColunas(d: DadosFicha) {
  return {
    nome: d.nome,
    email: vazioANull(d.email),
    telefone: vazioANull(d.telefone),
    nif: vazioANull(d.nif),
    morada: vazioANull(d.morada),
    codigoPostal: vazioANull(d.codigoPostal),
    localidade: vazioANull(d.localidade),
  };
}

function erroEmailRepetido(erro: unknown): never {
  const codigo = (e: unknown) => (e && typeof e === "object" && "code" in e ? e.code : undefined);
  if (codigo(erro) === "23505" || codigo((erro as { cause?: unknown })?.cause) === "23505") {
    throw new Error("Já existe outra ficha de cliente com esse email.");
  }
  throw erro;
}

/**
 * Compra no site: liga a encomenda à ficha com o mesmo email, ou cria uma.
 * Numa ficha que já existe só se preenchem os campos vazios: o que a loja
 * corrigiu à mão não é apagado pelo que o cliente escreve na compra seguinte.
 */
export async function fichaParaCompraOnline(tx: DbOuTransacao, d: DadosFicha): Promise<number> {
  const email = d.email.trim().toLowerCase();
  const colunas = paraColunas({ ...d, email });
  await tx.insert(clientes).values(colunas).onConflictDoNothing({ target: clientes.email });
  const [ficha] = await tx.select().from(clientes).where(eq(clientes.email, email)).limit(1);
  const emFalta = Object.fromEntries(
    (["telefone", "nif", "morada", "codigoPostal", "localidade"] as const)
      .filter((c) => !ficha[c] && colunas[c])
      .map((c) => [c, colunas[c]]),
  );
  if (Object.keys(emFalta).length) {
    await tx.update(clientes).set({ ...emFalta, atualizadoEm: new Date() }).where(eq(clientes.id, ficha.id));
  }
  return ficha.id;
}

/** Venda ao balcão com NIF: liga à ficha com esse NIF, ou cria uma. Sem NIF não há ficha. */
export async function fichaParaVendaBalcao(tx: DbOuTransacao, nif: string, nome: string): Promise<number | null> {
  const n = nif.replace(/\s/g, "");
  if (!n) return null;
  const [existente] = await tx.select({ id: clientes.id }).from(clientes).where(eq(clientes.nif, n)).orderBy(clientes.id).limit(1);
  if (existente) return existente.id;
  const [criada] = await tx
    .insert(clientes)
    .values({ nome: nome.trim() || `Cliente ${n}`, nif: n })
    .returning({ id: clientes.id });
  return criada.id;
}

export async function criarFicha(db: Db, dados: DadosFicha, notas: string): Promise<number> {
  const d = validarDados(dados);
  try {
    const [criada] = await db
      .insert(clientes)
      .values({ ...paraColunas(d), notas: notas || null })
      .returning({ id: clientes.id });
    return criada.id;
  } catch (erro) {
    erroEmailRepetido(erro);
  }
}

/**
 * Copia contactos e morada para as encomendas do cliente que ainda não saíram
 * da loja. A morada só vai para as que são para entregar (não para levantamento);
 * nome e NIF não mudam numa venda que já tem fatura passada.
 */
async function aplicarAsEncomendas(tx: DbOuTransacao, clienteId: number, d: DadosFicha, so?: number): Promise<number> {
  const base = and(
    eq(encomendas.clienteId, clienteId),
    eq(encomendas.canal, "online"),
    inArray(encomendas.estado, [...ESTADOS_POR_ENVIAR]),
    so ? eq(encomendas.id, so) : undefined,
  );
  const agora = new Date();
  const c = paraColunas(d);
  const alteradas = await tx
    .update(encomendas)
    .set({ email: c.email, telefone: c.telefone, atualizadoEm: agora })
    .where(base)
    .returning({ id: encomendas.id });
  await tx
    .update(encomendas)
    .set({ morada: c.morada, codigoPostal: c.codigoPostal, localidade: c.localidade })
    .where(and(base, or(isNull(encomendas.modoEntrega), ne(encomendas.modoEntrega, "levantamento"))));
  await tx
    .update(encomendas)
    .set({ nome: c.nome, nif: c.nif })
    .where(and(base, isNull(encomendas.numeroFatura)));
  return alteradas.length;
}

/** Guarda a ficha e, se pedido, corrige também as encomendas ainda por enviar. Devolve quantas foram corrigidas. */
export async function guardarFicha(
  db: Db,
  id: number,
  dados: DadosFicha,
  notas: string,
  aplicarEncomendas: boolean,
): Promise<number> {
  const d = validarDados(dados);
  try {
    return await db.transaction(async (tx) => {
      const [f] = await tx
        .update(clientes)
        .set({ ...paraColunas(d), notas: notas || null, atualizadoEm: new Date() })
        .where(eq(clientes.id, id))
        .returning({ id: clientes.id });
      if (!f) throw new Error("Cliente não encontrado.");
      return aplicarEncomendas ? aplicarAsEncomendas(tx, id, d) : 0;
    });
  } catch (erro) {
    erroEmailRepetido(erro);
  }
}

/**
 * Corrige os dados de uma encomenda do site que ainda não saiu da loja e,
 * se pedido, também a ficha do cliente (que é criada se ainda não existir).
 */
export async function corrigirEncomenda(
  db: Db,
  encomendaId: number,
  dados: DadosFicha,
  atualizarFicha: boolean,
): Promise<{ mudouCodigoPostal: boolean }> {
  const d = validarDados(dados);
  if (!d.email) throw new Error("Uma encomenda do site precisa de email: é para lá que vão os avisos.");
  try {
    return await db.transaction(async (tx) => {
      const [e] = await tx.select().from(encomendas).where(eq(encomendas.id, encomendaId)).for("update");
      if (!e || e.canal !== "online" || !porEnviar(e.estado)) {
        throw new Error("Só se corrigem os dados de encomendas do site que ainda não foram enviadas nem entregues.");
      }
      const paraEntregar = e.modoEntrega !== "levantamento";
      if (paraEntregar && (!d.morada || !d.localidade || !d.codigoPostal)) {
        throw new Error("Indique a morada, o código postal e a localidade de entrega.");
      }
      let clienteId: number | null = e.clienteId;
      if (atualizarFicha) {
        if (!clienteId) {
          clienteId = await fichaParaCompraOnline(tx, d);
          await tx.update(encomendas).set({ clienteId }).where(eq(encomendas.id, e.id));
        }
        await tx
          .update(clientes)
          .set({ ...paraColunas(d), atualizadoEm: new Date() })
          .where(eq(clientes.id, clienteId));
      }
      const c = paraColunas(d);
      await tx
        .update(encomendas)
        .set({
          email: c.email,
          telefone: c.telefone,
          ...(paraEntregar ? { morada: c.morada, codigoPostal: c.codigoPostal, localidade: c.localidade } : {}),
          ...(e.numeroFatura ? {} : { nome: c.nome, nif: c.nif }),
          atualizadoEm: new Date(),
        })
        .where(eq(encomendas.id, e.id));
      return { mudouCodigoPostal: paraEntregar && (e.codigoPostal ?? "") !== d.codigoPostal };
    });
  } catch (erro) {
    erroEmailRepetido(erro);
  }
}

/** Apaga a ficha (por exemplo, a pedido do cliente). As encomendas ficam, com os dados de cada uma. */
export async function apagarFicha(db: Db, id: number): Promise<void> {
  await db.delete(clientes).where(eq(clientes.id, id));
}

/** Número de encomendas e data da última, por cliente. */
export const resumoCompras = {
  encomendas: sql<number>`(select count(*)::int from encomendas e where e.cliente_id = ${clientes.id} and e.estado <> 'cancelada')`,
  ultima: sql<Date | null>`(select max(e.criado_em) from encomendas e where e.cliente_id = ${clientes.id})`,
};
