import { EMPRESA } from "@/lib/empresa";
import styles from "./Marca.module.css";

/**
 * Logótipo da loja (public/logotipo.svg, completo, e public/logotipo-nome.svg,
 * só o nome). Num fundo escuro vai sobre uma placa clara para manter as cores.
 */
export function Marca({ variante = "completo", placa = false }: { variante?: "completo" | "nome"; placa?: boolean }) {
  return (
    <span className={`${styles.marca} ${placa ? styles.placa : ""}`}>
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
