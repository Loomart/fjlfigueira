export interface ValoresCliente {
  nome: string | null;
  email: string | null;
  telefone: string | null;
  nif: string | null;
  morada: string | null;
  codigoPostal: string | null;
  localidade: string | null;
}

/** Campos de contacto e morada, usados na ficha do cliente e na correção de uma encomenda. */
export function CamposCliente({ valores, emailObrigatorio }: { valores?: ValoresCliente; emailObrigatorio?: boolean }) {
  return (
    <>
      <label>
        Nome
        <input name="nome" defaultValue={valores?.nome ?? ""} required maxLength={200} autoComplete="off" />
      </label>
      <div className="em-linha">
        <label>
          Email
          <input name="email" type="email" defaultValue={valores?.email ?? ""} required={emailObrigatorio} maxLength={200} autoComplete="off" />
        </label>
        <label>
          Telefone
          <input name="telefone" type="tel" defaultValue={valores?.telefone ?? ""} maxLength={30} autoComplete="off" />
        </label>
        <label>
          NIF
          <input name="nif" inputMode="numeric" defaultValue={valores?.nif ?? ""} maxLength={20} style={{ width: 130 }} autoComplete="off" />
        </label>
      </div>
      <label>
        Morada
        <input name="morada" defaultValue={valores?.morada ?? ""} maxLength={300} autoComplete="off" />
      </label>
      <div className="em-linha">
        <label>
          Código postal
          <input name="codigoPostal" defaultValue={valores?.codigoPostal ?? ""} placeholder="0000-000" maxLength={8} style={{ width: 110 }} autoComplete="off" />
        </label>
        <label>
          Localidade
          <input name="localidade" defaultValue={valores?.localidade ?? ""} maxLength={100} autoComplete="off" />
        </label>
      </div>
    </>
  );
}
