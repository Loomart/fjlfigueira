/**
 * Carga inicial de artigos a partir da exportação CSV do programa de faturação.
 *
 * Uso:
 *   npm run importar -- <exportacao.csv> [--curadoria <curadoria.csv>]
 *
 * Os ficheiros reais ficam fora do repositório (ver README).
 */
import { readFileSync } from "node:fs";
import { obterDb } from "@/db";
import { lerCuradoria } from "@/lib/importacao/curadoria";
import { lerExportacao } from "@/lib/importacao/facturama";
import { importarArtigos } from "@/lib/importacao/importar";

async function main() {
  const args = process.argv.slice(2);
  const ficheiro = args.find((a) => !a.startsWith("--"));
  const indiceCuradoria = args.indexOf("--curadoria");
  const ficheiroCuradoria = indiceCuradoria >= 0 ? args[indiceCuradoria + 1] : undefined;

  if (!ficheiro) {
    console.error("Uso: npm run importar -- <exportacao.csv> [--curadoria <curadoria.csv>]");
    process.exit(1);
  }

  const { artigos, erros } = lerExportacao(readFileSync(ficheiro, "utf-8"));
  for (const erro of erros) {
    console.warn(`Linha ${erro.linha} ignorada: ${erro.mensagem}`);
  }

  const curadoria = ficheiroCuradoria ? lerCuradoria(readFileSync(ficheiroCuradoria, "utf-8")) : undefined;
  const relatorio = await importarArtigos(obterDb(), artigos, curadoria);

  console.log(`Artigos lidos: ${artigos.length} (linhas com erro: ${erros.length})`);
  console.log(`Novos: ${relatorio.novos} · Já existiam (não alterados): ${relatorio.jaExistiam}`);
  console.log(`Fora do site: ${relatorio.foraDoSite} · Categorias criadas: ${relatorio.categoriasCriadas}`);
  process.exit(0);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
