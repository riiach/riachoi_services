import { pageMetadata } from "../../lib/seo";
import { getPortfolioCategories, getPortfolioProjects } from "../../sanity/data";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import "./portfolio.css";
import PortfolioList from "../../components/portfolio/PortfolioList";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";

export const revalidate = 60;
export const metadata = pageMetadata("/portfolio", "Web Development Portfolio | Ria Choi", "Explore Ria Choi’s frontend, full-stack, and backend projects, with case studies and implementation details.");

export default async function Portfolio() {
  const [projects, categories] = await Promise.all([getPortfolioProjects(), getPortfolioCategories()]);
  return (
    <main aria-label="Portfolio" className="portfolio-editorial">
      <LandingHeader activePage="/portfolio" />
      <div className="portfolio-content"><div className="portfolio-intro"><div className="portfolio-hero-copy"><h1>Portfolio</h1><p>Explore my projects across design, development and digital experiences.</p></div><div className="portfolio-hero-blocks" aria-hidden="true">{[1, 2, 3, 4].map(number => (
        <div key={number} className="portfolio-hero-block">
          <img src={base + "/portfolio/hero-" + number + ".jpg"} width={1200} height={200} alt="" />
        </div>
      ))}</div></div>
      <PortfolioList projects={projects} categories={categories} /></div>
      <Footer plain />
    </main>
  );
}
