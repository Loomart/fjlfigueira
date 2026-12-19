import Link from "next/link";
import { and, asc, eq, ilike } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { formatarQuantidade } from "@/lib/rotulos";
import { resolverCarrinho } from "@/lib/vendas";
import {
  adicionarAoBalcao,
  adicionarCodigo,
  finalizarVenda,
  lerVendaAtual,
  limparBalcao,
  mudarQuantidadeBalcao,
} from "./acoes";

export default async function Balcao({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const procura = primeiro(parametros.procura);
  const db = obterDb();
  const { itens, subtotalCentimos } = await resolverCarrinho(db, await lerVendaAtual(), { soVisiveisOnline: false });
  const resultados = procura
    ? await db
        .select()
        .from(artigos)
        .where(and(eq(artigos.ativo, true), ilike(artigos.nome, `%${procura.replace(/[%_]/g, "")}%`)))
        .orderBy(asc(artigos.nome))
        .limit(25)
    : [];

  return (
    <>
      <h1>Venda ao balcão</h1>
      <Mensagem parametros={parametros} />
      <form action={adicionarAoBalcao} className="em-linha caixa">
        <label htmlFor="codigo">
          <strong>Ler código de barras</strong> (ou escrever o código ou parte do nome)
        </label>
        <input id="codigo" name="codigo" autoFocus autoComplete="off" style={{ minWidth: 280 }} />
        <input name="quantidade" defaultValue={1} inputMode="numeric" aria-label="Quantidade" style={{ width: 60 }} />
        <button type="submit">Adicionar</button>
      </form>

      {procura ? (
        <section className="caixa">
          <h2>Resultados para “{procura}”</h2>
          <table className="tabela">
            <tbody>
              {resultados.map((a) => (
                <tr key={a.id}>
                  <td>{a.codigo}</td>
                  <td>{a.nome}</td>
                  <td className="num">{formatarEuros(precoComIvaCentimos(a.precoSemIvaCentimos, a.taxaIva))}</td>
                  <td className="num">stock {formatarQuantidade(a.stock)}</td>
                  <td>
                    <form action={adicionarCodigo.bind(null, a.codigo)}>
                      <button type="submit">Adicionar</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <Link href="/admin/balcao">Fechar resultados</Link>
          </p>
        </section>
      ) : null}

      {itens.length === 0 ? (
        <p className="discreto">Ainda não há artigos nesta venda.</p>
      ) : (
        <>
          <table className="tabela">
            <thead>
              <tr>
                <th>Código</th>
                <th>Artigo</th>
                <th className="num">Preço</th>
                <th>Quantidade</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((i) => (
                <tr key={i.codigo}>
                  <td>{i.codigo}</td>
                  <td>
                    {i.nome}
                    {i.stock < i.quantidade ? <span className="etiqueta aviso"> stock: {formatarQuantidade(i.stock)}</span> : null}
                  </td>
                  <td className="num">{formatarEuros(i.precoComIvaCentimos)}</td>
                  <td>
                    <form action={mudarQuantidadeBalcao.bind(null, i.codigo)} className="em-linha">
                      <input name="quantidade" defaultValue={i.quantidade} inputMode="numeric" style={{ width: 60 }} aria-label="Quantidade" />
                      <button type="submit">Atualizar</button>
                    </form>
                  </td>
                  <td className="num">{formatarEuros(i.totalCentimos)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={4}>Total (IVA incluído)</th>
                <th className="num" style={{ fontSize: "1.3rem" }}>
                  {formatarEuros(subtotalCentimos)}
                </th>
              </tr>
            </tfoot>
          </table>
          <p className="discreto">Para tirar um artigo, ponha a quantidade a 0.</p>

          <form action={finalizarVenda} className="caixa formulario" style={{ marginTop: 16 }}>
            <h2 style={{ margin: 0 }}>Fechar venda</h2>
            <fieldset className="em-linha" style={{ border: 0, padding: 0 }}>
              <legend>Pagamento</legend>
              <label className="em-linha">
                <input type="radio" name="metodo" value="numerario" required /> Numerário
              </label>
              <label className="em-linha">
                <input type="radio" name="metodo" value="tpa" /> Multibanco (terminal)
              </label>
              <label className="em-linha">
                <input type="radio" name="metodo" value="mbway" /> MB WAY
              </label>
            </fieldset>
            <div className="em-linha">
              <label>
                NIF do cliente (opcional)
                <input name="nif" inputMode="numeric" />
              </label>
              <label>
                Nome (opcional)
                <input name="nome" />
              </label>
            </div>
            <div className="em-linha">
              <button type="submit" className="principal">
                Registar venda paga
              </button>
            </div>
          </form>
          <form action={limparBalcao}>
            <button type="submit" className="perigo">
              Anular esta venda
            </button>
          </form>
        </>
      )}
    </>
  );
}
