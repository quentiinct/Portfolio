import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/links";

const languages = { fr: SITE_URL, en: `${SITE_URL}/en` };

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(languages).map((url) => ({ url, alternates: { languages } }));
}
