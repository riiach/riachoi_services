import styles from "./home-glass.module.css";

export const metadata = {
  title: "Ria Choi Digital Solution Studio",
  description: "Ria Choi Digital Solution Studio",
};

export default function Home() {
  return (
    <main className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <div className={styles.cards} aria-hidden="true">
        {[0, 1, 2].map((card) => <div key={card} className={styles.glass} />)}
      </div>
    </main>
  );
}
