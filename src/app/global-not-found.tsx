import type { Metadata } from "next";
import { fontVariables } from "./fonts";
// First of the styles, here as in the layouts: the order decides which rule wins, on every page.
import "./globals.css";
import { Grain } from "@/components/Grain";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page introuvable, Quentin Courtade", robots: { index: false }, icons: { icon: "/favicon.svg" } };

export default function NotFound() {
  return (
    <html lang="fr" className={fontVariables}>
      <body className={styles.body}>
        <div className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero.webp" alt="" width={1200} height={827} className={styles.picture} />
        </div>
        <main className={styles.main}>
          <h1 className={styles.title}>Page introuvable</h1>
          <p className="lead">
            Cette adresse ne mène nulle part. <span lang="en">This address leads nowhere.</span>
          </p>
          <p className={styles.actions}>
            {/* A full page load on purpose: this page sits outside both language layouts. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="button">
              Retour à l’accueil
            </a>
            <a href="/en" className="textLink" lang="en" hrefLang="en">
              Home page in English
            </a>
          </p>
        </main>
        <Grain />
      </body>
    </html>
  );
}
