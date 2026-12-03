"use client";

import { useState } from "react";
import styles from "./PasswordChangeForm.module.scss";

type PasswordChangeFormProps = {
  adminEmail: string;
};

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function PasswordChangeForm({ adminEmail }: PasswordChangeFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const emailReady = isValidEmail(adminEmail.trim());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!emailReady) {
      setError("Не задан email администратора. Добавьте email в настройках админа.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Не удалось запросить смену пароля");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Письмо с подтверждением отправлено. Пароль сменится после перехода по ссылке.");
    } catch {
      setError("Ошибка соединения с сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2 className={styles.title}>Смена пароля</h2>
      <p className={styles.hint}>Email для подтверждения: {adminEmail || "не задан"}</p>
      {!emailReady && (
        <p className={styles.error} role="alert">
          Не задан email администратора. Добавьте email в настройках админа.
        </p>
      )}

      <label className={styles.field}>
        <span className={styles.label}>Текущий пароль</span>
        <input
          className={styles.input}
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          required
          disabled={!emailReady || loading}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Новый пароль</span>
        <input
          className={styles.input}
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
          disabled={!emailReady || loading}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Подтверждение нового пароля</span>
        <input
          className={styles.input}
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
          disabled={!emailReady || loading}
        />
      </label>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {success && <p className={styles.success} role="status">{success}</p>}

      <button className={styles.submit} type="submit" disabled={!emailReady || loading}>
        {loading ? "Отправка..." : "Отправить письмо подтверждения"}
      </button>
    </form>
  );
}
