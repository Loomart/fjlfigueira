import type { Metadata } from "next";
import Link from "next/link";
import { asc, inArray } from "drizzle-orm";
import { obterDb } from "@/db";
import { fotos } from "@/db/schema";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import { PassosCompra } from "@/components/PassosCompra";
import { Preco } from "@/components/Preco";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { resolverCarrinho } from "@/lib/vendas";
import { mudarQuantidade, remover } from "./acoes";
import styles from "./carrinho.module.css";

export const metadata: Metadata = { title: "Carrinho" };

export default async function Carrinho({ searchParams }: { searchParams: Parametros }) {
  const parametros = await searchParams;
  const db = obterDb();
  const linhas = await carrinhoAtual();
  const { itens, subtotalCentimos } = await resolverCarrinho(db, linhas);
  const unidades = itens.reduce((soma, i) => soma + i.quantidade, 0);
  const listaFotos =
    itens.length > 0
      ? await db
          .select({ artigoId: fotos.artigoId, ficheiro: fotos.ficheiro })
          .from(fotos)
          .where(
            inArray(
              fotos.artigoId,
              itens.map((i) => i.artigoId),
            ),
          )
          .orderBy(asc(fotos.ordem), asc(fotos.id))
      : [];
  const foto = (artigoId: number) => listaFotos.find((f) => f.artigoId === artigoId)?.ficheiro ?? null;
  const ok = primeiro(parametros.ok);
  const erro = primeiro(parametros.erro);

  return (
    <main className={styles.pagina}>
      {itens.length > 0 ? <PassosCompra atual={1} /> : null}
      {ok ? (
        <div className={styles.confirmacao} role="status">
          <span className={styles.vistoGrande} aria-hidden="true">
            ✓
          </span>
          <strong>{ok}</strong>
        </div>
      ) : null}
      {erro ? (
        <p className="mensagem erro" role="alert">
          {erro}
        </p>
      ) : null}

      <div className={styles.grelha}>
        <section className={styles.lista}>
          <h1>Carrinho</h1>
          {linhas.length > itens.length ? (
            <p className="mensagem">Alguns artigos do carrinho já não estão à venda e foram retirados.</p>
          ) : null}
          {itens.length === 0 ? (
            <div className={styles.vazio}>
              <p>O seu carrinho está vazio.</p>
              <Link href="/" className="botao principal">
                Ver artigos
              </Link>
            </div>
          ) : (
            <>
              <p className={styles.cabecalhoPreco}>Preço</p>
              <ul>
                {itens.map((i) => {
                  const href = `/produto/${encodeURIComponent(i.codigo)}`;
                  return (
                    <li key={i.codigo} className={styles.item}>
                      <Link href={href} className={styles.itemImagem} tabIndex={-1} aria-hidden="true">
                        <ImagemArtigo ficheiro={foto(i.artigoId)} nome={i.nome} className={styles.imagem} />
                      </Link>
                      <div className={styles.itemInfo}>
                        <Link href={href} className={styles.itemNome}>
                          {i.nome}
                        </Link>
                        <span className={i.stock >= i.quantidade ? styles.emStock : styles.encomenda}>
                          {i.stock >= i.quantidade ? "Em stock" : "Sob encomenda (parte ou toda a quantidade)"}
                        </span>
                        <span className={styles.unitario}>{formatarEuros(i.precoComIvaCentimos)} / unidade</span>
                        <div className={styles.itemAcoes}>
                          <form action={mudarQuantidade.bind(null, i.codigo)} className={styles.quantidade}>
                            <label htmlFor={`qtd-${i.codigo}`}>Qtd:</label>
                            <input
                              id={`qtd-${i.codigo}`}
                              name="quantidade"
                              type="number"
                              min={0}
                              max={999}
                              defaultValue={i.quantidade}
                            />
                            <button type="submit">Atualizar</button>
                          </form>
                          <span className={styles.separador} aria-hidden="true">
                            |
                          </span>
                          <form action={remover.bind(null, i.codigo)}>
                            <button type="submit" className={styles.ligacao} aria-label={`Eliminar ${i.nome}`}>
                              Eliminar
                            </button>
                          </form>
                        </div>
                      </div>
                      <div className={styles.itemPreco}>
                        <Preco centimos={i.totalCentimos} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className={styles.subtotalLista}>
                Subtotal ({unidades} {unidades === 1 ? "artigo" : "artigos"}):{" "}
                <strong>{formatarEuros(subtotalCentimos)}</strong>
              </p>
            </>
          )}
        </section>

        {itens.length > 0 ? (
          <aside className={styles.resumo} aria-label="Resumo">
            <p className={styles.portesGratis}>
              <span aria-hidden="true">✓</span> Levantamento na loja sem custos de envio.
            </p>
            <p className={styles.subtotal}>
              Subtotal ({unidades} {unidades === 1 ? "artigo" : "artigos"}):{" "}
              <strong>{formatarEuros(subtotalCentimos)}</strong>
            </p>
            <p className={styles.nota}>IVA incluído. Os portes calculam-se no passo seguinte.</p>
            <Link className={`botao principal ${styles.finalizar}`} href="/checkout">
              Finalizar compra
            </Link>
            <Link className={styles.continuar} href="/">
              Continuar a comprar
            </Link>
          </aside>
        ) : null}
      </div>
    </main>
  );
}
