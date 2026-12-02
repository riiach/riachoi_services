// Isolate the home route in the disposable Pages build checkout.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('CI-only preview preparation');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = path.join(root, 'app');
const keep = new Set(['page.js', 'home-glass.module.css']);
for (const entry of await fs.readdir(app)) {
  if (!keep.has(entry)) await fs.rm(path.join(app, entry), { recursive: true, force: true });
}
await fs.writeFile(path.join(app, 'layout.js'), 'import "./preview.css";\nexport default function RootLayout({children}) { return <html lang="en"><body>{children}</body></html>; }\n');
await fs.writeFile(path.join(app, 'preview.css'), '*,*::before,*::after{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}\n');
await fs.writeFile(path.join(root, 'next.config.mjs'), 'export default { output: "export", basePath: "/riachoi_services", trailingSlash: true, images: { unoptimized: true } };\n');
