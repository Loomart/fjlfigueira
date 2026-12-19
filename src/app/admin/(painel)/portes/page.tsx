import { asc } from "drizzle-orm";
import { obterDb } from "@/db";
import { zonasPortes } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { escreverEscaloes, type Escalao } from "@/lib/portes";
import { apagarZona, guardarZona } from "./acoes";

interface Zona {
  id: number | null;
  nome: string;
  modo: "local" | "transportadora" | "levantamento";
  codigosPostais: string;
  escaloes: Escalao[];
  gratisAPartirDeCentimos: number | null;
  prazo: string | null;
  ativa: boolean;
}

function FormularioZona({ zona }: { zona: Zona }) {
  return (
    <form action={guardarZona.bind(null, zona.id)} className="formulario">
      <div className="em-linha">
        <label>
          Nome (aparece ao cliente)
          <input name="nome" defaultValue={zona.nome} required />
        </label>
        <label>
          Tipo
          <select name="modo" defaultValue={zona.modo}>
            <option value="local">Entrega local (carrinha da loja)</option>
            <option value="transportadora">Transportadora (Continente)</option>
          </select>
        </label>
      </div>
      <label>
        Códigos postais (4 primeiros dígitos, separados por vírgulas; vazio = todo o Continente)
        <input name="codigosPostais" defaultValue={zona.codigosPostais} placeholder="ex.: 1000-1199, 1500" />
      </label>
      <label>
        Preço por valor da encomenda (com IVA), um escalão por linha
        <textarea name="escaloes" rows={3} defaultValue={escreverEscaloes(zona.escaloes)} placeholder={"50: 4,90\nresto: 3,50"} />
      </label>
      <div className="em-linha">
        <label>
          Grátis a partir de (€, opcional)
          <input
            name="gratis"
            inputMode="decimal"
            defaultValue={zona.gratisAPartirDeCentimos === null ? "" : (zona.gratisAPartirDeCentimos / 100).toFixed(2).replace(".", ",")}
            style={{ width: 120 }}
          />
        </label>
        <label>
          Prazo (aparece ao cliente)
          <input name="prazo" defaultValue={zona.prazo ?? ""} placeholder="ex.: 1 a 3 dias úteis" />
        </label>
      </div>
      <label className="linha">
        <input type="checkbox" name="ativa" defaultChecked={zona.ativa} /> Ativa
      </label>
      <div>
        <button type="submit" className="principal">
          {zona.id ? "Guardar" : "Criar zona"}
        </button>
      </div>
    </form>
  );
}

export default async function Portes({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const zonas = await obterDb().select().from(zonasPortes).orderBy(asc(zonasPortes.modo), asc(zonasPortes.nome));
  return (
    <>
      <h1>Portes</h1>
      <p className="discreto">
        O levantamento na loja é sempre grátis. Envios para os Açores e a Madeira, e encomendas com artigos de categorias
        marcadas com “orçamento de portes”, pedem sempre orçamento: o cliente só paga depois de receber o valor.
      </p>
      <Mensagem parametros={parametros} />
      {zonas.map((z) => (
        <section key={z.id} className="caixa">
          <FormularioZona zona={z} />
          <form action={apagarZona.bind(null, z.id)} style={{ marginTop: 8 }}>
            <button type="submit" className="perigo">
              Apagar zona
            </button>
          </form>
        </section>
      ))}
      <section className="caixa">
        <h2>Nova zona</h2>
        <FormularioZona
          zona={{
            id: null,
            nome: "",
            modo: "transportadora",
            codigosPostais: "",
            escaloes: [{ ateCentimos: null, precoCentimos: 500 }],
            gratisAPartirDeCentimos: null,
            prazo: null,
            ativa: true,
          }}
        />
      </section>
    </>
  );
}
