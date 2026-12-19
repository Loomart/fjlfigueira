import { formatarEuros } from "@/lib/precos";
import styles from "./Preco.module.css";

/** Preço com os euros em destaque e os cêntimos mais pequenos (ex.: 33 ,00 €). */
export function Preco({ centimos, tamanho = "normal" }: { centimos: number; tamanho?: "normal" | "grande" }) {
  const euros = Math.trunc(centimos / 100);
  const resto = String(Math.abs(centimos % 100)).padStart(2, "0");
  return (
    <span className={`${styles.preco} ${tamanho === "grande" ? styles.grande : ""}`}>
      <span className={styles.escondido}>{formatarEuros(centimos)}</span>
      <span aria-hidden="true">
        <span className={styles.euros}>{euros.toLocaleString("pt-PT")}</span>
        <span className={styles.centimos}>,{resto} €</span>
      </span>
    </span>
  );
}
