import type { MetadataRoute } from "next";
import { deploymentMetadata, PUBLIC_PAGES, publicPage } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!deploymentMetadata(process.env.VERCEL_ENV).indexable) return [];
  return PUBLIC_PAGES.map(path => ({ url: publicPage(path) }));
}
