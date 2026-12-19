import { CORES_TOM, tomCategoria } from "@/lib/tons";
import { Icone, iconeSubcategoria } from "./Icone";

/**
 * Foto do artigo, ou, enquanto não houver foto, uma imagem provisória com o
 * ícone e a cor da categoria do artigo.
 */
export function ImagemArtigo({
  ficheiro,
  nome,
  categoria,
  className,
}: {
  ficheiro: string | null;
  nome: string;
  /** Slug da categoria do artigo, para escolher o ícone e a cor da imagem provisória. */
  categoria?: string | null;
  className?: string;
}) {
  if (!ficheiro && categoria) {
    const tom = CORES_TOM[tomCategoria(categoria)];
    return (
      <div
        className={className}
        aria-hidden="true"
        style={{
          display: "grid",
          placeItems: "center",
          alignContent: "center",
          gap: 8,
          background: tom.fundo,
          color: tom.cor,
          fontSize: "0.72rem",
          fontWeight: 500,
        }}
      >
        <Icone nome={iconeSubcategoria(categoria)} tamanho={52} />
        <span style={{ opacity: 0.75 }}>Imagem em breve</span>
      </div>
    );
  }
  if (!ficheiro) {
    return (
      <div
        className={className}
        aria-hidden="true"
        style={{
          display: "grid",
          placeItems: "center",
          alignContent: "center",
          gap: 6,
          background: "linear-gradient(180deg, #faf9f8, #f1efed)",
          color: "#b5aeb0",
          fontSize: "0.75rem",
          fontWeight: 500,
        }}
      >
        <Icone nome="imagem" tamanho={34} />
        <span style={{ color: "var(--discreto)" }}>Imagem em breve</span>
      </div>
    );
  }
  return (
    // As fotos já vêm no tamanho certo do painel; o componente Image do Next não traz vantagem aqui.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={`/imagens/${ficheiro}`}
      alt={nome}
      loading="lazy"
      style={{ objectFit: "contain", width: "100%", background: "#fff" }}
    />
  );
}
