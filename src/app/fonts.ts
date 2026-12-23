import { Gloock, Martian_Mono, Mona_Sans } from "next/font/google";

/** Titles: tall and sharply contrasted, like lettering cut in metal. */
const gloock = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-gloock", display: "swap" });

/** Everything that is read. */
const mona = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", display: "swap" });

/** Only for what is typed in a terminal. */
const martian = Martian_Mono({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-martian",
  display: "swap",
  preload: false,
});

export const fontVariables = `${gloock.variable} ${mona.variable} ${martian.variable}`;
