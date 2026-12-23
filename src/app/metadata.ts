import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/content/links";
import type { Content } from "@/content/types";

const PATHS = { fr: "/", en: "/en" } as const;

export function metadataFor({ locale, meta }: Content): Metadata {
  const image = { url: `/og-${locale}.jpg`, width: 1200, height: 630, alt: meta.title };
  return {
    metadataBase: new URL(SITE_URL),
    title: meta.title,
    description: meta.description,
    authors: [{ name: "Quentin Courtade", url: SITE_URL }],
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon.svg", type: "image/svg+xml" },
      ],
      apple: "/apple-touch-icon.png",
    },
    alternates: { canonical: PATHS[locale], languages: { ...PATHS, "x-default": PATHS.fr } },
    openGraph: {
      type: "website",
      siteName: "Quentin Courtade",
      locale: locale === "fr" ? "fr_FR" : "en_US",
      title: meta.title,
      description: meta.description,
      url: PATHS[locale],
      images: [image],
    },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description, images: [image] },
  };
}

export const siteViewport: Viewport = { themeColor: "#07080d", colorScheme: "dark" };
