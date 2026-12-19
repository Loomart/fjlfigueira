import type { Metadata } from "next";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { obterDb } from "@/db";
import { artigos, categorias, fotos } from "@/db/schema";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import { adicionarAoCarrinho } from "../../carrinho/acoes";
import styles from "./produto.module.css";

type Props = { params: Promise<{ codigo: string }> };

async function obterArtigo(codigo: string) {
  const db = obterDb();
  const pai = alias(categorias, "pai");
  const [artigo] = await db
    .select({
      id: artigos.id,
      codigo: artigos.codigo,
      nome: artigos.nome,
      descricao: artigos.descricao,
      marca: artigos.marca,
      precoSemIvaCentimos: artigos.precoSemIvaCentimos,
      taxaIva: artigos.taxaIva,
      stock: artigos.stock,
      unidade: artigos.unidade,
      categoria: categorias.nome,
      categoriaSlug: categorias.slug,
      categoriaPai: pai.nome,
      categoriaPaiSlug: pai.slug,
      orcamento: categorias.exigeOrcamentoPortes,
      orcamentoPai: pai.exigeOrcamentoPortes,
    })
    .from(artigos)
    .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
    .leftJoin(pai, eq(categorias.paiId, pai.id))
    .where(and(eq(artigos.codigo, codigo), eq(artigos.visivelOnline, true), eq(artigos.ativo, true)))
    .limit(1);
  if (!artigo) return null;
  const listaFotos = await db
    .select()
    .from(fotos)
    .where(eq(fotos.artigoId, artigo.id))
    .orderBy(asc(fotos.ordem), asc(fotos.id));
  return { ...artigo, fotos: listaFotos };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artigo = await obterArtigo(decodeURIComponent((await params).codigo));
  return { title: artigo ? `${artigo.nome} · Loja online` : "Artigo não encontrado" };
}

export default async function Produto({ params }: Props) {
  const artigo = await obterArtigo(decodeURIComponent((await params).codigo));
  if (!artigo) notFound();
  const estado = estadoStock(Number(artigo.stock));
  const preco = precoComIvaCentimos(artigo.precoSemIvaCentimos, artigo.taxaIva);

  return (
    <main className="contentor">
      <nav className={styles.migalhas} aria-label="Caminho">
        <Link href="/">Início</Link>
        {artigo.categoriaPai ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/?categoria=${artigo.categoriaPaiSlug}`}>{artigo.categoriaPai}</Link>
          </>
        ) : null}
        {artigo.categoria ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/?categoria=${artigo.categoriaSlug}`}>{artigo.categoria}</Link>
          </>
        ) : null}
      </nav>
      <div className={styles.produto}>
        <div className={styles.galeria}>
          <ImagemArtigo ficheiro={artigo.fotos[0]?.ficheiro ?? null} nome={artigo.nome} className={styles.principal} />
          {artigo.fotos.length > 1 ? (
            <ul className={styles.miniaturas}>
              {artigo.fotos.slice(1).map((f) => (
                <li key={f.id}>
                  <a href={`/imagens/${f.ficheiro}`} target="_blank" rel="noopener">
                    <ImagemArtigo ficheiro={f.ficheiro} nome={artigo.nome} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className={styles.info}>
          <p className={styles.sobretitulo}>{artigo.categoria ?? artigo.categoriaPai ?? "\u00a0"}</p>
          <h1>{artigo.nome}</h1>
          <p className="discreto">
            {artigo.marca ? `${artigo.marca} · ` : ""}Ref. {artigo.codigo}
          </p>
          <div className={styles.compra}>
            <p className={styles.preco}>{formatarEuros(preco)}</p>
            <p className={styles.iva}>IVA incluído ({artigo.taxaIva}%)</p>
            <p className={`${styles.stock} ${styles[`stock_${estado}`]}`}>
              <strong>{textoEstadoStock[estado]}</strong>
              {estado === "sob_encomenda" ? <span>Encomendamos ao fornecedor e avisamos quando chegar.</span> : null}
            </p>
            <form action={adicionarAoCarrinho.bind(null, artigo.codigo)} className={styles.adicionar}>
              <label htmlFor="quantidade" className={styles.escondido}>
                Quantidade
              </label>
              <input id="quantidade" name="quantidade" type="number" min={1} max={999} defaultValue={1} />
              <button type="submit" className="principal">
                <Icone nome="carrinho" tamanho={18} /> Adicionar ao carrinho
              </button>
            </form>
            <ul className={styles.garantias}>
              <li>
                <Icone nome="camiao" tamanho={17} /> Envio para todo o país
              </li>
              <li>
                <Icone nome="loja" tamanho={17} /> Levantamento grátis na loja
              </li>
              <li>
                <Icone nome="telemovel" tamanho={17} /> MB WAY, cartão ou Multibanco
              </li>
            </ul>
            {artigo.orcamento || artigo.orcamentoPai ? (
              <p className={styles.nota}>
                <Icone nome="alerta" tamanho={16} /> Artigo de grande volume: o envio tem orçamento de portes. Pode
                levantar na loja sem custos.
              </p>
            ) : null}
          </div>
          {artigo.descricao ? (
            <section className={styles.descricao}>
              <h2>Descrição</h2>
              <div>{artigo.descricao}</div>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
