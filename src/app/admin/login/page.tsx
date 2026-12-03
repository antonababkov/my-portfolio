import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import Login from "@/components/admin/Login";
import ThemeToggle from "@/components/ui/ThemeToggle";
import styles from "./login.module.scss";

type SearchParams = { passwordChanged?: string | string[] | undefined };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await getSessionUser();
  if (user) {
    redirect("/admin");
  }

  const { passwordChanged } = await searchParams;
  const raw = Array.isArray(passwordChanged) ? passwordChanged[0] : passwordChanged;

  return (
    <div id="main" className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.topRow}>
          <Link href="/" className={styles.homeLink}>
            На главную
          </Link>
          <ThemeToggle />
        </div>
        <Login passwordChanged={raw === "1"} />
      </div>
    </div>
  );
}
