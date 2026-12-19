import type { Encomenda } from "@/lib/vendas";
import { totalEncomenda } from "@/lib/vendas";
import { formatarEuros } from "@/lib/precos";
import { METODOS_PAGAMENTO, MODOS_ENTREGA } from "@/lib/rotulos";

export interface LinhaVenda {
  id: number;
  codigo: string;
  nome: string;
  quantidade: number;
  precoSemIvaCentimos: number;
  taxaIva: number;
  precoComIvaCentimos: number;
}

/** IVA dos portes (taxa normal). */
export const IVA_PORTES = 23;

/**
 * Linhas de uma venda com tudo o que é preciso para a passar no programa de
 * faturação: código, quantidade, preço sem IVA e taxa de IVA.
 */
export function DetalheVenda({ venda, linhas }: { venda: Encomenda; linhas: LinhaVenda[] }) {
  const portes = venda.portesCentimos ?? 0;
  return (
    <>
      <p style={{ margin: "0 0 8px" }}>
        <strong>Cliente:</strong> {venda.nome || "Consumidor final"}
        {venda.nif ? ` · NIF ${venda.nif}` : " · sem NIF"}
        {venda.morada ? ` · ${venda.morada}, ${venda.codigoPostal ?? ""} ${venda.localidade ?? ""}` : ""}
        <br />
        <strong>Pagamento:</strong> {venda.metodoPagamento ? METODOS_PAGAMENTO[venda.metodoPagamento] : "—"}
        {venda.modoEntrega ? (
          <>
            {" · "}
            <strong>Entrega:</strong> {MODOS_ENTREGA[venda.modoEntrega]}
          </>
        ) : null}
      </p>
      <table className="tabela">
        <thead>
          <tr>
            <th>Código</th>
            <th>Artigo</th>
            <th className="num">Qtd.</th>
            <th className="num">Preço s/ IVA</th>
            <th className="num">IVA</th>
            <th className="num">Preço c/ IVA</th>
            <th className="num">Total c/ IVA</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              <td>{l.codigo}</td>
              <td>{l.nome}</td>
              <td className="num">{l.quantidade}</td>
              <td className="num">{formatarEuros(l.precoSemIvaCentimos)}</td>
              <td className="num">{l.taxaIva}%</td>
              <td className="num">{formatarEuros(l.precoComIvaCentimos)}</td>
              <td className="num">{formatarEuros(l.precoComIvaCentimos * l.quantidade)}</td>
            </tr>
          ))}
          {portes > 0 ? (
            <tr>
              <td>—</td>
              <td>Portes</td>
              <td className="num">1</td>
              <td className="num">{formatarEuros(Math.round((portes * 100) / (100 + IVA_PORTES)))}</td>
              <td className="num">{IVA_PORTES}%</td>
              <td className="num">{formatarEuros(portes)}</td>
              <td className="num">{formatarEuros(portes)}</td>
            </tr>
          ) : null}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={6}>Total pago</th>
            <th className="num">{formatarEuros(totalEncomenda(venda))}</th>
          </tr>
        </tfoot>
      </table>
    </>
  );
}
