export const alt = "GSAB: a database your whole team can edit. The words are built from spreadsheet cells.";
export const size = { width: 1200, height: 630 };

/** Next.js drops the site's share image and address as soon as a page sets its own `openGraph`. */
export function pageMeta({
  title,
  shareTitle = `${title} — GSAB`,
  description,
  path,
  type = "website",
  image = { url: "/opengraph-image", alt },
}) {
  const images = [{ ...image, ...size }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shareTitle, description, url: path, siteName: "GSAB", type, images },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}
