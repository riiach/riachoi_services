// Isolate the homepage and blog in the disposable Pages build checkout.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('CI-only preview preparation');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = path.join(root, 'app');
const originalGlobals = await fs.readFile(path.join(app, 'globals.css'), 'utf8');
const keep = new Set(['page.js', 'home-glass.module.css', 'glass-logo.js', 'glass-burst.js', 'blog', 'about', 'work', 'portfolio', 'pointer-focus.css']);
for (const entry of await fs.readdir(app)) {
  if (!keep.has(entry)) await fs.rm(path.join(app, entry), { recursive: true, force: true });
}
await fs.writeFile(path.join(app, 'layout.js'), 'import "./preview.css";\nimport { Inter, Doto, Goudy_Bookletter_1911 } from "next/font/google";\nconst inter = Inter({subsets:["latin"],variable:"--font-inter",display:"swap"});\nconst doto = Doto({subsets:["latin"],weight:"700",variable:"--font-doto",display:"swap"});\nconst goudy = Goudy_Bookletter_1911({subsets:["latin"],weight:"400",variable:"--font-goudy",display:"swap"});\nexport const viewport = {width:"device-width",initialScale:1,viewportFit:"cover"};\nexport default function RootLayout({children}) { return <html lang="en" className={[inter.variable,doto.variable,goudy.variable].join(" ")}><body>{children}</body></html>; }\n');
const globalCss = originalGlobals;
const articleCss = globalCss.slice(globalCss.indexOf('.blog-content {'), globalCss.indexOf('.scrollbar-hide {'));
await fs.writeFile(path.join(app, 'preview.css'), [
  '@layer theme,base,components,utilities;',
  '@import "tailwindcss/theme.css" layer(theme);',
  '@import "tailwindcss/utilities.css" layer(utilities);',
  '@import "./pointer-focus.css";',
  '@theme inline { --color-background:#fff; --color-foreground:#111; --color-accent:#444; --color-primary:#fff; --color-secondary:#eee; --font-doto:var(--font-doto); }',
  '*,*::before,*::after{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111} body{font-family:var(--font-inter),Inter,sans-serif}',
  '.blog-content{min-width:0;overflow-wrap:anywhere}.blog-content p{margin:1.25rem 0;line-height:1.8}.blog-content :is(h1,h2,h3,h4,h5,h6){margin:2rem 0 1rem;line-height:1.25;font-weight:650}.blog-content img{max-width:100%;height:auto}.blog-content pre{overflow:auto;max-width:100%}.blog-content a{color:inherit;overflow-wrap:anywhere}.blog-content ul{list-style:disc;padding-left:24px}.blog-content ol{list-style:decimal;padding-left:24px}',
  articleCss,
].join('\n'));
await fs.writeFile(path.join(root, 'next.config.mjs'), 'export default { output: "export", basePath: "/riachoi_services", trailingSlash: true, images: { unoptimized: true } };\n');

// Use the existing locked runtime versions needed by the home and blog.
await fs.writeFile(path.join(root, 'package.json'), JSON.stringify({
  name:'pages-preview',version:'1.0.0',private:true,scripts:{build:'next build --webpack'},
  dependencies:{next:'16.2.4',react:'19.2.4','react-dom':'19.2.4',three:'0.180.0','matter-js':'0.20.0','next-themes':"^0.4.6",
    '@sanity/client':'7.22.0','@sanity/image-url':'2.1.1','@portabletext/react':'6.2.0',
    'lucide-react':'1.14.0','highlight.js':'11.11.1','htmlparser2':'12.0.0','sonner':'2.0.7',
    tailwindcss:'4.3.0','@tailwindcss/postcss':'4.3.0'},
},null,2));
// Read only the existing published dataset; do not expose a CMS write token.
await fs.writeFile(path.join(root,'sanity','client.js'), `import { createClient } from "@sanity/client";
export const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "lvpvhyay",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "blog",
  apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2025-01-01",
  perspective: "published",
  useCdn: false,
});
`);
await fs.rm(path.join(root,'package-lock.json'),{force:true});
for (const name of ['tsconfig.json']) await fs.rm(path.join(root,name),{force:true});

 // Convert only the disposable Pages checkout to static Work routes.
const workIndex = path.join(app,'work','page.js');
const workDetail = path.join(app,'work','[slug]','page.js');
await fs.writeFile(workIndex,(await fs.readFile(workIndex,'utf8')).replace('export const dynamic = "force-dynamic";','export const dynamic = "force-static";'));
await fs.writeFile(workDetail,(await fs.readFile(workDetail,'utf8')).replace('import { getWorkProject }','import { getWorkProject, getWorkProjects }').replace('export const dynamic = "force-dynamic";','export const dynamic = "force-static";').replace('export function generateStaticParams() { return []; }','export async function generateStaticParams() { return (await getWorkProjects()).filter(project => project.slug).map(project => ({slug:project.slug})); }'));
const dataFile = path.join(root,'sanity','data.js');
await fs.writeFile(dataFile,(await fs.readFile(dataFile,'utf8')).replace('const workOptions = { cache: "no-store" };','const workOptions = options;'));

const portfolioIndex = path.join(app,'portfolio','page.js');
await fs.writeFile(portfolioIndex,(await fs.readFile(portfolioIndex,'utf8')).replace('export const revalidate = 60;','export const dynamic = "force-static";'));
const portfolioDetail = path.join(app,'portfolio','[slug]','page.js');
await fs.writeFile(portfolioDetail,(await fs.readFile(portfolioDetail,'utf8')).replace('export const revalidate = 60;','export const dynamic = "force-static";').replace('import { getPortfolioProject }','import { getPortfolioProject, getPortfolioProjects }').replace('export function generateStaticParams() { return []; }','export async function generateStaticParams() { const params = (await getPortfolioProjects()).filter(project => project.slug).map(project => ({slug:project.slug})); return params.length ? params : [{slug:"__empty"}]; }'));
