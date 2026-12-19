import { cookies } from "next/headers";
import { COOKIE_CARRINHO, lerCarrinho, type LinhaCarrinho } from "./carrinho";

/** Linhas do carrinho do visitante atual (cookie). */
export async function carrinhoAtual(): Promise<LinhaCarrinho[]> {
  return lerCarrinho((await cookies()).get(COOKIE_CARRINHO)?.value);
}
