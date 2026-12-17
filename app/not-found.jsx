import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="docs" id="main-content">
        <div className="wrap" style={{ maxWidth: 760 }}>
          <header className="docs__hero">
            <span className="eyebrow">404</span>
            <h1 className="display">Page not found</h1>
            <p>The page you asked for does not exist or may have moved.</p>
          </header>
          <section className="doc-sec">
            <p>
              <Link href="/">Return home</Link> or <Link href="/docs">read the documentation</Link>.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
