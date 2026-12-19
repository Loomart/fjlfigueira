import { lerImagem, tipoDoFicheiro } from "@/lib/armazenamento";

/** Fotos dos artigos. Os nomes são aleatórios e nunca mudam, por isso guardam-se em cache. */
export async function GET(_pedido: Request, { params }: { params: Promise<{ ficheiro: string }> }) {
  const { ficheiro } = await params;
  const dados = await lerImagem(ficheiro);
  if (!dados) return new Response("Não encontrado", { status: 404 });
  return new Response(new Uint8Array(dados), {
    headers: {
      "Content-Type": tipoDoFicheiro(ficheiro),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
