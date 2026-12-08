import Link from "next/link";
import type { SocialLink } from "@/types";
import styles from "./Footer.module.scss";

type FooterProps = {
  email: string;
  phone: string;
  socialLinks: SocialLink[];
};

export default function Footer({ email, phone, socialLinks }: FooterProps) {
  return (
    <footer id="contacts" className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.contacts}>
          <p className={styles.copyright}>
            {new Date().getFullYear()} © Все права защищены
          </p>
          <a className={styles.contactLink} href={`mailto:${email}`}>
            {email}
          </a>
          <a className={styles.contactLink} href={`tel:${phone.replace(/[^+\d]/g, "")}`}>
            {phone}
          </a>
        </div>

        {socialLinks.length > 0 && (
          <nav className={styles.socials} aria-label="Социальные сети">
            {socialLinks.map((social) => (
              <a
                key={social.id}
                className={styles.socialLink}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label}
              </a>
            ))}
          </nav>
        )}

        <nav className={styles.policies} aria-label="Документы">
          <Link className={styles.policyLink} href="/privacy">
            Политика конфиденциальности
          </Link>
          <Link className={styles.policyLink} href="/personal-data">
            Правила обработки ПДн
          </Link>
          <Link className={styles.policyLink} href="/cookies">
            Настройки cookies
          </Link>
        </nav>
      </div>
    </footer>
  );
}
