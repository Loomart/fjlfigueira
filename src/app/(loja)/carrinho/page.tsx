import type { Metadata } from "next";
import Link from "next/link";
import { obterDb } from "@/db";
import { Mensagem } from "@/components/Mensagem";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import type { Parametros } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { resolverCarrinho } from "@/lib/vendas";
import { mudarQuantidade, remover } from "./acoes";

export const metadata: Metadata = { title: "Carrinho · Loja online" };

export default async function Carrinho({ searchParams }: { searchParams: Parametros }) {
  const parametros = await searchParams;
  const linhas = await carrinhoAtual();
  const { itens, subtotalCentimos } = await resolverCarrinho(obterDb(), linhas);

  return (
    <main className="contentor">
      <h1>Carrinho</h1>
      <Mensagem parametros={parametros} />
      {linhas.length > itens.length ? (
        <p className="mensagem">Alguns artigos do carrinho já não estão à venda e foram retirados.</p>
      ) : null}
      {itens.length === 0 ? (
        <p>
          O carrinho está vazio. <Link href="/">Ver artigos</Link>
        </p>
      ) : (
        <>
          <table className="tabela">
            <thead>
              <tr>
                <th>Artigo</th>
                <th className="num">Preço</th>
                <th>Quantidade</th>
                <th className="num">Total</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {itens.map((i) => {
                return (
                  <tr key={i.codigo}>
                    <td>
                      <Link href={`/produto/${encodeURIComponent(i.codigo)}`}>{i.nome}</Link>
                      <br />
                      <span className="discreto" style={{ fontSize: "0.85rem" }}>
                        {i.stock >= i.quantidade ? "Disponível" : "Sob encomenda (parte ou toda a quantidade)"}
                      </span>
                    </td>
                    <td className="num">{formatarEuros(i.precoComIvaCentimos)}</td>
                    <td>
                      <form action={mudarQuantidade.bind(null, i.codigo)} className="em-linha">
                        <input
                          name="quantidade"
                          type="number"
                          min={0}
                          max={999}
                          defaultValue={i.quantidade}
                          aria-label={`Quantidade de ${i.nome}`}
                          style={{ width: 70 }}
                        />
                        <button type="submit">Atualizar</button>
                      </form>
                    </td>
                    <td className="num">{formatarEuros(i.totalCentimos)}</td>
                    <td>
                      <form action={remover.bind(null, i.codigo)}>
                        <button type="submit" aria-label={`Retirar ${i.nome}`}>
                          Retirar
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={3}>Subtotal (IVA incluído)</th>
                <th className="num">{formatarEuros(subtotalCentimos)}</th>
                <th />
              </tr>
            </tfoot>
          </table>
          <p className="discreto">Os portes calculam-se no passo seguinte. O levantamento na loja é grátis.</p>
          <p className="em-linha">
            <Link className="botao" href="/">
              Continuar a comprar
            </Link>
            <Link className="botao principal" href="/checkout">
              Finalizar compra
            </Link>
          </p>
        </>
      )}
    </main>
  );
}
