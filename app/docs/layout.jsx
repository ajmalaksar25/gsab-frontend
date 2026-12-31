import DocsNav from "../../components/DocsNav";
import SiteFooter from "../../components/SiteFooter";
import SiteHeader from "../../components/SiteHeader";
import { getAllDocs } from "../../lib/docs";

export default function DocsLayout({ children }) {
  const docs = getAllDocs().map(({ slug, title }) => ({ slug, title }));
  return (
    <>
      <SiteHeader />
      <main className="docs" id="main-content">
        <aside className="docs__nav">
          <DocsNav docs={docs} />
        </aside>
        <article className="docs__body">{children}</article>
      </main>
      <SiteFooter />
    </>
  );
}
