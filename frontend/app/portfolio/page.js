import { getPortfolioCategories, getPortfolioProjects } from "../../sanity/data";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import "./portfolio.css";
import { portfolioExample } from "./example";
import PortfolioList from "../../components/portfolio/PortfolioList";

export const revalidate = 60;
export const metadata = { title: "Portfolio | Ria Choi", description: "Projects by Ria Choi" };

export default async function Portfolio() {
  const [projects, categories] = await Promise.all([getPortfolioProjects(), getPortfolioCategories()]);
  return (
    <main aria-label="Portfolio" className="portfolio-editorial">
      <LandingHeader activePage="/portfolio" />
      <div className="portfolio-content"><div className="portfolio-intro"><div className="portfolio-hero-copy"><h1>Portfolio</h1><p>Explore my projects across design, development and digital experiences.</p></div><div className="portfolio-hero-blocks" aria-hidden="true">{Array.from({length:4}, (_, index) => <div key={index} className="portfolio-hero-block" />)}</div></div>
      <PortfolioList projects={[portfolioExample,...projects]} categories={categories} /></div>
      <Footer plain />
    </main>
  );
}
