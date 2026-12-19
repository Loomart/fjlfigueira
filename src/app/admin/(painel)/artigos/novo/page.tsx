import { obterDb } from "@/db";
import { Mensagem } from "@/components/Mensagem";
import { opcoesCategorias } from "@/lib/admin";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { criarArtigo } from "../acoes";
import { FormularioArtigo } from "../FormularioArtigo";

export default async function NovoArtigo({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const categorias = await opcoesCategorias(obterDb());
  return (
    <>
      <h1>Novo artigo</h1>
      <p className="discreto">Crie o artigo também no programa de faturação, com o mesmo código, para o poder faturar.</p>
      <Mensagem parametros={parametros} />
      <FormularioArtigo
        novo
        acao={criarArtigo}
        categorias={categorias}
        valores={{
          nome: "",
          descricao: null,
          marca: null,
          categoriaId: null,
          precoSemIvaCentimos: 0,
          taxaIva: 23,
          unidade: "UN",
          codigoBarras: null,
          visivelOnline: true,
          ativo: true,
        }}
      />
    </>
  );
}
