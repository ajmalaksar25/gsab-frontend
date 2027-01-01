import { getDoc, getDocSlugs } from "../../../../lib/docs";
import { shareImage } from "../../../../lib/share-image";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getDocSlugs().map((slug) => ({ slug }));
}

export async function GET(request, { params }) {
  const { slug } = await params;
  const { seoTitle, title } = getDoc(slug);
  return shareImage(seoTitle ?? title);
}
