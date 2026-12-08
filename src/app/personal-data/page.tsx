import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getLegalContent } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Правила обработки персональных данных",
  description:
    "Правила обработки персональных данных: правовые основания, категории субъектов и данных, цели, сроки, меры защиты и права субъектов.",
  alternates: { canonical: "/personal-data" },
  robots: { index: true, follow: true },
};

export default async function PersonalDataPage() {
  const { personalDataPolicy } = await getLegalContent();

  return (
    <LegalPage
      title="Правила обработки персональных данных"
      text={personalDataPolicy}
    />
  );
}
