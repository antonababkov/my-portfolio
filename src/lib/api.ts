import { unstable_cache } from "next/cache";
import { cache } from "react";
import { db } from "@/lib/db";
import { PROFILE_TAG, PROJECTS_TAG } from "@/lib/cache";
import { normalizeSocialLinks } from "@/lib/socialLinks";
import type { Profile } from "@/types";

const REVALIDATE_SECONDS = 3600;

const getProfileCached = unstable_cache(
  async (): Promise<Profile | null> => {
    const profile = await db.profile.findFirst({
      include: { photos: { orderBy: { order: "asc" } } },
    });

    if (!profile) return null;

    return {
      ...profile,
      socialLinks: normalizeSocialLinks(profile.socialLinks),
    };
  },
  [PROFILE_TAG],
  { tags: [PROFILE_TAG], revalidate: REVALIDATE_SECONDS }
);

const getProjectsCached = unstable_cache(
  async () => {
    return db.project.findMany({
      orderBy: { order: "asc" },
      include: { photos: { orderBy: { order: "asc" } } },
    });
  },
  [PROJECTS_TAG],
  { tags: [PROJECTS_TAG], revalidate: REVALIDATE_SECONDS }
);

export const getProfile = cache(getProfileCached);
export const getProjects = cache(getProjectsCached);
