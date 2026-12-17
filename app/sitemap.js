import { getAllDocs } from "../lib/docs";
import { SITE_URL } from "../lib/links";

const BASE_URL = SITE_URL;

export default function sitemap() {
  const lastModified = new Date();
  const staticPages = ["", "/demo", "/privacy", "/terms"].map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
  }));
  const docPages = getAllDocs().map((doc) => ({
    url: `${BASE_URL}/docs/${doc.slug}`,
    lastModified,
  }));
  return [...staticPages, ...docPages];
}
