import { Fraunces, Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

import { AUTHOR_SITE, JS_VERSION, NPM_JS, PY_VERSION, PYPI, SITE_URL } from "../lib/links";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GSAB — Google Sheets as a Backend",
    template: "%s — GSAB",
  },
  alternates: { canonical: "/" },
  description:
    "A database-like interface for Google Sheets, with Python and JavaScript clients. Schemas, validation, encryption, CRUD, realtime reads, MCP and CLI tooling.",
  keywords: ["google sheets", "database", "backend", "python", "javascript", "typescript", "gsab", "gsab-js", "cli", "mcp"],
  authors: [{ name: "Ajmal Aksar", url: AUTHOR_SITE }],
  openGraph: {
    title: "GSAB — Google Sheets as a Backend",
    description:
      "Turn Google Sheets into a real backend with Python or JavaScript. Schemas, encryption, CRUD, realtime reads, MCP and CLI tooling.",
    url: SITE_URL,
    siteName: "GSAB",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GSAB — Google Sheets as a Backend",
    description:
      "Turn Google Sheets into a real backend with Python or JavaScript. Schemas, encryption, CRUD, realtime reads, MCP and CLI tooling.",
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#101210" },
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
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <head>
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className="grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
