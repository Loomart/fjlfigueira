/**
 * Cor de cada categoria principal, tirada das cores do logótipo.
 * Usada nos blocos da página inicial e na imagem provisória dos artigos sem foto.
 */
export type Tom = "verde" | "amarelo" | "bordeaux" | "folha" | "mel";

export const CORES_TOM: Record<Tom, { cor: string; fundo: string }> = {
  verde: { cor: "#2f6b3a", fundo: "linear-gradient(140deg, #f2f8f0, #dcedd6)" },
  amarelo: { cor: "#8a6408", fundo: "linear-gradient(140deg, #fffaeb, #fbebb8)" },
  bordeaux: { cor: "#74202f", fundo: "linear-gradient(140deg, #fcf4f2, #f5e1df)" },
  folha: { cor: "#3d6b1f", fundo: "linear-gradient(140deg, #fbf8e6, #e3efcf)" },
  mel: { cor: "#7a4a12", fundo: "linear-gradient(140deg, #fff6ea, #f6e2c3)" },
};

/** Escolhe a cor pelo nome ou slug da categoria (ou da subcategoria, que começa pelo da mãe). */
export function tomCategoria(nomeOuSlug: string | null | undefined): Tom {
  const t = (nomeOuSlug ?? "").toLowerCase();
  if (t.includes("mobili") && t.includes("escolar")) return "mel";
  if (t.includes("mobili")) return "folha";
  if (t.includes("escolar")) return "bordeaux";
  if (t.includes("escrit")) return "amarelo";
  return "verde";
}
