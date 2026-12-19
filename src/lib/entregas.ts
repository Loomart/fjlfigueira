import type { Db } from "@/db";
import { zonasPortes } from "@/db/schema";
import { opcoesEntrega, type OpcaoEntrega } from "./portes";
import type { LinhaCarrinho } from "./carrinho";
import { resolverCarrinho } from "./vendas";

/** Carrinho com preços atuais e as opções de entrega para um código postal. */
export async function carrinhoComEntregas(db: Db, linhas: LinhaCarrinho[], codigoPostal: string) {
  const carrinho = await resolverCarrinho(db, linhas);
  const zonas = await db.select().from(zonasPortes);
  const opcoes: OpcaoEntrega[] = opcoesEntrega({
    zonas,
    codigoPostal,
    subtotalCentimos: carrinho.subtotalCentimos,
    temArtigosComOrcamento: carrinho.temArtigosComOrcamento,
  });
  return { ...carrinho, opcoes };
}
