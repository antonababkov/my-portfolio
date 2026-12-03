"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./page.module.scss";

type Status = "loading" | "success" | "error";

export default function ConfirmPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";
  const [status, setStatus] = useState<Status>(token ? "loading" : "error");
  const [error, setError] = useState<string | null>(
    token ? null : "Ссылка недействительна или истекла"
  );

  useEffect(() => {
    if (!token) return;

    let active = true;
    fetch("/api/auth/password/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Ссылка недействительна или истекла");
          setStatus("error");
          return;
        }
        setStatus("success");
      })
      .catch(() => {
        if (!active) return;
        setError("Ошибка соединения с сервером");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section className={styles.card} aria-live="polite">
      <h1 className={styles.title}>Подтверждение смены пароля</h1>
      {status === "loading" && <p className={styles.muted}>Проверяем ссылку...</p>}
      {status === "success" && (
        <p className={styles.success} role="status">
          Пароль успешно изменён. Войдите в админ-панель с новым паролем.
        </p>
      )}
      {status === "error" && error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <Link href="/" className={styles.link}>
          На главную
        </Link>
        <Link href="/admin/login?passwordChanged=1" className={styles.primaryLink}>
          В админку
        </Link>
      </div>
    </section>
  );
}
