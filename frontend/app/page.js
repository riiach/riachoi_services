import styles from "./home-glass.module.css";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation" },
  { file: "dashboard.gif", label: "Startups" },
  { file: "cart.gif", label: "E-Commerce" },
];

export default function Home() {
  return (
    <main className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <div className={styles.cards} aria-label="Services">
        {cards.map(({file,label}) => (
          <figure className={styles.item} key={file}>
            <div className={styles.glass}>
              <img src={base + "/cards/" + file} alt={label + " animation"} draggable={false} />
            </div>
            <figcaption className={styles.caption}>{label}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
