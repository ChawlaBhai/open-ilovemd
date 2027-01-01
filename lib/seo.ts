import { Metadata } from "next";

/** The address of your site, used in canonical links, the sitemap and sharing pictures. Set NEXT_PUBLIC_SITE_URL when you put it online. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "ILoveMD";
export const DEFAULT_TITLE = "ILoveMD: turn PDF, Word, Excel and more into Markdown";
export const DEFAULT_DESCRIPTION =
  "Turn PDF, Word, Excel, CSV, JSON, XML, HTML and pictures into clean Markdown for language models. The work happens in your browser and your files are not uploaded.";

export function constructMetadata({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  canonical,
  keywords = [
    "Markdown converter",
    "PDF to MD",
    "DOCX to Markdown",
    "Excel to Markdown",
    "JSON to Markdown",
    "Markdown to PDF",
    "LLM Markdown RAG",
    "ILoveMD",
  ],
  noIndex = false,
}: {
  title?: string;
  description?: string;
  /** The page's own address. Leave it out only where there is none, like the 404 page. */
  canonical?: string;
  keywords?: string[];
  noIndex?: boolean;
} = {}): Metadata {
  const fullCanonicalUrl = !canonical ? undefined : canonical.startsWith("http")
    ? canonical
    : `${SITE_URL}${canonical.startsWith("/") ? canonical : `/${canonical}`}`;

  return {
    title,
    description,
    keywords,
    metadataBase: new URL(SITE_URL),
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.png", type: "image/png", sizes: "48x48" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/favicon.ico",
      apple: [
        { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      ],
    },
    ...(fullCanonicalUrl ? { alternates: { canonical: fullCanonicalUrl } } : {}),
    openGraph: {
      title,
      description,
      ...(fullCanonicalUrl ? { url: fullCanonicalUrl } : {}),
      siteName: SITE_NAME,
      locale: "en_US",
      type: "website",
      images: [
        {
          url: `${SITE_URL}/card.png`,
          secureUrl: `${SITE_URL}/card.png`,
          type: "image/png",
          width: 1200,
          height: 630,
          alt: "ILoveMD: turn documents into Markdown",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/card.png`],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export function generateWebSiteSchema() {
  return { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description: DEFAULT_DESCRIPTION };
}

export function generateOrganizationSchema() {
  return { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon-512.png` };
}

export function generateSoftwareAppSchema({
  name,
  description,
  url,
  operatingSystem = "Web, Windows, macOS, Linux, Chrome OS",
  applicationCategory = "DeveloperApplication",
}: {
  name: string;
  description: string;
  url: string;
  operatingSystem?: string;
  applicationCategory?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `${name} | ILoveMD`,
    description,
    url: `${SITE_URL}${url}`,
    applicationCategory,
    operatingSystem,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}

export function generateBreadcrumbSchema(items: { name: string; item: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: it.name,
      item: `${SITE_URL}${it.item.startsWith("/") ? it.item : `/${it.item}`}`,
    })),
  };
}
