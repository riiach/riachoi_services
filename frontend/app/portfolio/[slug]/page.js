import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortfolioProject, getPortfolioProjectById, getPortfolioProjects } from "../../../sanity/data";
import { getPortfolioImages } from "../../../lib/util/portfolio-images";
import { getProjectTags } from "../../../lib/util/portfolio";
import { urlFor } from "../../../sanity/image";
import LandingHeader from "../../../components/layout/LandingHeader";
import Footer from "../../../components/layout/Footer";
import BlogContent from "../../../sections/content/BlogContent";
import styles from "../../blog/blog.module.css";
import { portfolioExample } from "../example";

export const revalidate = 60;
export async function generateStaticParams() {
  const projects = process.env.NEXT_PUBLIC_PAGES_BASE_PATH ? await getPortfolioProjects() : [];
  return [...new Set([portfolioExample.slug, ...projects.flatMap(p => [p.detailRoute, p.slug]).filter(Boolean)])].map(slug => ({slug}));
}
async function loadProject(slug) {
  if (slug === portfolioExample.slug) return portfolioExample;
  const projects = await getPortfolioProjects();
  const match = projects.find(p => p.detailRoute === slug);
  return match ? getPortfolioProjectById(match._id) : getPortfolioProject(slug);
}
export async function generateMetadata({params}) {
  const project = await loadProject((await params).slug);
  return project ? {title: project.title + " | Ria Choi", description: project.summary || ""} : {title:"Project not found"};
}
export default async function PortfolioProject({params}) {
  const project = await loadProject((await params).slug);
  if (!project) notFound();
  const images = getPortfolioImages(project, image => urlFor(image).width(1600).url());
  const post = {...project, publishedAt:project.projectDate, keyword:getProjectTags(project).join(", "), featuredImageUrl:project.featuredImageUrl || images[0]?.src, content:project.content || []};
  return <main className={styles.shell}><LandingHeader activePage="/portfolio" /><section className={styles.article}><Link href="/portfolio" className={styles.back}>← Portfolio</Link><BlogContent post={post} hideNavigation portfolio />
  {(project.liveSite || project.githubRepo || project.documentation?.length > 0) && <nav aria-label="Project links">
    <ul>
      {project.liveSite && <li><a href={project.liveSite}>Live site</a></li>}
      {project.githubRepo && <li><a href={project.githubRepo}>GitHub repository</a></li>}
      {project.documentation?.map(item => <li key={item.label + item.url}><a href={item.url}>{item.label}</a></li>)}
    </ul>
  </nav>}</section><Footer plain /></main>;
}
