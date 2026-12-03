"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Profile, Project } from "@/types";
import LogoutButton from "./LogoutButton";
import ThemeToggle from "@/components/ui/ThemeToggle";
import styles from "./AdminDashboard.module.scss";

const EditAbout = dynamic(() => import("./EditAbout"), {
  loading: () => <p className={styles.muted}>Загрузка…</p>,
});

const EditProjects = dynamic(() => import("./EditProjects"), {
  loading: () => <p className={styles.muted}>Загрузка…</p>,
});

const EditSiteSettings = dynamic(() => import("./EditSiteSettings"), {
  loading: () => <p className={styles.muted}>Загрузка…</p>,
});

const PasswordChangeForm = dynamic(() => import("./PasswordChangeForm"), {
  loading: () => <p className={styles.muted}>Загрузка…</p>,
});

type Tab = "about" | "projects" | "settings" | "password";

type AdminDashboardProps = {
  initialTab?: Tab;
};

function writeTabToUrl(tab: Tab) {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  window.history.replaceState(null, "", url);
}

export default function AdminDashboard({ initialTab }: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>(initialTab ?? "about");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch("/api/profile", { signal: controller.signal }),
      fetch("/api/projects", { signal: controller.signal }),
      fetch("/api/auth/me", { signal: controller.signal }),
    ])
      .then(async ([profileRes, projectsRes, meRes]) => {
        const [profileData, projectsData, meData] = await Promise.all([
          profileRes.ok ? profileRes.json() : null,
          projectsRes.ok ? projectsRes.json() : [],
          meRes.ok ? meRes.json() : null,
        ]);
        setProfile(profileData);
        setProjects(projectsData);
        setAdminEmail(typeof meData?.email === "string" ? meData.email : "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  return (
    <main id="main" className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Админ-панель</h1>
        <div className={styles.actions}>
          <Link href="/" className={styles.homeLink}>
            На главную
          </Link>
          <LogoutButton />
          <ThemeToggle />
        </div>
      </header>

      <nav className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === "about" ? styles.active : ""}`}
          type="button"
          onClick={() => {
            setTab("about");
            writeTabToUrl("about");
          }}
        >
          О себе
        </button>
        <button
          className={`${styles.tab} ${tab === "projects" ? styles.active : ""}`}
          type="button"
          onClick={() => {
            setTab("projects");
            writeTabToUrl("projects");
          }}
        >
          Проекты
        </button>
        <button
          className={`${styles.tab} ${tab === "settings" ? styles.active : ""}`}
          type="button"
          onClick={() => {
            setTab("settings");
            writeTabToUrl("settings");
          }}
        >
          Настройки сайта
        </button>
        <button
          className={`${styles.tab} ${tab === "password" ? styles.active : ""}`}
          type="button"
          onClick={() => {
            setTab("password");
            writeTabToUrl("password");
          }}
        >
          Смена пароля
        </button>
      </nav>

      <div className={styles.content}>
        {loading && <p className={styles.muted}>Загрузка…</p>}

        {!loading && tab === "about" && profile && (
          <EditAbout profile={profile} onSaved={setProfile} />
        )}

        {!loading && tab === "about" && !profile && (
          <p className={styles.muted}>Профиль не найден</p>
        )}

        {!loading && tab === "projects" && (
          <EditProjects projects={projects} onChange={setProjects} />
        )}

        {!loading && tab === "settings" && profile && (
          <EditSiteSettings profile={profile} onSaved={setProfile} />
        )}

        {!loading && tab === "settings" && !profile && (
          <p className={styles.muted}>Профиль не найден</p>
        )}

        {!loading && tab === "password" && <PasswordChangeForm adminEmail={adminEmail} />}
      </div>
    </main>
  );
}