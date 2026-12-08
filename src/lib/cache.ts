import { revalidateTag } from "next/cache";

export const PROFILE_TAG = "profile";
export const PROJECTS_TAG = "projects";

const IMMEDIATE = { expire: 0 } as const;

export function revalidateProfile() {
  revalidateTag(PROFILE_TAG, IMMEDIATE);
}

export function revalidateProjects() {
  revalidateTag(PROJECTS_TAG, IMMEDIATE);
}

export function revalidateContent() {
  revalidateProfile();
  revalidateProjects();
}
