import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortfolioProject, getPortfolioProjects } from "../../../sanity/data";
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
  return [...new Set([portfolioExample.slug, ...projects.map(p => p.slug).filter(Boolean)])].map(slug => ({slug}));
}
async function loadProject(slug) {
  return slug === portfolioExample.slug ? portfolioExample : getPortfolioProject(slug);
}
export async function generateMetadata({params}) {
  const project = await loadProject((await params).slug);
  return project ? {title: project.title + " | Ria Choi", description: project.summary || ""} : {title:"Project not found"};
}
export default async function PortfolioProject({params}) {
  const project = await loadProject((await params).slug);
  if (!project) notFound();
  const images = getPortfolioImages(project, image => urlFor(image).width(1600).url());
  const post = {...project, publishedAt:project.projectDate, keyword:getProjectTags(project).join(", "), featuredImageUrl:images[0]?.src, content:project.content || []};
  return <main className={styles.shell}><LandingHeader activePage="/portfolio" /><section className={styles.article}><Link href="/portfolio" className={styles.back}>← Portfolio</Link><BlogContent post={post} hideNavigation portfolio /></section><Footer plain /></main>;
}
