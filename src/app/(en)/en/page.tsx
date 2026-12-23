import { HomePage } from "@/components/HomePage";
import { PersonData } from "@/components/PersonData";
import { en } from "@/content/en";

export default function EnglishHome() {
  return (
    <>
      <PersonData content={en} />
      <HomePage content={en} />
    </>
  );
}
