// Загрузка и рендер юридических документов сайта.
// Используется футером и страницами /privacy, /personal-data, /cookies.
import { getProfile } from "@/lib/api";
import {
  CONTACTS,
  PERSONAL_DATA_POLICY_TEXT,
  PRIVACY_POLICY_TEXT,
} from "@/lib/constants";
import { renderPolicyTemplate, type PolicyTemplateData } from "@/lib/policy";
import type { SocialLink } from "@/types";

export type LegalContent = {
  email: string;
  phone: string;
  socialLinks: SocialLink[];
  privacyPolicy: string;
  personalDataPolicy: string;
};

export async function getLegalContent(): Promise<LegalContent> {
  let email = CONTACTS.email;
  let phone = CONTACTS.phone;
  let fullName = "";
  let operatorAddress = "";
  let privacyTemplate = PRIVACY_POLICY_TEXT;
  let personalDataTemplate = PERSONAL_DATA_POLICY_TEXT;
  let socialLinks: SocialLink[] = [];

  try {
    const profile = await getProfile();
    if (profile) {
      email = profile.email || CONTACTS.email;
      phone = profile.phone || CONTACTS.phone;
      fullName = profile.fullName;
      operatorAddress = profile.operatorAddress;
      privacyTemplate = profile.privacyPolicy.trim() || PRIVACY_POLICY_TEXT;
      personalDataTemplate =
        profile.personalDataPolicy.trim() || PERSONAL_DATA_POLICY_TEXT;
      socialLinks = profile.socialLinks;
    }
  } catch (error) {
    console.error("Failed to load legal content from DB:", error);
  }

  const templateData: PolicyTemplateData = {
    fullName,
    email,
    phone,
    operatorAddress,
  };

  return {
    email,
    phone,
    socialLinks,
    privacyPolicy: renderPolicyTemplate(privacyTemplate, templateData),
    personalDataPolicy: renderPolicyTemplate(personalDataTemplate, templateData),
  };
}
