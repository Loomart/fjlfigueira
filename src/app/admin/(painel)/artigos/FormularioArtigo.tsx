import { TAXAS_IVA } from "@/lib/rotulos";

export interface OpcaoCategoria {
  id: number;
  nome: string;
}

export interface ValoresArtigo {
  codigo?: string;
  nome: string;
  descricao: string | null;
  marca: string | null;
  categoriaId: number | null;
  precoSemIvaCentimos: number;
  taxaIva: number;
  unidade: string;
  codigoBarras: string | null;
  visivelOnline: boolean;
  ativo: boolean;
}

/** Campos comuns a criar e editar um artigo. */
export function FormularioArtigo({
  acao,
  valores,
  categorias,
  novo,
}: {
  acao: (dados: FormData) => Promise<void>;
  valores: ValoresArtigo;
  categorias: OpcaoCategoria[];
  novo?: boolean;
}) {
  return (
    <form action={acao} className="formulario">
      {novo ? (
        <label>
          Código (igual ao do programa de faturação)
          <input name="codigo" required maxLength={64} />
        </label>
      ) : null}
      <label>
        Nome no site
        <input name="nome" defaultValue={valores.nome} required maxLength={200} />
      </label>
      <label>
        Descrição
        <textarea name="descricao" defaultValue={valores.descricao ?? ""} rows={5} />
      </label>
      <div className="em-linha">
        <label>
          Marca
          <input name="marca" defaultValue={valores.marca ?? ""} />
        </label>
        <label>
          Categoria
          <select name="categoriaId" defaultValue={valores.categoriaId ?? ""}>
            <option value="">Sem categoria</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="em-linha">
        <label>
          Preço sem IVA (€)
          <input
            name="preco"
            inputMode="decimal"
            defaultValue={(valores.precoSemIvaCentimos / 100).toFixed(2).replace(".", ",")}
            required
            style={{ width: 120 }}
          />
        </label>
        <label>
          IVA
          <select name="taxaIva" defaultValue={valores.taxaIva}>
            {TAXAS_IVA.map((t) => (
              <option key={t} value={t}>
                {t}%
              </option>
            ))}
          </select>
        </label>
        <label>
          Unidade
          <input name="unidade" defaultValue={valores.unidade} style={{ width: 70 }} />
        </label>
        <label>
          Código de barras
          <input name="codigoBarras" defaultValue={valores.codigoBarras ?? ""} />
        </label>
      </div>
      <p className="discreto" style={{ margin: 0 }}>
        O preço é guardado sem IVA, como no programa de faturação. No site mostra-se sempre o preço com IVA.
      </p>
      <label className="linha">
        <input type="checkbox" name="visivelOnline" defaultChecked={valores.visivelOnline} /> Vender no site
      </label>
      <label className="linha">
        <input type="checkbox" name="ativo" defaultChecked={valores.ativo} /> Ativo (desmarcar para deixar de vender também ao balcão)
      </label>
      <div>
        <button type="submit" className="principal">
          {novo ? "Criar artigo" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
