import { getAllDocs } from "../lib/docs";
import { SITE_URL } from "../lib/links";

export default function sitemap() {
  const lastModified = new Date();
  const staticPages = ["", "/ai-agents", "/changelog", "/demo", "/privacy", "/terms"].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
  }));
  const docPages = getAllDocs().map((doc) => ({
    url: `${SITE_URL}/docs/${doc.slug}`,
    lastModified,
  }));
  return [...staticPages, ...docPages];
}
