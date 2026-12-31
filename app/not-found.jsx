import Link from "next/link";

import CellArt from "../components/CellArt";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

const REF = [{ text: "#REF!", x: 2, y: 2, by: "code" }];

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="sheet" id="main-content">
        <div className="row">
          <CellArt lines={REF} cols={29} rows={11} layers={24} />
        </div>
        <section className="row top">
          <h1>Page not found</h1>
          <p>That reference points to a page that does not exist or has moved.</p>
          <div className="lost__go">
            <Link className="btn" href="/">
              Return home
            </Link>
            <Link className="btn btn--quiet" href="/docs">
              Read the documentation
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
