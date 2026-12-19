import styles from "./PassosCompra.module.css";

const PASSOS = ["Carrinho", "Entrega e dados", "Pagamento"] as const;

/** Indicador dos passos da compra (1 = carrinho, 2 = entrega e dados, 3 = pagamento). */
export function PassosCompra({ atual }: { atual: 1 | 2 | 3 }) {
  return (
    <ol className={styles.passos} aria-label="Passos da compra">
      {PASSOS.map((nome, i) => {
        const n = i + 1;
        const estado = n < atual ? styles.feito : n === atual ? styles.atual : "";
        return (
          <li key={nome} className={`${styles.passo} ${estado}`} aria-current={n === atual ? "step" : undefined}>
            <span className={styles.numero}>{n < atual ? "✓" : n}</span>
            <span className={styles.nome}>{nome}</span>
          </li>
        );
      })}
    </ol>
  );
}
