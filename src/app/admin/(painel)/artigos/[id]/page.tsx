import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos, fotos, movimentosStock } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { opcoesCategorias } from "@/lib/admin";
import { TAMANHO_MAXIMO_MB } from "@/lib/armazenamento";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { formatarData, formatarQuantidade, TIPOS_MOVIMENTO } from "@/lib/rotulos";
import { acertoStock, apagarFoto, carregarFotos, entradaStock, fotoPrincipal, guardarArtigo } from "../acoes";
import { FormularioArtigo } from "../FormularioArtigo";

export default async function EditarArtigo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Parametros;
}) {
  await exigirAdministrador();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const parametros = await searchParams;
  const db = obterDb();
  const [artigo] = await db.select().from(artigos).where(eq(artigos.id, id)).limit(1);
  if (!artigo) notFound();
  const [categorias, listaFotos, movimentos] = await Promise.all([
    opcoesCategorias(db),
    db.select().from(fotos).where(eq(fotos.artigoId, id)).orderBy(asc(fotos.ordem), asc(fotos.id)),
    db.select().from(movimentosStock).where(eq(movimentosStock.artigoId, id)).orderBy(desc(movimentosStock.id)).limit(30),
  ]);

  return (
    <>
      <p>
        <Link href="/admin/artigos">← Artigos</Link>
      </p>
      <h1>
        {artigo.nome} <span className="discreto">· {artigo.codigo}</span>
      </h1>
      <p className="discreto">
        Descrição original: {artigo.descricaoOriginal} · Preço no site:{" "}
        {formatarEuros(precoComIvaCentimos(artigo.precoSemIvaCentimos, artigo.taxaIva))} com IVA
        {artigo.visivelOnline && artigo.ativo ? (
          <>
            {" · "}
            <Link href={`/produto/${encodeURIComponent(artigo.codigo)}`}>ver no site</Link>
          </>
        ) : null}
      </p>
      <Mensagem parametros={parametros} />

      <section className="caixa">
        <h2>Stock: {formatarQuantidade(artigo.stock)}</h2>
        <div className="em-linha" style={{ alignItems: "flex-start", gap: 32 }}>
          <form action={entradaStock.bind(null, id)} className="formulario">
            <strong>Entrada de mercadoria</strong>
            <label>
              Quantidade recebida
              <input name="quantidade" inputMode="decimal" required style={{ width: 120 }} />
            </label>
            <label>
              Referência (ex.: guia ou fatura do fornecedor)
              <input name="referencia" />
            </label>
            <div>
              <button type="submit" className="principal">
                Registar entrada
              </button>
            </div>
          </form>
          <form action={acertoStock.bind(null, id)} className="formulario">
            <strong>Acerto (depois de contar)</strong>
            <label>
              Stock real contado
              <input name="contado" inputMode="decimal" required style={{ width: 120 }} />
            </label>
            <label>
              Motivo
              <input name="motivo" required placeholder="Contagem, partido, oferta…" />
            </label>
            <div>
              <button type="submit">Acertar stock</button>
            </div>
          </form>
        </div>
      </section>

      <section className="caixa">
        <h2>Dados do artigo</h2>
        <FormularioArtigo acao={guardarArtigo.bind(null, id)} categorias={categorias} valores={artigo} />
      </section>

      <section className="caixa">
        <h2>Fotos</h2>
        {listaFotos.length === 0 ? (
          <p className="discreto">Sem fotos: o site mostra uma imagem genérica.</p>
        ) : (
          <ul className="em-linha" style={{ listStyle: "none", padding: 0, alignItems: "flex-start" }}>
            {listaFotos.map((f, i) => (
              <li key={f.id} style={{ display: "grid", gap: 6, width: 150 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/imagens/${f.ficheiro}`} alt="" width={150} height={112} style={{ objectFit: "cover", borderRadius: 6 }} />
                {i === 0 ? (
                  <span className="etiqueta destaque">Principal</span>
                ) : (
                  <form action={fotoPrincipal.bind(null, id, f.id)}>
                    <button type="submit">Tornar principal</button>
                  </form>
                )}
                <form action={apagarFoto.bind(null, id, f.id)}>
                  <button type="submit" className="perigo">
                    Apagar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={carregarFotos.bind(null, id)} className="em-linha">
          <input type="file" name="fotos" accept="image/jpeg,image/png,image/webp" multiple required />
          <button type="submit">Carregar</button>
        </form>
        <p className="discreto">JPG, PNG ou WebP, até {TAMANHO_MAXIMO_MB} MB cada. Pode tirar a foto com o telemóvel e carregar aqui.</p>
      </section>

      <section className="caixa">
        <h2>Movimentos de stock</h2>
        <table className="tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>Tipo</th>
              <th className="num">Quantidade</th>
              <th>Referência</th>
            </tr>
          </thead>
          <tbody>
            {movimentos.map((m) => (
              <tr key={m.id}>
                <td>{formatarData(m.criadoEm)}</td>
                <td>{TIPOS_MOVIMENTO[m.tipo]}</td>
                <td className="num">
                  {Number(m.quantidade) > 0 ? "+" : ""}
                  {formatarQuantidade(m.quantidade)}
                </td>
                <td>{m.referencia}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
