import { pageMetadata } from "../../lib/seo";
import "./work.css";
import WorkExplorer from "../../components/work/WorkExplorer";
import { getWorkProjects } from "../../sanity/data";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("/work", "Client Work & Interactive Websites | Ria Choi Studio", "Explore client websites, brand systems, and interactive digital experiences designed and built by Ria Choi.");

export default async function WorkPage() {
  const projects = await getWorkProjects();
  return (
    <main aria-label="Work" className="min-h-dvh work-index-page">
      <WorkExplorer projects={projects} />
      <section className="work-promo-section" aria-label="External portfolio banner">
        <div className="work-promo-banner" aria-hidden="true">
          <div className="work-promo-image" />
        </div>
      </section>
    </main>
  );
}
