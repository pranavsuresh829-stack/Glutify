import type { MetadataRoute } from "next";
import { deploymentMetadata, PUBLIC_URL } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  const { indexable } = deploymentMetadata(process.env.VERCEL_ENV);
  return {
    // Accessible pages must be crawlable so crawlers can see their noindex metadata.
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    ...(indexable ? { sitemap: new URL("sitemap.xml", PUBLIC_URL).href } : {}),
  };
}
