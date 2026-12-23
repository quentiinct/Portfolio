import type { MetadataRoute } from "next";
import { fr } from "@/content/fr";

const BACKGROUND = "#07080d";

/** What a phone shows when the site is added to its home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quentin Courtade",
    short_name: "Q. Courtade",
    description: fr.meta.description,
    lang: "fr",
    start_url: "/",
    display: "browser",
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
