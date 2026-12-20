"use client";

import { useActionState } from "react";
import type { DadosAcesso } from "@/lib/auth/contas";
import { DESCRICOES_PERFIS, NOMES_PERFIS, PERFIS } from "@/lib/auth/perfis";
import { criarUtilizador, reporAcesso, type ResultadoAcesso } from "./acoes";
import styles from "./utilizadores.module.css";

/** Dados de acesso, mostrados uma única vez: a palavra-passe e o código QR não ficam guardados à vista. */
function CaixaDadosAcesso({ dados }: { dados: DadosAcesso }) {
  return (
    <div className={styles.dadosAcesso} role="status">
      <h3>Dados de acesso de {dados.nome}</h3>
      <p>
        <strong>Atenção:</strong> só aparecem agora. Entregue-os à pessoa (de preferência em mão) antes de sair desta
        página.
      </p>
      <div className={styles.dadosGrelha}>
        <ol>
          <li>
            No telemóvel da pessoa, abra uma app de autenticação (por exemplo Google Authenticator ou Microsoft
            Authenticator) e leia este código QR.
          </li>
          <li>
            Na página de entrada da gestão, a pessoa escreve o email <code>{dados.email}</code>, a palavra-passe
            provisória <code className={styles.palavraPasse}>{dados.palavraPasse}</code> e o código de 6 dígitos que a
            app mostra.
          </li>
          <li>Depois de entrar, a pessoa carrega no seu nome, no menu, e escolhe uma palavra-passe nova.</li>
        </ol>
        <div className={styles.qr} dangerouslySetInnerHTML={{ __html: dados.qrSvg }} aria-label="Código QR da app de autenticação" />
      </div>
      <p className="discreto">
        Se a app não conseguir ler o QR, escreva este código à mão: <code>{dados.segredo}</code>
      </p>
    </div>
  );
}

function Erro({ resultado }: { resultado: ResultadoAcesso }) {
  if (!resultado || !("erro" in resultado)) return null;
  return (
    <p className="mensagem erro" role="alert">
      {resultado.erro}
    </p>
  );
}

export function FormularioNovoUtilizador() {
  const [resultado, acao, aGuardar] = useActionState(criarUtilizador, null);
  return (
    <>
      <Erro resultado={resultado} />
      {resultado && "dados" in resultado && <CaixaDadosAcesso dados={resultado.dados} />}
      <form action={acao} className="formulario" key={resultado && "dados" in resultado ? resultado.dados.email : "novo"}>
        <label>
          Nome
          <input name="nome" required maxLength={100} autoComplete="off" />
        </label>
        <label>
          Email
          <input name="email" type="email" required maxLength={200} autoComplete="off" />
        </label>
        <fieldset className={styles.perfis}>
          <legend>Perfil</legend>
          {PERFIS.map((p) => (
            <label key={p} className={styles.perfil}>
              <input type="radio" name="perfil" value={p} defaultChecked={p === "vendedor"} required />
              <span>
                <strong>{NOMES_PERFIS[p]}</strong>
                <span className="discreto">{DESCRICOES_PERFIS[p]}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div>
          <button type="submit" className="principal" disabled={aGuardar}>
            {aGuardar ? "A criar…" : "Criar conta"}
          </button>
        </div>
      </form>
    </>
  );
}

export function BotaoReporAcesso({ id, nome }: { id: number; nome: string }) {
  const [resultado, acao, aRepor] = useActionState(reporAcesso.bind(null, id), null);
  return (
    <details className={styles.repor}>
      <summary>Repor acesso</summary>
      <p className="discreto">
        Para quando {nome} esquece a palavra-passe ou perde o telemóvel. Cria uma palavra-passe provisória e um código
        QR novos; os antigos deixam de funcionar e a pessoa sai de todos os computadores.
      </p>
      <form action={acao}>
        <button type="submit" disabled={aRepor}>
          {aRepor ? "A repor…" : "Criar novos dados de acesso"}
        </button>
      </form>
      <Erro resultado={resultado} />
      {resultado && "dados" in resultado && <CaixaDadosAcesso dados={resultado.dados} />}
    </details>
  );
}
