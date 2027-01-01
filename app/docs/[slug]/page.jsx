import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

import CodeTabs from "../../../components/CodeTabs";
import CopyCodeButtons from "../../../components/CopyCodeButtons";
import CopyPageButton from "../../../components/CopyPageButton";
import { extractHeadings, getAllDocs, getDoc, getDocSlugs } from "../../../lib/docs";
import { JS_VERSION, PY_VERSION, SITE_URL } from "../../../lib/links";
import { pageMeta } from "../../../lib/page-meta";
import rehypeHeadingAnchors from "../../../lib/rehype-heading-anchors";

const PAIR = /(```python\n[\s\S]*?\n```)[ \t]*\n+[ \t]*(```(?:js|javascript)\n[\s\S]*?\n```)/g;

function splitPairs(md) {
  const parts = [];
  let last = 0;
  for (const m of md.matchAll(PAIR)) {
    if (m.index > last) parts.push({ md: md.slice(last, m.index) });
    parts.push({ python: m[1], js: m[2] });
    last = m.index + m[0].length;
  }
  if (last < md.length) parts.push({ md: md.slice(last) });
  return parts;
}

function MarkdownLink({ href = "", children, node, ...props }) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

const markdownComponents = { a: MarkdownLink };
const rehypePlugins = [rehypeSlug, rehypeHeadingAnchors, [rehypeHighlight, { detect: true, ignoreMissing: true }]];

function Markdown({ children }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={rehypePlugins} components={markdownComponents}>
      {children}
    </ReactMarkdown>
  );
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getDocSlugs().map((slug) => ({ slug }));
}

function load(slug) {
  try {
    return getDoc(slug);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const doc = load(slug);
  if (!doc) return {};
  const metadata = pageMeta({
    title: doc.title,
    shareTitle: `${doc.title} — GSAB Docs`,
    description: doc.summary,
    path: `/docs/${doc.slug}`,
    type: "article",
    image: { url: `/docs/${doc.slug}/share.png`, alt: `GSAB Docs: ${doc.seoTitle ?? doc.title}` },
  });
  if (doc.seoTitle) {
    metadata.title = { absolute: doc.seoTitle };
    metadata.openGraph.title = doc.seoTitle;
  }
  return metadata;
}

function DocStructuredData({ doc }) {
  const url = `${SITE_URL}/docs/${doc.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: doc.title,
        description: doc.summary,
        url,
        image: `${url}/share.png`,
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "GSAB", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Docs", item: `${SITE_URL}/docs` },
          { "@type": "ListItem", position: 3, name: doc.title, item: url },
        ],
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export default async function DocPage({ params }) {
  const { slug } = await params;
  const doc = load(slug);
  if (!doc) notFound();

  const all = getAllDocs();
  const idx = all.findIndex((d) => d.slug === slug);
  const prev = all[idx - 1];
  const next = all[idx + 1];
  const toc = extractHeadings(doc.content, { minDepth: 2, maxDepth: 3 });

  return (
    <>
      <DocStructuredData doc={doc} />
      <div className="docpage__top">
        <p>
          Python {PY_VERSION}, JavaScript {JS_VERSION}
        </p>
        <CopyPageButton slug={doc.slug} title={doc.title} markdown={doc.content} />
      </div>

      <div className="docpage__contentgrid">
        <CopyCodeButtons className="doc-md">
          {splitPairs(doc.content).map((part, i) =>
            part.md !== undefined ? (
              <Markdown key={i}>{part.md}</Markdown>
            ) : (
              <CodeTabs
                key={i}
                tabs={[{ label: "Python" }, { label: "JavaScript" }]}
                panels={[
                  <Markdown key="py">{part.python}</Markdown>,
                  <Markdown key="js">{part.js}</Markdown>,
                ]}
              />
            ),
          )}
        </CopyCodeButtons>

        {toc.length > 0 && (
          <aside className="doc-toc" aria-label="On this page">
            <p>On this page</p>
            <nav aria-label="Table of contents">
              {toc.map((heading) => (
                <Link key={`${heading.id}-${heading.text}`} href={`#${heading.id}`} className={`doc-toc__l${heading.depth}`}>
                  {heading.text}
                </Link>
              ))}
            </nav>
          </aside>
        )}
      </div>

      <nav className="docpage__pager" aria-label="Documentation pagination">
        {prev ? (
          <Link href={`/docs/${prev.slug}`}>
            ← {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/docs/${next.slug}`} className="docpage__next">
            {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
