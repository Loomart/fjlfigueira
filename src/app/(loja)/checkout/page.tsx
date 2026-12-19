import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { obterDb } from "@/db";
import { Mensagem } from "@/components/Mensagem";
import { PassosCompra } from "@/components/PassosCompra";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import { carrinhoComEntregas } from "@/lib/entregas";
import { primeiro, type Parametros } from "@/lib/formularios";
import { codigoPostalValido } from "@/lib/portes";
import { formatarEuros } from "@/lib/precos";
import { finalizarCompra } from "./acoes";

export const metadata: Metadata = { title: "Finalizar compra" };

export default async function Checkout({ searchParams }: { searchParams: Parametros }) {
  const parametros = await searchParams;
  const linhas = await carrinhoAtual();
  if (linhas.length === 0) redirect("/carrinho");
  const cp = (primeiro(parametros.cp) ?? "").trim();
  const cpValido = codigoPostalValido(cp);
  const { itens, subtotalCentimos, opcoes } = await carrinhoComEntregas(obterDb(), linhas, cpValido ? cp : "");
  if (itens.length === 0) redirect("/carrinho");
  const disponiveis = opcoes.filter((o) => o.disponivel);

  return (
    <main className="contentor" style={{ maxWidth: 760 }}>
      <PassosCompra atual={2} />
      <h1>Finalizar compra</h1>
      <Mensagem parametros={parametros} />
      <p>
        {itens.length} {itens.length === 1 ? "artigo" : "artigos"} · subtotal <strong>{formatarEuros(subtotalCentimos)}</strong>{" "}
        (IVA incluído) · <Link href="/carrinho">alterar</Link>
      </p>

      <form action="/checkout" className="caixa em-linha">
        <label htmlFor="cp">Código postal de entrega ou de faturação</label>
        <input id="cp" name="cp" defaultValue={cp} placeholder="0000-000" pattern="\d{4}-\d{3}" required style={{ width: 110 }} />
        <button type="submit">{cpValido ? "Mudar" : "Ver opções de entrega"}</button>
      </form>
      {cp && !cpValido ? <p className="mensagem erro">Escreva o código postal no formato 0000-000.</p> : null}

      {cpValido ? (
        <form action={finalizarCompra} className="formulario" style={{ maxWidth: "none" }}>
          <input type="hidden" name="codigoPostal" value={cp} />
          <fieldset className="caixa">
            <legend>Entrega</legend>
            {opcoes.map((o) => (
              <label key={o.modo} className="linha" style={{ alignItems: "flex-start", opacity: o.disponivel ? 1 : 0.6 }}>
                <input
                  type="radio"
                  name="modo"
                  value={o.modo}
                  disabled={!o.disponivel}
                  defaultChecked={o === disponiveis[0]}
                  required
                />
                <span>
                  <strong>{o.nome}</strong>
                  {" · "}
                  {!o.disponivel
                    ? o.motivo
                    : "orcamento" in o
                      ? `Portes por orçamento. ${o.motivo}`
                      : `${o.precoCentimos === 0 ? "Grátis" : formatarEuros(o.precoCentimos)}${o.prazo ? ` · ${o.prazo}` : ""}`}
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className="caixa formulario" style={{ maxWidth: "none" }}>
            <legend>Os seus dados</legend>
            <label>
              Nome
              <input name="nome" autoComplete="name" required />
            </label>
            <div className="em-linha">
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label>
                Telemóvel (para MB WAY e para a entrega)
                <input name="telefone" type="tel" autoComplete="tel" />
              </label>
            </div>
            <label>
              NIF (opcional, para a fatura)
              <input name="nif" inputMode="numeric" style={{ width: 160 }} />
            </label>
            <label>
              Morada (não é precisa para levantar na loja)
              <input name="morada" autoComplete="street-address" />
            </label>
            <label>
              Localidade
              <input name="localidade" autoComplete="address-level2" />
            </label>
            <label>
              Notas (opcional)
              <textarea name="notas" rows={2} />
            </label>
          </fieldset>

          <label className="linha">
            <input type="checkbox" name="termos" required /> Li e aceito os <Link href="/info/termos">termos e condições</Link>{" "}
            e a <Link href="/info/privacidade">política de privacidade</Link>.
          </label>
          <p className="discreto" style={{ margin: 0 }}>
            No passo seguinte escolhe como pagar: MB WAY, cartão ou referência Multibanco. A fatura é emitida depois do
            pagamento.
          </p>
          <div>
            <button type="submit" className="principal">
              Confirmar encomenda
            </button>
          </div>
        </form>
      ) : null}
    </main>
  );
}
