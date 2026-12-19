import type { Metadata } from "next";
import Link from "next/link";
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
  const listaFotos = await db.select().from(fotos).where(eq(fotos.artigoId, artigo.id)).orderBy(asc(fotos.ordem), asc(fotos.id));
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
            {" › "}
            <Link href={`/?categoria=${artigo.categoriaPaiSlug}`}>{artigo.categoriaPai}</Link>
          </>
        ) : null}
        {artigo.categoria ? (
          <>
            {" › "}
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
          <h1>{artigo.nome}</h1>
          <p className="discreto">
            {artigo.marca ? `${artigo.marca} · ` : ""}Ref. {artigo.codigo}
          </p>
          <p className={styles.preco}>{formatarEuros(preco)}</p>
          <p className="discreto">IVA incluído ({artigo.taxaIva}%)</p>
          <p className={estado === "sob_encomenda" ? styles.aviso : undefined}>
            <strong>{textoEstadoStock[estado]}</strong>
            {estado === "sob_encomenda" ? ". Encomendamos ao fornecedor e avisamos quando chegar." : null}
          </p>
          {artigo.orcamento || artigo.orcamentoPai ? (
            <p className="discreto">
              Artigo de grande volume: o envio tem orçamento de portes. Pode levantar na loja sem custos.
            </p>
          ) : null}
          <form action={adicionarAoCarrinho.bind(null, artigo.codigo)} className="em-linha">
            <label htmlFor="quantidade">Quantidade</label>
            <input id="quantidade" name="quantidade" type="number" min={1} max={999} defaultValue={1} style={{ width: 80 }} />
            <button type="submit" className="principal">
              Adicionar ao carrinho
            </button>
          </form>
          {artigo.descricao ? <div className={styles.descricao}>{artigo.descricao}</div> : null}
        </div>
      </div>
    </main>
  );
}
