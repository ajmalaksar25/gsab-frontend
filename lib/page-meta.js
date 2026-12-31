export const alt = "GSAB: a database your whole team can edit. The words are built from spreadsheet cells.";
export const size = { width: 1200, height: 630 };

/** Search and share metadata for one page. Next.js drops the site's share image and address
 *  as soon as a page sets its own `openGraph`, so each page states them again. */
export function pageMeta({ title, shareTitle = `${title} — GSAB`, description, path, type = "website" }) {
  const images = [{ url: "/opengraph-image", alt, ...size }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shareTitle, description, url: path, siteName: "GSAB", type, images },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}
