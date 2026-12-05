import { getPortfolioCategories, getPortfolioProjects } from "../../sanity/data";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import "./portfolio.css";
import Category from "../../components/Category";
import PortfolioList from "../../components/portfolio/PortfolioList";
import { CategoryProvider } from "../../context/category";

export const revalidate = 60;
export const metadata = { title: "Portfolio | Ria Choi", description: "Projects by Ria Choi" };

export default async function Portfolio() {
  const [projects, categories] = await Promise.all([getPortfolioProjects(), getPortfolioCategories()]);
  return (
    <main aria-label="Portfolio" className="portfolio-editorial">
      <LandingHeader activePage="/portfolio" />
      <div className="portfolio-content"><div className="portfolio-intro"><h1>Portfolio</h1><p>Explore my projects across design, development and digital experiences.</p></div>
      <CategoryProvider>
        <Category categories={categories} headingAs="h2" />
        <PortfolioList projects={projects} />
      </CategoryProvider></div>
      <Footer plain />
    </main>
  );
}
