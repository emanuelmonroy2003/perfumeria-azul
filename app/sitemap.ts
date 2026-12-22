import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://perfumeria-azul.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/legal/privacidad`, lastModified, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/legal/terminos`, lastModified, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/legal/cambios`, lastModified, changeFrequency: "yearly", priority: 0.2 },
  ];
}
