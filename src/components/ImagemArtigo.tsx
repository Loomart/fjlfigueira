/** Foto do artigo, ou a imagem genérica enquanto não houver foto. */
export function ImagemArtigo({ ficheiro, nome, className }: { ficheiro: string | null; nome: string; className?: string }) {
  if (!ficheiro) {
    return (
      <div className={className} aria-hidden="true" style={{ display: "grid", placeItems: "center", background: "var(--linha)", color: "var(--discreto)", fontSize: "0.8rem" }}>
        Imagem em breve
      </div>
    );
  }
  return (
    // As fotos já vêm no tamanho certo do painel; o componente Image do Next não traz vantagem aqui.
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={`/imagens/${ficheiro}`} alt={nome} loading="lazy" style={{ objectFit: "contain", width: "100%", background: "#fff" }} />
  );
}
