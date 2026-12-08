import { getLegalContent } from "@/lib/legal";
import Footer from "./Footer";

export default async function SiteFooter() {
  const { email, phone, socialLinks } = await getLegalContent();

  return <Footer email={email} phone={phone} socialLinks={socialLinks} />;
}
