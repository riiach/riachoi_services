// Isolate the home route in the disposable Pages build checkout.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('CI-only preview preparation');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = path.join(root, 'app');
const keep = new Set(['page.js', 'home-glass.module.css', 'glass-logo.js', 'glass-burst.js']);
for (const entry of await fs.readdir(app)) {
  if (!keep.has(entry)) await fs.rm(path.join(app, entry), { recursive: true, force: true });
}
await fs.writeFile(path.join(app, 'layout.js'), 'import "./preview.css";\nimport { Inter, Doto, Goudy_Bookletter_1911 } from "next/font/google";\nconst inter = Inter({subsets:["latin"],variable:"--font-inter",display:"swap"});\nconst doto = Doto({subsets:["latin"],weight:"700",variable:"--font-doto",display:"swap"});\nconst goudy = Goudy_Bookletter_1911({subsets:["latin"],weight:"400",variable:"--font-goudy",display:"swap"});\nexport const viewport = {width:"device-width",initialScale:1,viewportFit:"cover"};\nexport default function RootLayout({children}) { return <html lang="en" className={[inter.variable,doto.variable,goudy.variable].join(" ")}><body>{children}</body></html>; }\n');
await fs.writeFile(path.join(app, 'preview.css'), '*,*::before,*::after{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}\n');
await fs.writeFile(path.join(root, 'next.config.mjs'), 'export default { output: "export", basePath: "/riachoi_services", trailingSlash: true, images: { unoptimized: true } };\n');

// Use only the runtime dependencies required by the isolated home route.
await fs.writeFile(path.join(root, 'package.json'), JSON.stringify({name:'home-preview',version:'1.0.0',private:true,scripts:{build:'next build'},dependencies:{next:'16.2.4',react:'19.2.4','react-dom':'19.2.4',three:'0.180.0','matter-js':'0.20.0','next-themes':"^0.4.6"}},null,2));
await fs.rm(path.join(root,'package-lock.json'),{force:true});
for (const name of ['postcss.config.mjs','postcss.config.js','postcss.config.cjs','tsconfig.json']) await fs.rm(path.join(root,name),{force:true});
