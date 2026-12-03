import { Suspense } from "react";
import ConfirmPasswordForm from "./ConfirmPasswordForm";
import styles from "./page.module.scss";

export default function ConfirmPasswordPage() {
  return (
    <main id="main" className={styles.page}>
      <div className={styles.wrap}>
        <Suspense fallback={<p className={styles.muted}>Загрузка...</p>}>
          <ConfirmPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
