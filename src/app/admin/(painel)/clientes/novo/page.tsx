import Link from "next/link";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { acaoCriarCliente } from "../acoes";
import { CamposCliente } from "../CamposCliente";

export default async function NovoCliente({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  return (
    <>
      <p>
        <Link href="/admin/clientes">← Clientes</Link>
      </p>
      <h1>Novo cliente</h1>
      <Mensagem parametros={await searchParams} />
      <section className="caixa">
        <form action={acaoCriarCliente} className="formulario">
          <CamposCliente />
          <label>
            Notas internas
            <textarea name="notas" rows={3} />
          </label>
          <div>
            <button type="submit" className="principal">
              Criar ficha
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
