import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getLegalContent } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Политика конфиденциальности",
  description:
    "Политика конфиденциальности сайта: какие персональные данные обрабатываются, в каких целях, сроки хранения и права субъектов персональных данных.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
};

export default async function PrivacyPage() {
  const { privacyPolicy } = await getLegalContent();

  return (
    <LegalPage title="Политика конфиденциальности" text={privacyPolicy} />
  );
}
