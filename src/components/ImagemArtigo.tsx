import { Icone } from "./Icone";

/** Foto do artigo, ou a imagem genérica enquanto não houver foto. */
export function ImagemArtigo({
  ficheiro,
  nome,
  className,
}: {
  ficheiro: string | null;
  nome: string;
  className?: string;
}) {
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
