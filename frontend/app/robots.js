import { siteUrl } from "../lib/seo";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api/guestbook"] },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
