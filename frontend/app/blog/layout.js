import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import styles from "./blog.module.css";

export default function BlogLayout({ children }) {
  return (
    <main className={styles.shell}>
      <LandingHeader activePage="/blog" />
      {children}
      <Footer plain />
    </main>
  );
}
