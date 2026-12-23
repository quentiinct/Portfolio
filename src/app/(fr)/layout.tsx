import type { ReactNode } from "react";
import { fr } from "@/content/fr";
import { fontVariables } from "../fonts";
import "../globals.css";
import { metadataFor, siteViewport } from "../metadata";

export const metadata = metadataFor(fr);
export const viewport = siteViewport;

export default function FrenchLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
