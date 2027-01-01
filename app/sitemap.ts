import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const routes = [
    "",
    "/pdf-to-md",
    "/docx-to-md",
    "/excel-to-md",
    "/json-to-md",
    "/html-to-md",
    "/image-to-md",
    "/youtube-to-md",
    "/url-to-md",
    "/md-to-pdf",
    "/md-to-docx",
    "/md-to-image",
    "/online-md-editor",
    "/batch",
    "/extension",
    "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({ url: `${SITE_URL}${route}`, changeFrequency: "monthly", priority: route ? 0.8 : 1 }));
}
