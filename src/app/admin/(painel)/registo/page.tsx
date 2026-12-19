import { desc, eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { registoAlteracoes, utilizadores } from "@/db/schema";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { formatarData } from "@/lib/rotulos";

export default async function Registo() {
  await exigirAdministrador();
  const linhas = await obterDb()
    .select({
      id: registoAlteracoes.id,
      acao: registoAlteracoes.acao,
      detalhe: registoAlteracoes.detalhe,
      criadoEm: registoAlteracoes.criadoEm,
      quem: utilizadores.nome,
    })
    .from(registoAlteracoes)
    .leftJoin(utilizadores, eq(registoAlteracoes.utilizadorId, utilizadores.id))
    .orderBy(desc(registoAlteracoes.id))
    .limit(300);
  return (
    <>
      <h1>Registo de alterações</h1>
      <p className="discreto">As últimas 300 ações feitas no painel: quem, o quê e quando.</p>
      <table className="tabela">
        <thead>
          <tr>
            <th>Data</th>
            <th>Quem</th>
            <th>Ação</th>
            <th>Detalhe</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              <td>{formatarData(l.criadoEm)}</td>
              <td>{l.quem ?? "—"}</td>
              <td>{l.acao}</td>
              <td>{l.detalhe}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
