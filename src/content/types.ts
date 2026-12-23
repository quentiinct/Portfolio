import type { WRITEUP_LINKS } from "./links";

export type Locale = "fr" | "en";
export type WriteupId = keyof typeof WRITEUP_LINKS;

export type ChainLink = { title: string; weakness: string; code: string; fix: string };

export type Chain = {
  id: WriteupId;
  name: string;
  /** Platform and level, as the platform names them. */
  source: string;
  summary: string;
  links: readonly ChainLink[];
  /** What the attacker walks away with. */
  target: string;
};

export type Tool = {
  name: string;
  pitch: string;
  facts: readonly { term: string; detail: string }[];
  stack: string;
  codeLabel: string;
  downloadLabel: string;
  imageAlt: string;
};

export type Credential = {
  /** An earned credential is drawn as a finished key, the others as keys being cut. */
  earned: boolean;
  title: string;
  issuer: string;
  status: string;
  detail: string;
  link?: { label: string; href: string };
};

export type ChainsCopy = {
  tabsLabel: string;
  fixLabel: string;
  applyFix: string;
  removeFix: string;
  reached: string;
  safe: string;
  readWriteup: string;
  announceReached: string;
  announceFixed: string;
};

export type Content = {
  locale: Locale;
  meta: { title: string; description: string };
  skipLink: string;
  nav: {
    label: string;
    items: readonly { href: string; label: string }[];
    otherLocale: { href: string; label: string; short: string };
  };
  /** The headline has one entry per line: it is struck and bent line by line. */
  hero: { headline: readonly string[]; role: string; lead: string; contact: string; writeups: string };
  writeups: {
    title: string;
    intro: string;
    chains: readonly Chain[];
    ui: ChainsCopy;
    all: string;
    profiles: string;
  };
  tools: { title: string; intro: string; feather: Tool; firstcut: Tool };
  path: { title: string; credentials: readonly Credential[]; topicsTitle: string; topics: readonly { name: string; detail: string }[] };
  contact: { title: readonly string[]; text: string; copy: string; copied: string; copyFailed: string; elsewhere: string };
};
