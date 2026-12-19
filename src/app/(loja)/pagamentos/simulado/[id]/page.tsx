import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { PassosCompra } from "@/components/PassosCompra";
import { encomendas, pagamentos } from "@/db/schema";
import { pagamentosSimulados } from "@/lib/pagamentos";
import { formatarEuros } from "@/lib/precos";
import { METODOS_PAGAMENTO } from "@/lib/rotulos";
import { simular } from "./acoes";

export const metadata = { robots: { index: false, follow: false } };

/** Página do prestador simulado (só existe em modo de testes). */
export default async function PagamentoSimulado({ params }: { params: Promise<{ id: string }> }) {
  if (!pagamentosSimulados()) notFound();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [p] = await obterDb()
    .select({ metodo: pagamentos.metodo, valor: pagamentos.valorCentimos, estado: pagamentos.estado, numero: encomendas.numero })
    .from(pagamentos)
    .innerJoin(encomendas, eq(pagamentos.encomendaId, encomendas.id))
    .where(eq(pagamentos.id, id));
  if (!p) notFound();
  return (
    <main className="contentor" style={{ maxWidth: 520 }}>
      <PassosCompra atual={3} />
      <p className="mensagem">Modo de testes: nenhum dinheiro é cobrado.</p>
      <h1>Pagamento simulado</h1>
      <p>
        Encomenda {p.numero} · {METODOS_PAGAMENTO[p.metodo]} · <strong>{formatarEuros(p.valor)}</strong>
      </p>
      {p.estado !== "pendente" ? (
        <p>Este pagamento já está {p.estado}.</p>
      ) : (
        <div className="em-linha">
          <form action={simular.bind(null, id, "pago")}>
            <button type="submit" className="principal">
              Confirmar pagamento
            </button>
          </form>
          <form action={simular.bind(null, id, "falhado")}>
            <button type="submit">Recusar</button>
          </form>
        </div>
      )}
    </main>
  );
}
