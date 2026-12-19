import { EMPRESA } from "@/lib/empresa";
import styles from "./Marca.module.css";

/**
 * Logótipo da loja (public/logotipo.svg, completo, e public/logotipo-nome.svg,
 * só o nome), sem fundo. Num fundo escuro leva um contorno claro suave para se ler bem.
 */
export function Marca({
  variante = "completo",
  sobreEscuro = false,
}: {
  variante?: "completo" | "nome";
  sobreEscuro?: boolean;
}) {
  return (
    <span className={`${styles.marca} ${sobreEscuro ? styles.sobreEscuro : ""}`}>
      {/* SVG estático: o componente Image do Next não traz vantagem aqui. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={variante === "nome" ? styles.nome : styles.completo}
        src={variante === "nome" ? "/logotipo-nome.svg" : "/logotipo.svg"}
        alt={EMPRESA.marca}
      />
    </span>
  );
}
