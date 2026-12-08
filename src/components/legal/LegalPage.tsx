import type { ReactNode } from "react";
import Link from "next/link";
import styles from "./LegalPage.module.scss";

type LegalPageProps = {
  title: string;
  text?: string;
  children?: ReactNode;
};

export default function LegalPage({ title, text, children }: LegalPageProps) {
  return (
    <main id="main" className={styles.main}>
      <article className={styles.article}>
        <Link href="/" className={styles.back}>
          ← На главную
        </Link>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.content}>
          {text ? <div className={styles.policyText}>{text}</div> : children}
        </div>
      </article>
    </main>
  );
}
