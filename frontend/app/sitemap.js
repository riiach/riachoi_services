import { getPortfolioProjects, getPosts, getWorkProjects } from "../sanity/data";
import { isBlogPost } from "./blog/blogFilters";
import { portfolioExample } from "./portfolio/example";
import { siteUrl } from "../lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const [posts, projects, work] = await Promise.all([getPosts(), getPortfolioProjects(), getWorkProjects()]);
  const paths = [
    "/", "/about", "/about/systems-and-technical-documents", "/work", "/portfolio", "/blog", "/certification",
    ...posts.filter(isBlogPost).map(post => "/blog/" + encodeURIComponent(post.slug)),
    ...[portfolioExample, ...projects].map(project => project.detailRoute || project.slug).filter(Boolean)
      .map(slug => "/portfolio/" + encodeURIComponent(slug)),
    ...work.filter(project => project.slug).map(project => "/work/" + encodeURIComponent(project.slug)),
  ];
  return [...new Set(paths)].map(path => ({ url: siteUrl(path) }));
}
