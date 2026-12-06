export const siteOrigin = "https://riachoistudio.com";
export const siteTitle = "Ria Choi Studio | Web Design & Development";
export const siteDescription = "Independent web design and development by Ria Choi. Explore responsive websites, e-commerce experiences, and interactive projects built from design to deployment.";

export function siteUrl(path) {
  return new URL(path, siteOrigin).href;
}

export function pageMetadata(path, title, description, image = "/new_logo_circle.png", type = "website") {
  const url = siteUrl(path);
  const imageUrl = siteUrl(image);
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { type, siteName: "Ria Choi Studio", url, title, description, images: [{ url: imageUrl, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
  };
}
