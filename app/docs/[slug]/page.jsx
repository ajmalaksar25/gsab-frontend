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
import rehypeHeadingAnchors from "../../../lib/rehype-heading-anchors";

/** A ```python fence immediately followed by a ```js fence renders as ONE tabbed block
 *  (the raw .md twins and llms.txt keep both fences in sequence — nothing agent-facing
 *  changes). Split the markdown into plain segments and python/js pairs. */
const PAIR = /(```python\n[\s\S]*?\n```)[ \t]*\n+[ \t]*(```(?:js|javascript)\n[\s\S]*?\n```)/g;

function splitPairs(raw) {
  const md = raw.replace(/\r\n/g, "\n"); // content files may be CRLF on Windows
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

function CodePanel({ children }) {
  return (
    <ReactMarkdown rehypePlugins={rehypePlugins} components={markdownComponents}>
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
  const url = `${SITE_URL}/docs/${doc.slug}`;
  return {
    title: doc.title,
    description: doc.summary,
    alternates: { canonical: `/docs/${doc.slug}` },
    openGraph: {
      title: `${doc.title} — GSAB Docs`,
      description: doc.summary,
      url,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${doc.title} — GSAB Docs`,
      description: doc.summary,
    },
  };
}

export default async function DocPage({ params }) {
  const { slug } = await params;
  const doc = load(slug);
  if (!doc) notFound();

  const all = getAllDocs();
  const idx = all.findIndex((d) => d.slug === slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx < all.length - 1 ? all[idx + 1] : null;
  const toc = extractHeadings(doc.content, { minDepth: 2, maxDepth: 3 });

  return (
    <>
      <div className="docpage__top">
        <span className="eyebrow">
          Docs · py v{PY_VERSION} · js v{JS_VERSION}
        </span>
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
                  <CodePanel key="py">{part.python}</CodePanel>,
                  <CodePanel key="js">{part.js}</CodePanel>,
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
          <Link href={`/docs/${prev.slug}`} className="docpage__prev">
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
