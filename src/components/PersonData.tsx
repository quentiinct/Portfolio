import { LINKS, SITE_URL } from "@/content/links";
import type { Content } from "@/content/types";

/** Tells search engines who this page is about. */
export function PersonData({ content }: { content: Content }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Quentin Courtade",
    url: SITE_URL,
    description: content.meta.description,
    address: { "@type": "PostalAddress", addressLocality: "Bordeaux", addressCountry: "FR" },
    affiliation: { "@type": "CollegeOrUniversity", name: "Université de Bordeaux" },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      name: "eJPT, Junior Penetration Tester",
      credentialCategory: "certification",
      recognizedBy: { "@type": "Organization", name: "INE" },
      url: LINKS.ejpt,
    },
    knowsAbout: content.path.topics.map((topic) => topic.name),
    sameAs: [LINKS.linkedIn, LINKS.github, LINKS.hackTheBox, LINKS.tryHackMe],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
