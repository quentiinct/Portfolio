import type { ReactNode } from "react";
import { en } from "@/content/en";
import { fontVariables } from "../fonts";
import "../globals.css";
import { metadataFor, siteViewport } from "../metadata";

export const metadata = metadataFor(en);
export const viewport = siteViewport;

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
