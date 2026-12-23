import { HomePage } from "@/components/HomePage";
import { PersonData } from "@/components/PersonData";
import { fr } from "@/content/fr";

export default function FrenchHome() {
  return (
    <>
      <PersonData content={fr} />
      <HomePage content={fr} />
    </>
  );
}
