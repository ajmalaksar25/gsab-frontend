import { Recursive } from "next/font/google";
import "./globals.css";

import { AUTHOR_SITE, JS_VERSION, NPM_JS, PY_VERSION, PYPI, SITE_URL } from "../lib/links";

const recursive = Recursive({
  subsets: ["latin"],
  axes: ["CASL", "MONO"],
  variable: "--font",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GSAB — Google Sheets as a Backend",
    template: "%s — GSAB",
  },
  description:
    "A database-like interface for Google Sheets, with Python and JavaScript clients. Schemas, validation, encryption, CRUD, live polling, MCP and CLI tooling.",
  keywords: ["google sheets", "database", "backend", "python", "javascript", "typescript", "gsab", "gsab-js", "cli", "mcp"],
  authors: [{ name: "Ajmal Aksar", url: AUTHOR_SITE }],
  openGraph: {
    title: "GSAB — Google Sheets as a Backend",
    description:
      "Turn a Google Sheet into an app backend with Python or JavaScript. Schemas, encryption, CRUD, live polling, MCP and CLI tooling.",
    url: SITE_URL,
    siteName: "GSAB",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GSAB — Google Sheets as a Backend",
    description:
      "Turn a Google Sheet into an app backend with Python or JavaScript. Schemas, encryption, CRUD, live polling, MCP and CLI tooling.",
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#11131c" },
  ],
};

const themeInit = `(function(){try{var t=null;try{t=localStorage.getItem('gsab-theme');}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "GSAB",
      alternateName: "Google Sheets as a Backend",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Cross-platform",
      description:
        "A database-like interface for Google Sheets: schemas, validation, field encryption, async CRUD and a friction-free CLI.",
      url: SITE_URL,
      downloadUrl: PYPI,
      softwareVersion: PY_VERSION,
      license: "https://opensource.org/licenses/MIT",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@type": "Person", name: "Ajmal Aksar", url: AUTHOR_SITE },
    },
    {
      "@type": "SoftwareApplication",
      name: "gsab-js",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Cross-platform",
      description:
        "JavaScript and TypeScript client for Google Sheets as a Backend: browser reads, authenticated CRUD, queries, realtime watch and React bindings.",
      url: SITE_URL,
      downloadUrl: NPM_JS,
      softwareVersion: JS_VERSION,
      license: "https://opensource.org/licenses/MIT",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      author: { "@type": "Person", name: "Ajmal Aksar", url: AUTHOR_SITE },
    },
    {
      "@type": "WebSite",
      name: "GSAB",
      url: SITE_URL,
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={recursive.variable}
    >
      <head>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: themeInit }} />
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.code=localStorage.getItem('gsab-lang')||''}catch{}" }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
        <p id="say" className="sr-only" role="status" />
      </body>
    </html>
  );
}
