import AboutSection from "@/components/home/AboutSection";
import AboutExtraSection from "@/components/home/AboutExtraSection";
import ProjectsSection from "@/components/home/ProjectsSection";
import SiteNav from "@/components/ui/SiteNav";
import { getProfile, getProjects } from "@/lib/api";
import { SITE_URL } from "@/lib/constants";
import { photoUrl } from "@/lib/photoUrl";
import type { Profile, Project } from "@/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  let profile: Profile | null = null;
  let projects: Project[] = [];

  try {
    [profile, projects] = await Promise.all([getProfile(), getProjects()]);
  } catch (error) {
    console.error("Failed to load homepage data:", error);
  }

  if (!profile) {
    return (
      <>
        <SiteNav />
        <main id="main" className="home-main">
          <p className="home-empty">Профиль ещё не заполнен.</p>
        </main>
      </>
    );
  }

  const siteUrl = SITE_URL;
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: profile.position,
    description: profile.description,
    url: siteUrl,
    image: profile.photos[0]?.url
      ? `${siteUrl}${photoUrl(profile.photos[0].url)}`
      : undefined,
    sameAs: profile.socialLinks.map((social) => social.url),
    email: profile.email,
    telephone: profile.phone,
  };

  return (
    <>
      <SiteNav />
      <main id="main" className="home-main">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <AboutSection profile={profile} />
        <AboutExtraSection profile={profile} />
        <ProjectsSection projects={projects} />
      </main>
    </>
  );
}