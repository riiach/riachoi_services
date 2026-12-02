// Prepare a disposable GitHub Actions checkout for static export.
// Never run this against a local working tree or production deployment.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('CI-only preview preparation');
const root = fileURLToPath(new URL('../', import.meta.url));
const edit = async (name, transform) => {
  const file = path.join(root, name);
  const before = await fs.readFile(file, 'utf8');
  const after = transform(before);
  if (before === after) throw new Error('Expected source pattern missing: ' + name);
  await fs.writeFile(file, after);
};
await edit('next.config.mjs', s => s.replace('reactCompiler: true,', "reactCompiler: true,\n  output: 'export',\n  basePath: '/riachoi_services',\n  trailingSlash: true,").replace('images: {', 'images: {\n    unoptimized: true,'));
for (const dir of ['app/api', 'app/studio']) await fs.rm(path.join(root, dir), {recursive:true, force:true});
await edit('sanity/data.js', s => s.replace('revalidate: 60', 'revalidate: false').replace('const workOptions = { cache: "no-store" };', 'const workOptions = options;'));
for (const [file, getter] of [['blog','getPosts'],['portfolio','getPortfolioProjects'],['work','getWorkProjects'],['embedded','getPosts']]) {
  await edit('app/'+file+'/[slug]/page.js', s => {
    s = s.replace(/export const dynamic = "force-dynamic";/g, '').replace(/export const revalidate = 60;/g, 'export const revalidate = false;');
    const fn = 'export async function generateStaticParams() { const params = (await '+getter+'()).filter(item => typeof item.slug === "string" && item.slug.length).map(item => ({ slug: item.slug })); return params.length ? params : [{ slug: "__empty_preview__" }]; }';
    if (!new RegExp('import\\s*\\{[^}]*\\b'+getter+'\\b[^}]*\\}\\s*from').test(s)) s = 'import { '+getter+' } from "../../../sanity/data";\n'+s;
    if (/export function generateStaticParams\(\)\s*\{\s*return \[\];\s*\}/.test(s)) return s.replace(/export function generateStaticParams\(\)\s*\{\s*return \[\];\s*\}/,fn);
    return fn+'\n'+s;
  });
}
for (const file of ['app/work/page.js','app/portfolio/page.js']) await edit(file,s=>s.replace(/export const dynamic = "force-dynamic";/g,'').replace(/export const revalidate = 60;/g,'export const revalidate = false;'));
await edit('app/search/page.js', s => s.replace('SearchPage({ searchParams })','SearchPage()').replace('const params = await searchParams;', 'const params = {};'));
await edit('app/layout.js', s => s.replace('          <Analytics />','').replace('          <SpeedInsights />',''));
