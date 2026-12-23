import type { Content } from "@/content/types";
import { Contact } from "./Contact";
import { Glow } from "./Glow";
import { Grain } from "./Grain";
import { Hero } from "./Hero";
import { HeroScreen } from "./HeroScreen";
import { Path } from "./Path";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SmoothScroll } from "./SmoothScroll";
import { Stars } from "./Stars";
import { Tools } from "./Tools";
import { Writeups } from "./Writeups";

export function HomePage({ content }: { content: Content }) {
  return (
    <>
      <SmoothScroll />
      <Glow />
      <Stars />
      <a href="#main" className="skipLink">
        {content.skipLink}
      </a>
      <SiteHeader nav={content.nav} otherLocale={content.locale === "fr" ? "en" : "fr"} />
      <main id="main" tabIndex={-1}>
        <HeroScreen>
          <Hero content={content} />
        </HeroScreen>
        <Writeups content={content} />
        <Tools content={content} />
        <Path content={content} />
        <Contact contact={content.contact} />
      </main>
      <SiteFooter />
      <Grain />
    </>
  );
}
