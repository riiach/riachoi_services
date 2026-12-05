import "./work.css";
import Link from "next/link";
import WorkExplorer from "../../components/work/WorkExplorer";
import { getWorkProjects } from "../../sanity/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Work | Ria Choi",
  description: "Selected client projects and interactive work by Ria Choi.",
};

export default async function WorkPage() {
  const projects = await getWorkProjects();
  return (
    <main aria-label="Work" className="work-editorial min-h-dvh">
      <header className="work-editorial-header"><Link className="work-editorial-brand" href="/">Ria Choi</Link><nav aria-label="Main navigation">{[["Home","/"],["About","/about"],["Works","/work"],["Portfolio","/portfolio"],["Blog","/blog"]].map(([label,href])=><Link key={href} href={href} aria-current={href==="/work"?"page":undefined}>{label}</Link>)}</nav><Link className="work-editorial-contact" href="/#contact">Get in touch</Link></header>
      <WorkExplorer projects={projects} />
      <footer className="work-editorial-footer"><div className="work-editorial-footer-main"><div><a href="mailto:riiachoii@gmail.com">riiachoii@gmail.com</a><p>Ria Choi Digital Solution Studio</p></div><nav aria-label="Footer navigation"><Link href="/about">About</Link><Link href="/portfolio">Portfolio</Link><Link href="/blog">Blog</Link><a href="https://contra.com/ria_choi_wzmyovc8">Contra</a></nav></div><div className="work-editorial-footer-bottom">© {new Date().getFullYear()} Ria Choi. All rights reserved.</div></footer>
    </main>
  );
}
